import { compareNames } from './cite-parse';
import type { CaseInfo, OpinionType } from './db';
import { exact, tidy } from './precedent-shape';

export type Quoted = { say: string; quote: string; page: string; type: OpinionType; author: string };
export type Brief = { facts: string; issue: string; holding: string; reasoning: Quoted[]; others: Quoted[]; matters: string; questions: { q: string; a: string }[]; part: boolean };
type RawPoint = { say?: unknown; quote?: unknown };
export type RawBrief = { facts?: unknown; issue?: unknown; holding?: unknown; reasoning?: RawPoint[]; others?: RawPoint[]; matters?: unknown; questions?: { q?: unknown; a?: unknown }[] };

const plainWords = (s: string) => s.replace(/[\u2018\u2019]/g, "'").toLowerCase();
/** True when the AI names a case or citation that the opinion itself never mentions. */
export function stranger(said: string, name: string, opinion: string): boolean {
  const body = plainWords(opinion);
  for (const m of said.matchAll(/\b\d{1,4}\s+(?:U\.\s?S\.|S\.\s?Ct\.|F\.(?:\s?(?:2d|3d|4th|Supp\.))?|L\.\s?Ed\.)\s*\d+/g)) if (!body.replace(/\s/g, '').includes(plainWords(m[0]).replace(/\s/g, ''))) return true;
  for (const m of said.matchAll(/((?:[A-Z][\w.'\u2019&-]*\s+){1,6})vs?\.\s+([A-Z][\w.'\u2019&-]*(?:\s+[A-Z][\w.'\u2019&-]*)*)/g)) {
    const full = `${m[1].trim()} v. ${m[2].replace(/['\u2019]s$/, '')}`;
    if (compareNames(full, name) !== 'none') continue;
    const a = plainWords(m[1].trim().split(/\s+/).at(-1)!).replace(/\W+$/, ''), b = plainWords(m[2].split(/\s+/)[0]).replace(/'s$|\W+$/g, '');
    if (!body.includes(a) || !body.includes(b)) return true;
  }
  return false;
}
/** Keeps a point only when its quote is in our copy word for word and comes from the right kind of opinion. */
export function shapeBrief(raw: RawBrief, c: CaseInfo, opinion: string, part: boolean): Brief | null {
  const own = (v: unknown, max: number) => { const t = tidy(v, max); return stranger(t, c.name, opinion) ? '' : t; };
  const points = (v: unknown, court: boolean, max: number) => (Array.isArray(v) ? (v as RawPoint[]) : []).flatMap((p): Quoted[] => {
    const say = own(p?.say, 500);
    const q = typeof p?.quote === 'string' ? p.quote.replace(/\s+/g, ' ').trim().replace(/^["\u201c]+|["\u201d]+$/g, '') : '';
    const hit = say && q.length <= 700 ? exact(c.id, q) : null;
    if (!hit || hit.at.type === 'votes' || (hit.at.type === 'majority' || hit.at.type === 'plurality') !== court) return [];
    return [{ say, quote: hit.text, page: hit.at.page, type: hit.at.type, author: hit.at.author }];
  }).slice(0, max);
  const b: Brief = {
    facts: own(raw.facts, 1200), issue: own(raw.issue, 400), holding: own(raw.holding, 700), reasoning: points(raw.reasoning, true, 4), others: points(raw.others, false, 3), matters: own(raw.matters, 600),
    questions: (Array.isArray(raw.questions) ? raw.questions : []).map((x) => ({ q: own(x?.q, 300), a: own(x?.a, 600) })).filter((x) => x.q && x.a).slice(0, 4), part,
  };
  return b.facts && b.issue && b.holding && b.reasoning.length ? b : null;
}
