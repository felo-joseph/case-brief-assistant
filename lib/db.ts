import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { brotliDecompressSync } from 'node:zlib';
import { findCites, reporterInfo } from './cite-parse';
import { fromOf, isWide, type From } from './courts';
import { plain } from './marks.mjs';
import { countWide, loadWide, wideInfo, wideOpinions } from './wide';

export type OpinionType = 'majority' | 'plurality' | 'concurrence' | 'dissent' | 'mixed' | 'votes' | 'other';
export type Para = { page: string; text: string; quote?: boolean; centered?: boolean; gap?: boolean };
export type Opinion = { type: OpinionType; author: string; words: number; paras: Para[]; notes: { label: string; text: string }[] };
export type Later = { kind: 'overruled' | 'partly' | 'limited' | 'replaced'; by: string; byId?: string; note?: string; source: 'checked' | 'table' };
export type CaseInfo = { id: string; cite: string; name: string; full: string; date: string; year: number; page: number; last: number; source: 'harvard' | 'court'; url: string; words: number; summary: string | null; later: Later[]; court: string; place: string };
export type Hit = { info: CaseInfo; passage: { text: string; page: string; type: OpinionType; author: string } | null };

let handle: DatabaseSync | null = null;
export const db = () => (handle ??= new DatabaseSync(path.join(process.cwd(), 'data', 'library.db'), { readOnly: true }));

const COLS = 'id, cite, name, full, date, year, page, last, source, url, words, summary, later, court, place';
const info = (r: Record<string, unknown>) => ({ ...r, later: JSON.parse(r.later as string) }) as CaseInfo;

export function getInfo(id: string): CaseInfo | null {
  const r = db().prepare(`SELECT ${COLS} FROM cases WHERE id = ?`).get(id);
  return r ? info(r) : wideInfo(id);
}
export function getMany(ids: string[]): CaseInfo[] {
  return ids.map(getInfo).filter((c): c is CaseInfo => c !== null);
}
// The last 80 cases used stay unpacked in memory, because unpacking is most of the work in a search.
const opened = new Map<string, Opinion[]>();
export function getOpinions(id: string): Opinion[] | null {
  let ops = opened.get(id);
  if (!ops) {
    const r = db().prepare('SELECT body FROM cases WHERE id = ?').get(id);
    if (!r) return wideOpinions(id);
    ops = JSON.parse(brotliDecompressSync(r.body as Uint8Array).toString('utf8')) as Opinion[];
    if (opened.size >= 80) opened.delete(opened.keys().next().value!);
  } else opened.delete(id);
  opened.set(id, ops); // the newest go last
  return ops;
}
/** The same, but it also brings in a case we keep only at Harvard. null means it could not be read right now. */
export async function openCase(id: string): Promise<Opinion[] | null> { if (isWide(id)) await loadWide([id], 15_000); return getOpinions(id); }
export const getMeta = (k: string) => db().prepare('SELECT v FROM meta WHERE k = ?').get(k)?.v as string;
// The library never changes while the site is running, so these are worked out once and kept.
const once = <T>(make: () => T) => { let kept: T | undefined; return () => (kept ??= make()); };
export const countCases = once(() => db().prepare('SELECT count(*) n FROM cases').get()!.n as number);
/** Every case someone can search and read here: the ones we chose, and the wide library. */
export const countAll = () => countCases() + countWide();
export const countCites = once(() => db().prepare('SELECT count(*) n FROM us').get()!.n as number);
export const countCourts = once(() => Object.fromEntries((['us', 'fed', 'state'] as const).map((f) => [f, allCases().filter((c) => fromOf(c) === f).length])) as Record<From, number>);
/** The case in our library that starts at this citation, if we have it. */
export function byCite(reporter: string, vol: number, page: number): CaseInfo | null {
  for (const s of reporterInfo(reporter)?.slugs ?? []) { const c = getInfo(`${s}-${vol}-${page}`); if (c) return c; }
  return null;
}
export const allCases: () => readonly CaseInfo[] = once(() => db().prepare(`SELECT ${COLS} FROM cases ORDER BY name COLLATE NOCASE`).all().map(info));

const tokens = (q: string) => q.replace(/[\u2018\u2019]/g, "'").match(/[\p{L}\p{N}]+/gu)?.slice(0, 24) ?? [];
const STOP = new Set('a an and are as at be by can do does for from how if in is it of on or that the their this to v was were what when where which who why with you your about case cases law court'.split(' '));

