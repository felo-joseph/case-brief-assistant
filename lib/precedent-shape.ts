import { findCites, compareNames } from './cite-parse';
import { findQuote, getInfo, type Excerpt, type Later, type OpinionType } from './db';

export type Point = { id: string; name: string; cite: string; year: number; page: string; type: OpinionType; author: string; quote: string; why: string; tip: string; cited: boolean; later: Later[] };
export type Precedent = { about: string; question: string; you: string; them: string; for: Point[]; against: Point[]; turns: string; warn: { id: string; name: string; cite: string; later: Later[] }[] };
export type Plan = { legal: boolean; about: string; question: string; you: string; them: string; cases: string[]; searches: string[]; same_case: string };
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

/** Supreme Court cases the document cites that are in our library. */
export function citedIn(text: string): string[] {
  return [...new Set(findCites(text).cites.filter((c) => c.reporter === 'U.S.').map((c) => `us-${c.vol}-${c.page}`))].filter((id) => getInfo(id)).slice(0, 40);
}

/** Keeps a case only if the AI chose it from our list and its quote is in our copy word for word. */
export function shapePrecedent(plan: Plan, picks: Picks, excerpts: Excerpt[], cited: string[]): Precedent {
  const names = [...new Set(excerpts.map((e) => e.info.name))];
  const own = (v: unknown, max: number) => { const t = tidy(v, max); return namesAnother(t, names) ? '' : t; };
  const seen = new Set<string>();
  const side = (list: unknown): Point[] => (Array.isArray(list) ? (list as RawPoint[]) : []).flatMap((p) => {
    const e = Number.isInteger(p?.excerpt) ? excerpts[(p.excerpt as number) - 1] : undefined;
    if (!e || typeof p.quote !== 'string' || gone(e.info.later) || e.info.id === plan.same_case) return [];
    const quote = p.quote.replace(/\s+/g, ' ').trim().replace(/^["\u201c]+|["\u201d]+$/g, '').replace(/^(?:\.\.\.|\u2026)\s*|\s*(?:\.\.\.|\u2026)$/g, '').trim();
    if (quote.length < 30 || quote.length > 700) return [];
    const at = findQuote(e.info.id, quote);
    const why = own(p.why, 600);
    if (!at || !why || seen.has(`${e.info.id}${quote}`)) return [];
    seen.add(`${e.info.id}${quote}`);
    return [{ id: e.info.id, name: e.info.name, cite: e.info.cite, year: e.info.year, page: at.page, type: at.type, author: at.author, quote, why, tip: own(p.tip, 500), cited: cited.includes(e.info.id), later: e.info.later }];
  }).slice(0, 5);
  return {
    about: own(plan.about, 700), question: tidy(plan.question, 280), you: own(plan.you, 300), them: own(plan.them, 300),
    for: side(picks.for), against: side(picks.against), turns: own(picks.turns, 700),
    warn: cited.map((id) => getInfo(id)!).filter((c) => c.later.length).slice(0, 12).map((c) => ({ id: c.id, name: c.name, cite: c.cite, later: c.later })),
  };
}
/** Saved results get today's warnings, not the ones from the day they were saved. */
export function refresh(p: Precedent): Precedent {
  const now = <T extends { id: string; later: Later[] }>(x: T): T => ({ ...x, later: getInfo(x.id)?.later ?? x.later });
  return { ...p, for: p.for.map(now), against: p.against.map(now), warn: p.warn.map(now) };
}
