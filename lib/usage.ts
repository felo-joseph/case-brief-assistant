import 'server-only';
import { cache } from 'react';
import { LIMITS, overLimit, type Start, type Use } from './plans';
import { ADMIN_KEY, admin } from './supabase/admin';
import { viewer } from './auth';
import { supabase } from './supabase/server';

export type Usage = { pro: boolean; gift: boolean; until: string | null; ending: boolean; billing: boolean; told: boolean; used: Record<Use, number>; extra?: Record<Use, number> };
export const usage = cache(async (): Promise<Usage | null> => {
  const { data, error } = await (await supabase()).rpc('my_usage');
  return error || !data ? null : (data as Usage);
});
/** Counts one use before anything is spent. `fresh` is false when the result already exists, so it costs nothing. */
export async function startUse(kind: Use, fresh = true): Promise<{ ok: true } | { ok: false; status: number; error: string; upgrade: boolean; pack?: boolean }> {
  const { data, error } = await (await supabase()).rpc('start_use', { p_kind: kind, p_new: fresh });
  // 23503 means the account was deleted, perhaps in another tab.
  if (error?.code === '23503') return { ok: false, status: 401, error: 'This account was deleted, so nothing was run. Sign up again to keep going.', upgrade: false };
  if (error) return { ok: false, status: 503, error: 'That did not work. Wait a moment and try again.', upgrade: false };
  const r = data as Start;
  if (r === 'ok') return { ok: true };
  const u = await usage();
  return { ok: false, status: 429, ...overLimit(kind, r, u?.pro ?? false, u ? canAdd(u) : false) };
}
/** After a failure on our side, the use goes back to the person. Returns what to add to the message. */
export async function giveBack(kind: Use): Promise<string> {
  const { user } = await viewer();
  if (!ADMIN_KEY || !user) return '';
  const { data, error } = await admin().rpc('give_back', { p_user: user.id, p_kind: kind });
  return !error && data === true ? ' This one did not count toward your plan.' : '';
}
const most = (u: Usage, k: Use) => LIMITS[u.pro ? 'pro' : 'free'][k];
const monthLeft = (u: Usage, k: Use) => Math.max(0, most(u, k) - (u.used[k] ?? 0));
/** What is left of any extra packs. They only work with Pro. */
export const extraLeft = (u: Usage, k: Use) => (u.pro ? u.extra?.[k] ?? 0 : 0);
export const left = (u: Usage, k: Use) => monthLeft(u, k) + extraLeft(u, k);
/** "12 of 100 questions left this month, plus 50 extra" */
export const leftNote = (u: Usage, k: Use, what = '') => `${monthLeft(u, k)} of ${most(u, k)} ${what && `${what} `}left this month${extraLeft(u, k) ? `, plus ${extraLeft(u, k)} extra` : ''}.`;
/** Only people paying for Pro can add a pack. `extra` is missing until the database has the pack rules. */
export const canAdd = (u: Usage) => u.pro && !u.gift && u.billing && Boolean(u.extra);
/** A pack is offered only once something has run out, so nobody buys one they do not need. */
export const ranOut = (u: Usage) => (Object.keys(LIMITS.pro) as Use[]).some((k) => most(u, k) > 0 && !left(u, k));

const WHAT: Partial<Record<Use, string>> = { ask: 'questions', precedent: 'searches' };
/** The same line the page showed when it opened, counted again now. The page swaps it in, so nothing has to reload. */
export async function leftNow(kind: Use): Promise<{ left?: string }> { const u = await usage().catch(() => null); return u ? { left: leftNote(u, kind, WHAT[kind]) } : {}; }