export function search(q: string, courtOnly = false, limit = 15, from?: From): Hit[] {
  const phrases = [...q.matchAll(/["“]([^"”]+)["”]/g)].map((m) => tokens(m[1]).join(' ')).filter(Boolean);
  const loose = tokens(q.replace(/["“][^"”]+["”]/g, ' ')).filter((t) => !STOP.has(t.toLowerCase()));
  const terms = [...phrases, ...loose].map((t) => `"${t}"`);
  const names = tokens(q).filter((t) => !/^v$/i.test(t)).map((t) => `"${t}"*`);
  if (!names.length) return [];

  const found = new Map<string, Hit>();
  const ok = (c: CaseInfo) => !from || fromOf(c) === from;
  const us = q.match(/(\d{1,3})\s*U\.?\s?S\.?\s*(\d{1,4})/i);
  const cites = us ? [{ reporter: 'U.S.', vol: +us[1], page: +us[2] }] : findCites(q).cites;
  for (const c of cites.slice(0, 5)) {
    const hit = byCite(c.reporter, c.vol, c.page);
    if (hit && ok(hit)) found.set(hit.id, { info: hit, passage: null });
  }
  if (names.length <= 8) {
    for (const r of db().prepare('SELECT f.id FROM name_fts f JOIN cases c ON c.id = f.id WHERE name_fts MATCH ? ORDER BY c.rank DESC, c.year DESC LIMIT 40').all(names.join(' '))) {
      if (found.size >= 9) break;
      const c = getInfo(r.id as string);
      if (c && ok(c) && !found.has(c.id)) found.set(c.id, { info: c, passage: null });
    }
  }
  if (terms.length) {
    const inside = !from ? '' : ` AND p.case_id IN (SELECT id FROM cases WHERE ${from === 'us' ? "id LIKE 'us-%'" : from === 'fed' ? "id NOT LIKE 'us-%' AND place = 'U.S.'" : "place <> 'U.S.'"})`;
    const run = (match: string) => db().prepare(`SELECT p.case_id, p.op, p.a, p.b, bm25(passage_fts) s FROM passage_fts JOIN passages p ON p.id = passage_fts.rowid WHERE passage_fts MATCH ?${inside} ORDER BY s LIMIT 240`).all(match);
    let rows = run(terms.join(' AND '));
    if (rows.length < 5 && terms.length > 1 && !phrases.length) rows = [...rows, ...run(terms.join(' OR '))];
    const bodies = new Map<string, Opinion[]>();
    for (const r of rows) {
      if (found.size >= limit && !found.has(r.case_id as string)) continue;
      const id = r.case_id as string;
      if (found.get(id)?.passage) continue;
      if (!bodies.has(id)) bodies.set(id, getOpinions(id)!);
      const op = bodies.get(id)![r.op as number];
      if (courtOnly && op.type !== 'majority' && op.type !== 'plurality') continue;
      const paras = op.paras.slice(r.a as number, (r.b as number) + 1);
      const passage = { text: plain(paras.map((p) => p.text).join(' ')), page: paras[0].page, type: op.type, author: op.author };
      const c = found.get(id)?.info ?? getInfo(id)!;
      found.set(id, { info: c, passage });
    }
  }
  return [...found.values()].slice(0, limit);
}

export type Excerpt = { info: CaseInfo; type: OpinionType; author: string; page: string; text: string };
/** The passages in these cases that best match the words given: up to three from the Court and two from anyone else. */
export function bestPassages(ids: string[], words: string): Excerpt[] {
  const terms = [...new Set((words.replace(/[\u2018\u2019]/g, "'").match(/[\p{L}\p{N}]+/gu) ?? []).map((t) => t.toLowerCase()).filter((t) => t.length > 2 && !STOP.has(t)))].slice(0, 60);
  if (!terms.length || !ids.length) return [];
  const rows = db().prepare('SELECT p.case_id, p.op, p.a, p.b, bm25(passage_fts) s FROM passage_fts JOIN passages p ON p.id = passage_fts.rowid WHERE passage_fts MATCH ? AND p.case_id IN (SELECT value FROM json_each(?)) ORDER BY s LIMIT 1500').all(terms.map((t) => `"${t}"`).join(' OR '), JSON.stringify(ids));
  const by = new Map<string, { info: CaseInfo; ops: Opinion[]; court: Excerpt[]; other: Excerpt[] }>();
  for (const id of ids) { const c = getInfo(id); if (c) by.set(id, { info: c, ops: getOpinions(id)!, court: [], other: [] }); }
  for (const r of rows) {
    const k = by.get(r.case_id as string);
    const op = k?.ops[r.op as number];
    if (!k || !op || op.type === 'votes') continue;
    const [list, max] = op.type === 'majority' || op.type === 'plurality' ? [k.court, 3] : [k.other, 2];
    if (list.length >= max) continue;
    const paras = op.paras.slice(r.a as number, (r.b as number) + 1).filter((p) => !p.gap);
    if (paras.length) list.push({ info: k.info, type: op.type, author: op.author, page: paras[0].page, text: paras.map((p) => plain(p.text)).join('\n').slice(0, 2600) });
  }
  return [...by.values()].flatMap((k) => [...k.court, ...k.other]);
}

const norm = (s: string) => plain(s).replace(/[\u2018\u2019`]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2013\u2014]/g, '-').replace(/\s+/g, ' ').trim();

/** Finds an exact quote (spacing and quote-mark style aside) and says whose words they are. */
export function findQuote(id: string, quote: string): { page: string; type: OpinionType; author: string; op: number; para: number } | null {
  const want = norm(quote);
  if (want.length < 12) return null;
  const ops = getOpinions(id) ?? [];
  for (const [o, op] of ops.entries()) for (const [i, p] of op.paras.entries()) {
    if (p.gap) continue;
    const at = norm(p.text).indexOf(want);
    if (at < 0) continue;
    let page = p.page;
    for (const m of p.text.matchAll(/\uE000([^\uE001]*)\uE001/g)) if (norm(p.text.slice(0, m.index)).length <= at) page = m[1];
    return { page, type: op.type, author: op.author, op: o, para: i };
  }
  return null;
}
