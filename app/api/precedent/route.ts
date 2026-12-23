import { viewer } from '@/lib/auth';
import { remember } from '@/lib/history';
import { PRECEDENT_ON, findPrecedent } from '@/lib/precedent';
import { MIN_CHARS, PER_DAY, SIDES, type Side } from '@/lib/precedent-limits';
import { supabase } from '@/lib/supabase/server';

export const maxDuration = 60;
const say = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const PROBLEM = {
  notlegal: 'We could not find a legal dispute in that. Try a case, a brief, a moot court problem or a few paragraphs about who is suing and why.',
  nofit: 'We did not find a case in our library that truly fits, so we would rather show nothing. Our library is Supreme Court cases only. State law questions often need a state case, and a librarian can help you find one.',
  declined: 'We cannot work with that document. Try another one.',
  busy: 'The search did not finish. Wait a moment and try again.',
};

export async function POST(req: Request) {
  const from = req.headers.get('sec-fetch-site');
  if ((from && from !== 'same-origin') || !req.headers.get('content-type')?.startsWith('application/json')) return say(403, { error: 'We could not read that request.' });
  if (!PRECEDENT_ON) return say(503, { error: 'Precedent searches are not switched on yet.' });
  if (!(await viewer()).user) return say(401, { error: 'Log in to search for precedent.' });
  if (Number(req.headers.get('content-length')) > 1_000_000) return say(413, { error: 'That is too long. Try a shorter part of it.' });
  let b: { text?: unknown; side?: unknown; focus?: unknown; ok?: unknown } | null;
  try { b = JSON.parse(await req.text()); } catch { b = null; }
  if (typeof b?.text !== 'string' || b.text.trim().length < MIN_CHARS) return say(400, { error: 'Add a little more. A few paragraphs about the case is enough.' });
  if (!SIDES.some((s) => s.id === b.side)) return say(400, { error: 'Pick the side you are arguing.' });
  if (b.ok !== true) return say(400, { error: 'Tick the box to say this is not a real client\u2019s file.' });
  // The database counts first, so many requests at once cannot slip past the limit.
  const { data, error } = await (await supabase()).rpc('start_precedent');
  if (error) return say(503, { error: PROBLEM.busy });
  if (data !== 'ok') return say(429, { error: data === 'day' ? `You have used your ${PER_DAY} precedent searches for today. They come back tomorrow.` : 'The site has used up its precedent searches for this month, which keeps it free. They come back on the 1st.' });
  const r = await findPrecedent(b.text.trim(), b.side as Side, typeof b.focus === 'string' ? b.focus.trim().slice(0, 300) : '');
  if ('problem' in r) return say(r.problem === 'busy' ? 502 : 422, { error: PROBLEM[r.problem] });
  const saved = await remember('precedent', r.precedent.question, null, { precedent: r.precedent });
  return say(200, { precedent: r.precedent, saved: saved === true });
}
