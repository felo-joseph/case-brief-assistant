// What each plan includes, per calendar month. supabase/schema.sql holds the same numbers, and a test compares them.
export type Use = 'ask' | 'precedent' | 'brief' | 'practice' | 'feedback' | 'guidance' | 'sort';
export type Plan = 'free' | 'pro';
export const LIMITS: Record<Plan, Record<Use, number>> = {
  free: { ask: 8, precedent: 5, brief: 3, practice: 0, feedback: 0, guidance: 0, sort: 0 },
  pro: { ask: 100, precedent: 60, brief: 60, practice: 30, feedback: 150, guidance: 15, sort: 45 },
};
/** A one-time pack for a Pro member who has run out. Half a month of Pro, kept until used. If someone used every bit it would cost us about $3.70. */
export const PACK: Record<Use, number> = { ask: 50, precedent: 30, brief: 30, practice: 15, feedback: 75, guidance: 8, sort: 24 };
export const PACK_PRICE = 8;
/** How much of a document one search reads. About 20,000 words, or 40,000 with Pro. */
export const DOC_CHARS: Record<Plan, number> = { free: 120_000, pro: 240_000 };
/** How many PDFs go in one check, and how many citations. Checks have no monthly limit on either plan. */
export const PAPERS: Record<Plan, number> = { free: 1, pro: 5 };
export const MOST_CITES: Record<Plan, number> = { free: 80, pro: 200 };
export const PRICE = { month: 15, year: 125 };
export const USE_NAME: Record<Use, string> = { precedent: 'Precedent searches', ask: 'Questions', brief: 'Case briefs', practice: 'Practice rounds with a judge', feedback: 'Practice answers', guidance: 'Legal Guidance', sort: 'Legal Guidance questions' };
const MANY: Record<Use, string> = { ask: 'questions', precedent: 'precedent searches', brief: 'case briefs', practice: 'practice rounds', feedback: 'practice answers', guidance: 'Legal Guidance lookups', sort: 'Legal Guidance questions' };
export type Start = 'ok' | 'mine' | 'site';
/** What to say when a limit is reached. */
export function overLimit(kind: Use, why: Exclude<Start, 'ok'>, pro: boolean, canAdd = false): { error: string; upgrade: boolean; pack?: boolean } {
  if (why === 'site') return { error: `The site has used up its free ${MANY[kind]} for this month. They come back on the 1st.`, upgrade: false };
  if (!LIMITS[pro ? 'pro' : 'free'][kind]) return { error: `${kind === 'practice' || kind === 'feedback' ? 'Practice with a judge' : 'Legal Guidance'} is part of Pro.`, upgrade: true };
  return { error: `You have used all ${LIMITS[pro ? 'pro' : 'free'][kind]} ${LIMITS[pro ? 'pro' : 'free'][kind] === 1 ? MANY[kind].replace(/s$/, '') : MANY[kind]} in your ${pro ? 'Pro' : 'free'} plan this month. They come back on the 1st.`, upgrade: !pro, ...(canAdd ? { pack: true } : {}) };
}
