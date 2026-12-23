import 'server-only';
import { cache } from 'react';
import { LIMITS, overLimit, type Start, type Use } from './plans';
import { ADMIN_KEY, admin } from './supabase/admin';
import { viewer } from './auth';
import { supabase } from './supabase/server';

export type Usage = { pro: boolean; gift: boolean; until: string | null; ending: boolean; billing: boolean; told: boolean; used: Record<Use, number> };
export const usage = cache(async (): Promise<Usage | null> => {
  const { data, error } = await (await supabase()).rpc('my_usage');
  return error || !data ? null : (data as Usage);
});
/** Counts one use before anything is spent. `fresh` is false when the result already exists, so it costs nothing. */
export async function startUse(kind: Use, fresh = true): Promise<{ ok: true } | { ok: false; status: number; error: string; upgrade: boolean }> {
  const { data, error } = await (await supabase()).rpc('start_use', { p_kind: kind, p_new: fresh });
  // 23503 means the account was deleted, perhaps in another tab.
  if (error?.code === '23503') return { ok: false, status: 401, error: 'This account was deleted, so nothing was run. Sign up again to keep going.', upgrade: false };
  if (error) return { ok: false, status: 503, error: 'That did not work. Wait a moment and try again.', upgrade: false };
  const r = data as Start;
  if (r === 'ok') return { ok: true };
  return { ok: false, status: 429, ...overLimit(kind, r, (await usage())?.pro ?? false) };
}
/** After a failure on our side, the use goes back to the person. Returns what to add to the message. */
export async function giveBack(kind: Use): Promise<string> {
  const { user } = await viewer();
  if (!ADMIN_KEY || !user) return '';
  const { data, error } = await admin().rpc('give_back', { p_user: user.id, p_kind: kind });
  return !error && data === true ? ' This one did not count toward your plan.' : '';
}
export const left = (u: Usage, k: Use) => Math.max(0, LIMITS[u.pro ? 'pro' : 'free'][k] - (u.used[k] ?? 0));
