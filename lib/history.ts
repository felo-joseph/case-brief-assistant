import 'server-only';
import type { Brief } from './brief-shape';
import { supabase } from './supabase/server';
import type { Item, SavedData } from './history-shape';

/** Returns true when saved, false when history is paused, null when it failed. */
export async function remember(kind: Item['kind'], title: string, ref: string | null, data: SavedData | null): Promise<boolean | null> {
  const r = await (await supabase()).rpc('remember', { p_kind: kind, p_title: title, p_ref: ref, p_data: data });
  return r.error ? null : r.data === true;
}
export type Note = { case_id: string; body: string; updated_at: string };
/** null means we could not load it, which is not the same as having no note. */
export async function noteFor(caseId: string, userId: string): Promise<string | null> {
  const { data, error } = await (await supabase()).from('notes').select('body').eq('user_id', userId).eq('case_id', caseId).maybeSingle();
  return error ? null : (data?.body ?? '');
}
/** A brief this person already opened. */
export async function briefFor(caseId: string, userId: string): Promise<Brief | null> {
  const { data } = await (await supabase()).from('history').select('data').eq('user_id', userId).eq('ref', `brief-${caseId}`).maybeSingle();
  return (data?.data as SavedData | null)?.brief ?? null;
}
export async function everything(userId: string) {
  const sb = await supabase();
  const [h, n, p] = await Promise.all([
    sb.from('history').select('id, kind, ref, title, data, seen_at').eq('user_id', userId).order('seen_at', { ascending: false }).limit(300),
    sb.from('notes').select('case_id, body, updated_at').eq('user_id', userId).order('updated_at', { ascending: false }).limit(500),
    sb.from('profiles').select('save_history').eq('id', userId).maybeSingle(),
  ]);
  if (h.error || n.error || p.error) return null;
  return { items: h.data as Item[], notes: n.data as Note[], on: p.data?.save_history !== false };
}
