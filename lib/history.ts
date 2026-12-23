import 'server-only';
import type { Brief } from './brief-shape';
import { supabase } from './supabase/server';
import type { Item, SavedData } from './history-shape';
import type { Mark } from './annotations';

/** Returns true when saved, false when history is paused, null when it failed. */
export async function remember(kind: Item['kind'], title: string, ref: string | null, data: SavedData | null): Promise<boolean | null> {
  const r = await (await supabase()).rpc('remember', { p_kind: kind, p_title: title, p_ref: ref, p_data: data });
  return r.error ? null : r.data === true;
}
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
/** null means they could not be loaded. */
export async function marksFor(caseId: string, userId: string): Promise<Mark[] | null> {
  const { data, error } = await (await supabase()).from('marks').select('id, style, quote, start_at, note').eq('user_id', userId).eq('case_id', caseId).limit(500);
  return error ? null : data.map((m) => ({ id: m.id, style: m.style, quote: m.quote, start: m.start_at, note: m.note }));
}
export async function coursesFor(caseId: string, userId: string): Promise<{ here: string[]; mine: string[] } | null> {
  const sb = await supabase(), all = () => sb.from('case_courses').select('course').eq('user_id', userId);
  const [here, mine] = await Promise.all([all().eq('case_id', caseId).order('course').limit(100), all().limit(1000)]);
  return here.error || mine.error ? null : { here: here.data.map((r) => r.course), mine: [...new Set(mine.data.map((r) => r.course as string))].sort() };
}
/** What someone kept about one case. `at` is when they last touched it. */
export type Kept = { case_id: string; brief: number | null; note: string; courses: string[]; marks: number; latest: Pick<Mark, 'id' | 'style' | 'quote' | 'note'>[]; at: string };
export type Hit = { case_id: string; kind: 'brief' | 'mark' | 'note'; text: string };
export async function searchMine(q: string): Promise<Hit[] | null> {
  const { data, error } = await (await supabase()).rpc('search_mine', { p_q: q });
  return error ? null : (data as Hit[]);
}
export async function everything(userId: string) {
  const sb = await supabase();
  const [h, n, p] = await Promise.all([
    sb.from('history').select('id, kind, ref, title, data, seen_at').eq('user_id', userId).neq('kind', 'brief').order('seen_at', { ascending: false }).limit(300),
    sb.rpc('my_cases'),
    sb.from('profiles').select('save_history').eq('id', userId).maybeSingle(),
  ]);
  if (h.error || n.error || p.error) return null;
  return { items: h.data as Item[], cases: n.data as Kept[], on: p.data?.save_history !== false };
}
