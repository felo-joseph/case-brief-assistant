import 'server-only';
import { cut, storable, storableAll } from './clean-text';
import type { Brief } from './brief-shape';
import type { Precedent } from './precedent-shape';
import { supabase } from './supabase/server';
import type { Item, SavedData } from './history-shape';
import type { Mark } from './annotations';

/** Returns true when saved, false when history is paused, null when it failed. */
export async function remember(kind: Item['kind'], title: string, ref: string | null, data: SavedData | null): Promise<boolean | null> {
  const r = await (await supabase()).rpc('remember', { p_kind: kind, p_title: cut(storable(title), 300), p_ref: ref, p_data: storableAll(data) });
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
/** The last few precedent searches, to practice on. */
export async function savedSearches(userId: string): Promise<{ id: number; p: Precedent }[]> {
  const { data } = await (await supabase()).from('history').select('id, data').eq('user_id', userId).eq('kind', 'precedent').order('seen_at', { ascending: false }).limit(5);
  return ((data ?? []) as { id: number; data: SavedData | null }[]).flatMap((r) => (r.data?.precedent ? [{ id: r.id, p: r.data.precedent }] : []));
}
/** null means they could not be loaded. */
export async function marksFor(caseId: string, userId: string): Promise<Mark[] | null> {
  const { data, error } = await (await supabase()).from('marks').select('id, style, quote, start_at, note, brief_id').eq('user_id', userId).eq('case_id', caseId).limit(500);
  return error ? null : data.map((m) => ({ id: m.id, style: m.style, quote: m.quote, start: m.start_at, note: m.note, brief: m.brief_id !== null }));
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
export const FIRST = 10, PAGE = 25;
/** Everything kept about each case, newest first. null means it could not be loaded. */
export async function myCases(): Promise<Kept[] | null> {
  const { data, error } = await (await supabase()).rpc('my_cases');
  return error ? null : (data as Kept[]);
}
/** My History. Every item is listed, but the long results are loaded only for the ones on screen: the first few of each kind, or one page of `show`. */
export async function everything(userId: string, show?: { kind: Item['kind']; page: number }) {
  const sb = await supabase();
  const [h, n, p] = await Promise.all([
    sb.from('history').select('id, kind, ref, title, seen_at').eq('user_id', userId).neq('kind', 'brief').order('seen_at', { ascending: false }).limit(300),
    sb.rpc('my_cases'),
    sb.from('profiles').select('save_history').eq('id', userId).maybeSingle(),
  ]);
  if (h.error || n.error || p.error) return null;
  const all = h.data as Omit<Item, 'data'>[], groups = Map.groupBy(all, (i) => i.kind);
  const seen = show ? (groups.get(show.kind) ?? []).slice((show.page - 1) * PAGE, show.page * PAGE) : [...groups.values()].flatMap((g) => g.slice(0, FIRST));
  const full = seen.filter((i) => i.kind !== 'case').map((i) => i.id);
  const d = full.length ? await sb.from('history').select('id, data').eq('user_id', userId).in('id', full) : { data: [], error: null };
  if (d.error) return null;
  const data = new Map((d.data as Pick<Item, 'id' | 'data'>[]).map((x) => [x.id, x.data]));
  const count = (k: Item['kind']) => groups.get(k)?.length ?? 0;
  return { items: seen.map((i): Item => ({ ...i, data: data.get(i.id) ?? null })), total: all.length, count, cases: n.data as Kept[], on: p.data?.save_history !== false };
}
