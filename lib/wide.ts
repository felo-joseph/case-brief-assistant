import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { isTop, type From } from './courts';
import type { CaseInfo, Excerpt, Opinion } from './db';
import { plain } from './marks.mjs';
import { readCase, termsOf } from './wide-text.mjs';

// The wide library: well over 100,000 decisions we did not pick by hand. data/wide.db says who, where and when, and which words
// matter in each case. The opinions are read from Harvard's public files the moment they are needed.
const FILE = path.join(process.cwd(), 'data', 'wide.db');
const BASE = process.env.CASE_LAW_URL ?? 'https://static.case.law';
let handle: DatabaseSync | null | undefined;
const db = () => (handle === undefined ? (handle = fs.existsSync(FILE) ? new DatabaseSync(FILE, { readOnly: true }) : null) : handle);
const once = <T>(make: () => T) => { let kept: T | undefined; return () => (kept ??= make()); };
const size = once(() => Number(db()?.prepare("SELECT v FROM meta WHERE k = 'cases'").get()?.v ?? 0));
export const countWide = size;
export const countWideCourts = once((): Record<From, number> => {
  const out = { us: 0, fed: 0, state: 0 };
  for (const r of db()?.prepare("SELECT CASE WHEN c.place <> 'U.S.' THEN 'state' WHEN b.slug = 'us' THEN 'us' ELSE 'fed' END k, count(*) n FROM cases k JOIN courts c ON c.n = k.court JOIN books b ON b.n = k.book GROUP BY 1").all() ?? []) out[r.k as From] = r.n as number;
  return out;
});

const COLS = 'SELECT k.n, b.slug, b.label, k.vol, k.page, k.last, k.file, k.name, k.date, c.court, c.place, k.words, k.cite FROM cases k JOIN books b ON b.n = k.book JOIN courts c ON c.n = k.court';
type Row = Record<string, string | number | null>;
function info(r: Row): CaseInfo {
  const at = `${r.slug}/${r.vol}/html/${r.file}.html`, top = r.slug === 'us';
  return { id: `${r.slug}-${r.vol}-${r.file}`, cite: String(r.cite ?? `${r.vol} ${r.label} ${r.page}`), name: String(r.name), full: String(r.name), date: String(r.date), year: +String(r.date).slice(0, 4), page: +r.page!, last: +r.last!, source: 'harvard', url: `https://static.case.law/${at}`, words: +r.words!, summary: null, later: [], court: top ? 'U.S. Supreme Court' : String(r.court), place: String(r.place) };
}
const parts = (id: string) => id.match(/^([a-z][a-z0-9-]*)-(\d+)-(\d{4,}-\d{2})$/);
export function wideInfo(id: string): CaseInfo | null {
  const m = id.length <= 30 ? parts(id) : null;
  const r = m && db()?.prepare(`${COLS} WHERE b.slug = ? AND k.vol = ? AND k.page = ? AND k.file = ?`).get(m[1], +m[2], +m[3].slice(0, -3), m[3]);
  return r ? info(r as Row) : null;
}
/** The one case that starts on this page. When several do, we cannot tell which is meant. */
export function wideAt(slugs: string[], vol: number, page: number): CaseInfo | null {
  const rows = slugs.flatMap((s) => (db()?.prepare(`${COLS} WHERE b.slug = ? AND k.vol = ? AND k.page = ? LIMIT 2`).all(s, vol, page) ?? []) as Row[]);
  return rows.length === 1 ? info(rows[0]) : null;
}

