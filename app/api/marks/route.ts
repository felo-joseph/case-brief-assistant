import { badRequest, json, say } from '@/lib/api';
import { viewer } from '@/lib/auth';
import { getInfo } from '@/lib/db';
import { cleanMark } from '@/lib/annotations';
import { supabase } from '@/lib/supabase/server';

const FAIL = 'We could not save that. Try again in a moment.';
/** Adds, changes or removes one highlight, underline or comment. */
export async function POST(req: Request) {
  if (badRequest(req)) return say(403, { error: 'We could not read that request.' });
  const { user } = await viewer();
  if (!user) return say(401, { error: 'Log in again to save this.' });
  const b = await json(req, 40_000), sb = await supabase();
  if (Number.isSafeInteger(b?.remove)) { const { error } = await sb.from('marks').delete().eq('user_id', user.id).eq('id', b!.remove); return error ? say(502, { error: 'We could not remove that. Try again in a moment.' }) : say(200, { ok: true }); }
  const m = b && cleanMark(b), c = typeof b?.case === 'string' ? getInfo(b.case) : null;
  if (!m || !c || !(b.id === null || Number.isSafeInteger(b.id))) return say(400, { error: 'That selection is too long or could not be read. Try a shorter one.' });
  const words = { p_case: c.id, p_style: m.style, p_quote: m.quote, p_start: m.start, p_note: m.note }, onBrief = b.id === null && b.brief === true;
  const { data, error } = await (onBrief ? sb.rpc('save_brief_mark', words) : sb.rpc('save_mark', { ...words, p_id: b.id }));
  if (error) return say(error.code === 'P0001' ? 409 : 502, { error: error.code === 'P0001' ? 'That is the most we can keep, 500 on one case or 5,000 in all. Remove one first.' : FAIL });
  return data === null ? say(409, { error: onBrief ? 'This brief is not saved in your history, so we could not add to it. Reload the page and open the brief again.' : 'That highlight is no longer saved. Reload the page to see what is.' }) : say(200, { id: Number(data) });
}
