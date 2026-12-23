// What each plan includes, per calendar month. supabase/schema.sql holds the same numbers, and a test compares them.
export type Use = 'ask' | 'precedent' | 'brief' | 'practice' | 'feedback';
export type Plan = 'free' | 'pro';
export const LIMITS: Record<Plan, Record<Use, number>> = {
  free: { ask: 8, precedent: 5, brief: 3, practice: 1, feedback: 5 },
  pro: { ask: 100, precedent: 60, brief: 60, practice: 30, feedback: 150 },
};
/** How much of a document one search reads. About 20,000 words, or 40,000 with Pro. */
export const DOC_CHARS: Record<Plan, number> = { free: 120_000, pro: 240_000 };
export const PRICE = { month: 12, year: 120 };
export const USE_NAME: Record<Use, string> = { precedent: 'Precedent searches', ask: 'Questions', brief: 'Case briefs', practice: 'Practice rounds with a judge', feedback: 'Practice answers' };
const MANY: Record<Use, string> = { ask: 'questions', precedent: 'precedent searches', brief: 'case briefs', practice: 'practice rounds', feedback: 'practice answers' };
export type Start = 'ok' | 'mine' | 'site';
/** What to say when a limit is reached. */
export function overLimit(kind: Use, why: Exclude<Start, 'ok'>, pro: boolean): { error: string; upgrade: boolean } {
  if (why === 'site') return { error: `The site has used up its free ${MANY[kind]} for this month. They come back on the 1st.`, upgrade: false };
  return { error: `You have used all ${LIMITS[pro ? 'pro' : 'free'][kind]} ${LIMITS[pro ? 'pro' : 'free'][kind] === 1 ? MANY[kind].replace(/s$/, '') : MANY[kind]} in your ${pro ? 'Pro' : 'free'} plan this month. They come back on the 1st.`, upgrade: !pro };
}