// ---- Search ----
type Hit = { info: CaseInfo; score: number };
const weight = (df: number) => Math.log(1 + (size() - df + 0.5) / (df + 0.5));
const list = (term: string) => db()!.prepare('SELECT df, docs FROM terms WHERE term = ?').get(term) as { df: number; docs: Uint8Array } | undefined;
const placed = new Map<string, Set<number>>();
function homes(place: string) {
  const have = placed.get(place) ?? new Set((db()!.prepare('SELECT n FROM cases WHERE court IN (SELECT n FROM courts WHERE place = ?)').all(place) as { n: number }[]).map((r) => r.n));
  placed.set(place, have); return have;
}
/** Ranks cases by how much of each search they are about, then favors the place the dispute is in and cases others cite. */
export function wideSearch(searches: string[], { place = '', from, limit = 12 }: { place?: string; from?: From; limit?: number } = {}): Hit[] {
  if (!size()) return [];
  const total = new Map<number, number>(), kept = new Map<string, ReturnType<typeof list>>();
  for (const q of searches.slice(0, 8)) {
    const terms = [...new Set(termsOf(q))].slice(0, 24), found = terms.flatMap((t) => { if (!kept.has(t)) kept.set(t, list(t)); const l = kept.get(t); return l ? [l] : []; });
    const most = found.reduce((n, l) => n + weight(l.df), 0);
    if (!most) continue;
    for (const { df, docs } of found) {
      const w = weight(df) / most;
      for (let i = 0, n = 0; i < docs.length;) { let v = 0, by = 1, b; do { b = docs[i++]; v += (b & 127) * by; by *= 128; } while (b > 127); n += Math.floor(v / 8); total.set(n, (total.get(n) ?? 0) + w * (0.3 + 0.1 * (v % 8))); }
    }
  }
  const ranked = [...total].sort((a, b) => b[1] - a[1]), get = db()!.prepare(`${COLS} WHERE k.n = ?`);
  const grade = ([n, s]: [number, number]): Hit => {
    const c = info(get.get(n) as Row), kind = isTop(c) ? 'us' : c.place === 'U.S.' ? 'fed' : 'state';
    return { info: c, score: from && kind !== from ? 0 : s * (1 + 0.15 * (1 - n / size())) * (place && c.place === place ? 1.5 : kind === 'us' ? 1.2 : kind === 'fed' ? (place ? 1 : 1.1) : place ? 0.9 : 1) * (c.year >= 1950 ? 1.05 : 1) };
  };
  const best = (from: [number, number][], most: number) => from.slice(0, most).map(grade).filter((h) => h.score > 0).sort((a, b) => b.score - a.score);
  const all = best(ranked, from ? 900 : 300);
  if (!place) return all.slice(0, limit);
  // A home court counts most, so up to half the seats are held for it, if its cases are really about this.
  const here = homes(place), home = best(ranked.filter(([n]) => here.has(n)), 60).filter((h) => h.score >= (all[0]?.score ?? 0) * 0.4).slice(0, Math.ceil(limit / 2)), held = new Set(home.map((h) => h.info.id));
  return [...home, ...all.filter((h) => !held.has(h.info.id)).slice(0, limit - home.length)].sort((a, b) => b.score - a.score);
}
/** For the search box on the Cases page: names first, then what the cases are about. */
export function wideFind(q: string, from?: From, limit = 20): CaseInfo[] {
  if (!size()) return [];
  const words = q.replace(/[\u2018\u2019]/g, "'").match(/[\p{L}\p{N}'&.]+/gu)?.filter((w) => !/^v\.?$|^vs\.?$/i.test(w)).slice(0, 8) ?? [];
  if (!words.length) return [];
  const rule = from === 'us' ? " AND b.slug = 'us'" : from === 'fed' ? " AND b.slug <> 'us' AND c.place = 'U.S.'" : from === 'state' ? " AND c.place <> 'U.S.'" : '';
  const named = words.join('').length > 2 ? (db()!.prepare(`${COLS} WHERE ${words.map(() => "(' ' || k.name) LIKE ? ESCAPE '!'").join(' AND ')}${rule} ORDER BY k.n LIMIT ?`).all(...words.map((w) => `% ${w.replace(/[!%_]/g, '!$&')}%`), limit) as Row[]).map(info) : [];
  if (/\svs?\.?\s/i.test(q)) return named; // a case name, so cases about those words are no help
  const seen = new Set(named.map((c) => c.id));
  return [...named, ...wideSearch([q], { from, limit }).filter((h) => h.score > 0.45 && !seen.has(h.info.id)).map((h) => h.info)].slice(0, limit);
}

// ---- Reading ----
const opened = new Map<string, Opinion[]>(), opening = new Map<string, Promise<void>>();
export const wideOpinions = (id: string) => opened.get(id) ?? null;
/** Brings these cases in from Harvard. One that does not arrive in time is left out, and nothing is shown from it. */
export async function loadWide(ids: string[], ms = 9000): Promise<void> {
  await Promise.all([...new Set(ids)].map((id) => {
    const have = opened.get(id);
    if (have) { opened.delete(id); opened.set(id, have); return; }
    const c = wideInfo(id), m = parts(id);
    if (!c || !m) return;
    const now = opening.get(id);
    if (now) return now;
    const job = (async () => {
      for (let t = 0; t < 2; t++) try {
        const r = await fetch(`${BASE}/${m[1]}/${m[2]}/html/${m[3]}.html`, { signal: AbortSignal.timeout(ms), next: { revalidate: 30 * 86_400 } } as RequestInit);
        if (r.status === 404) return;
        if (!r.ok) continue;
        const got = readCase(m[1], await r.text(), c.page, c.last);
        if (!got.opinions) return;
        if (opened.size >= 300) opened.delete(opened.keys().next().value!);
        opened.set(id, got.opinions); return;
      } catch (e) { console.warn('wide case did not load', (e as Error).name); }
    })().finally(() => opening.delete(id));
    opening.set(id, job);
    return job;
  }));
}
/** The parts of these cases closest to the words given: up to two from the court and one from anyone else. */
export function widePassages(ids: string[], words: string): Excerpt[] {
  const want = new Map([...new Set(termsOf(words))].slice(0, 90).map((t) => [t, weight(list(t)?.df ?? 1) * (t.includes('_') ? 1.4 : 1)]));
  return ids.flatMap((id) => {
    const ops = opened.get(id), c = ops && wideInfo(id);
    if (!c) return [];
    const all = ops.filter((o) => o.type !== 'votes').flatMap((o) => {
      const out: { e: Excerpt; s: number; court: boolean }[] = [];
      const paras = o.paras.filter((p) => !p.gap).map((p) => ({ page: p.page, text: plain(p.text) }));
      for (let i = 0; i < paras.length;) {
        let j = i, text = '';
        while (j < paras.length && (text.length < 700 || text.length + paras[j].text.length < 1700)) text += (text ? '\n' : '') + paras[j++].text;
        const has = new Set(termsOf(text)); let s = 0;
        for (const [t, w] of want) if (has.has(t)) s += w;
        out.push({ e: { info: c, type: o.type, author: o.author, page: paras[i].page, text: text.slice(0, 2200) }, s, court: o.type === 'majority' || o.type === 'plurality' });
        i = j;
      }
      return out;
    }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
    return [...all.filter((x) => x.court).slice(0, 2), ...all.filter((x) => !x.court).slice(0, 1)].map((x) => x.e);
  });
}
