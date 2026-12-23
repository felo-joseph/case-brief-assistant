import { findCites, compareNames } from './cite-parse';
import { byCite, findQuote, getInfo, type Excerpt, type Later, type OpinionType } from './db';

export type Point = { id: string; name: string; cite: string; year: number; page: string; type: OpinionType; author: string; quote: string; why: string; tip: string; cited: boolean; later: Later[]; court?: string; place?: string };
export type Issue = { question: string; for: Point[]; against: Point[]; turns: string };
/** An issue we looked at but have no cases for: the search did not finish, or nothing fit. */
export type Missed = { question: string; why: 'busy' | 'nofit' };
export type Precedent = { state: boolean; about: string; question: string; you: string; them: string; issues: Issue[]; missed?: Missed[]; warn: { id: string; name: string; cite: string; later: Later[] }[] };
export type Plan = { legal: boolean; state_law: boolean; about: string; question: string; you: string; them: string; issues: { question: string; cases: string[]; searches: string[] }[]; same_case: string };
type RawPoint = { excerpt?: unknown; quote?: unknown; why?: unknown; tip?: unknown };
export type Picks = { for?: RawPoint[]; against?: RawPoint[]; turns?: unknown };

/** Overruled and replaced cases are never offered as support. */
export const gone = (later: Later[]) => later.some((l) => l.kind === 'overruled' || l.kind === 'replaced');
export const tidy = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\*\*|__|`/g, '').replace(/\s*\u2014\s*/g, ', ').replace(/\s+/g, ' ').trim().slice(0, max) : '');

/** True when the AI's own words point to a case we did not hand it. Those cannot be checked, so they are not shown. */
export function namesAnother(text: string, allowed: string[]): boolean {
  if (/\b\d{1,4}\s+(?:U\.\s?S\.|S\.\s?Ct\.|L\.\s?Ed|F\.|Fed\.|[A-Z][A-Za-z]*\.\s?(?:[A-Z\d][\w.]*\s?)?)\s*(?:2d|3d|4th)?\s*\d+/.test(text)) return true;
  for (const m of text.matchAll(/((?:[A-Z][\w.'\u2019&-]*\s+(?:(?:of|the|and|for|ex|rel\.)\s+)*){1,6})vs?\.\s+([A-Z][\w.'\u2019&-]*(?:\s+[A-Z][\w.'\u2019&-]*)*)/g)) {
    const said = `${m[1].trim()} v. ${m[2].replace(/['\u2019]s$/, '')}`;
    if (!allowed.some((n) => compareNames(said, n) !== 'none')) return true;
  }
  return false;
}

/** Cases the document cites that are in our library. */
export function citedIn(text: string): string[] {
  return [...new Set(findCites(text).cites.flatMap((c) => byCite(c.reporter, c.vol, c.page)?.id ?? []))].slice(0, 40);
}

/** The quote if our copy has it word for word. If not, the longest run of whole sentences that we do have. */
export function exact(id: string, quote: string) {
  const parts = quote.split(/(?<=[.?!]["\u201d]?)\s+/);
  for (let n = parts.length; n > 0; n--) for (let i = 0; i + n <= parts.length; i++) {
    const text = parts.slice(i, i + n).join(' ');
    const at = text.length >= 40 && findQuote(id, text);
    if (at) return { text, at };
  }
  return null;
}
/** Keeps a case only if the AI chose it from our list and its quote is in our copy word for word. */
export function shapeIssue(question: string, picks: Picks, excerpts: Excerpt[], cited: string[], same = ''): Issue {
  const names = [...new Set(excerpts.map((e) => e.info.name))];
  const own = (v: unknown, max: number) => { const t = tidy(v, max); return namesAnother(t, names) ? '' : t; };
  const seen = new Set<string>();
  const side = (list: unknown): Point[] => (Array.isArray(list) ? (list as RawPoint[]) : []).flatMap((p) => {
    const e = Number.isInteger(p?.excerpt) ? excerpts[(p.excerpt as number) - 1] : undefined;
    if (!e || typeof p.quote !== 'string' || gone(e.info.later) || e.info.id === same) return [];
    const quote = p.quote.replace(/\s+/g, ' ').trim().replace(/^["\u201c]+|["\u201d]+$/g, '').replace(/^(?:\.\.\.|\u2026)\s*|\s*(?:\.\.\.|\u2026)$/g, '').trim();
    const hit = quote.length <= 800 && exact(e.info.id, quote);
    const why = own(p.why, 600);
    if (!hit || !why || seen.has(`${e.info.id}${hit.text}`)) return [];
    seen.add(`${e.info.id}${hit.text}`);
    return [{ id: e.info.id, name: e.info.name, cite: e.info.cite, year: e.info.year, page: hit.at.page, type: hit.at.type, author: hit.at.author, quote: hit.text, why, tip: own(p.tip, 500), cited: cited.includes(e.info.id), later: e.info.later, court: e.info.court, place: e.info.place }];
  }).slice(0, 4);
  return { question: tidy(question, 280), for: side(picks.for), against: side(picks.against), turns: own(picks.turns, 600) };
}
export function shapePrecedent(plan: Plan, issues: Issue[], cited: string[], missed: Missed[] = []): Precedent {
  return {
    state: plan.state_law === true, about: tidy(plan.about, 700), question: tidy(plan.question, 280), you: tidy(plan.you, 300), them: tidy(plan.them, 300),
    issues: issues.filter((i) => i.for.length + i.against.length), missed: missed.map((m) => ({ question: tidy(m.question, 280), why: m.why })),
    warn: cited.map((id) => getInfo(id)!).filter((c) => c.later.length).slice(0, 12).map((c) => ({ id: c.id, name: c.name, cite: c.cite, later: c.later })),
  };
}
/** Saved results get today's warnings, not the ones from the day they were saved. */
export function refresh(p: Precedent): Precedent | null {
  // A result saved in an older layout is skipped, so it cannot break the whole page.
  if (!Array.isArray(p.issues) || !Array.isArray(p.warn)) return null;
  const now = <T extends { id: string; later: Later[] }>(x: T): T => ({ ...x, later: getInfo(x.id)?.later ?? x.later });
  return { ...p, issues: p.issues.map((i) => ({ ...i, for: i.for.map(now), against: i.against.map(now) })), warn: p.warn.map(now) };
}
