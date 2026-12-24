import { findQuote, getInfo } from './db';
import { gone, namesAnother, shapeFacts, tidy, type Point, type Precedent } from './precedent-shape';

export type JudgeQuestion = { q: string; about: string | null };
export type Feedback = { mark: 'strong' | 'close' | 'weak'; good: string; push: string; better: string };
export type Turn = { q: string; answer: string; feedback: Feedback };
export type Practice = { question: string; turns: Turn[] };
export const MAX_ANSWER = 1500;

/** Which cases a result names, before any of it is trusted. */
export const caseIds = (v: unknown): string[] => ((v as Partial<Precedent> | null)?.issues ?? []).slice?.(0, 3).flatMap((i) => [i?.for, i?.against].flatMap((l) => (Array.isArray(l) ? l.slice(0, 4) : []).flatMap((x) => (typeof x?.id === 'string' ? [x.id] : [])))) ?? [];
/** The page sends back the search result it is showing. Only parts we can check again are used. */
export function cleanResult(v: unknown): Precedent | null {
  const p = v as Partial<Precedent> | null;
  if (!p || !Array.isArray(p.issues) || !tidy(p.question, 280)) return null;
  const side = (l: unknown): Point[] => (Array.isArray(l) ? l : []).slice(0, 4).flatMap((x) => {
    const c = typeof x?.id === 'string' ? getInfo(x.id) : null;
    const at = c && !gone(c.later) && typeof x.quote === 'string' && x.quote.length <= 800 ? findQuote(c.id, x.quote) : null;
    return c && at ? [{ id: c.id, name: c.name, cite: c.cite, year: c.year, page: at.page, type: at.type, author: at.author, quote: x.quote as string, why: tidy(x.why, 600), tip: '', cited: false, later: c.later, court: c.court, place: c.place }] : [];
  });
  const issues = p.issues.slice(0, 3).map((i) => ({ question: tidy(i?.question, 280), for: side(i?.for), against: side(i?.against), turns: tidy(i?.turns, 600) })).filter((i) => i.for.length + i.against.length);
  return issues.length ? { facts: shapeFacts(p.facts), state: p.state === true, about: tidy(p.about, 700), question: tidy(p.question, 280), you: tidy(p.you, 300), them: tidy(p.them, 300), issues, warn: [] } : null;
}
export const caseNames = (p: Precedent) => [...new Set(p.issues.flatMap((i) => [...i.for, ...i.against]).map((x) => x.name))];
export function shapeQuestions(raw: unknown, p: Precedent): JudgeQuestion[] {
  const names = caseNames(p);
  return (Array.isArray(raw) ? raw : []).flatMap((x) => { const q = tidy(x, 400); return q.length > 15 && !namesAnother(q, names) ? [{ q, about: names.find((n) => q.includes(n)) ?? null }] : []; }).slice(0, 5);
}
export function shapeFeedback(raw: { mark?: unknown; good?: unknown; push?: unknown; better?: unknown }, names: string[]): Feedback | null {
  const own = (v: unknown) => { const t = tidy(v, 600); return namesAnother(t, names) ? '' : t; };
  const mark = (['strong', 'close', 'weak'] as const).find((m) => m === raw.mark);
  const f = mark && { mark, good: own(raw.good), push: own(raw.push), better: own(raw.better) };
  return f && f.push ? f : null;
}
/** What My History keeps from a finished round. */
export function practiceFrom(v: { question?: unknown; turns?: unknown }): Practice | null {
  const question = tidy(v.question, 280);
  const turns = (Array.isArray(v.turns) ? v.turns : []).slice(0, 5).flatMap((t): Turn[] => {
    const q = tidy(t?.q, 400), answer = typeof t?.answer === 'string' ? t.answer.trim().slice(0, MAX_ANSWER) : '', f = t?.feedback;
    const mark = (['strong', 'close', 'weak'] as const).find((m) => m === f?.mark);
    return q && answer && mark ? [{ q, answer, feedback: { mark, good: tidy(f.good, 600), push: tidy(f.push, 600), better: tidy(f.better, 600) } }] : [];
  });
  return question && turns.length ? { question, turns } : null;
}
