import { viewer } from '@/lib/auth';
import { ASK_ON, lookUp } from '@/lib/ask';
import { remember } from '@/lib/history';
import { supabase } from '@/lib/supabase/server';

export const maxDuration = 60;
const say = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const PROBLEM = {
  offtopic: 'That does not look like a question about law or government. Try asking it another way.',
  nosource: 'We could not find an official source that answers this, so we would rather not guess. Try different words, or ask a librarian.',
  declined: 'We cannot answer that one. Try asking it another way.',
  busy: 'The lookup did not finish. Wait a moment and try again.',
};

export async function POST(req: Request) {
  const from = req.headers.get('sec-fetch-site');
  if ((from && from !== 'same-origin') || !req.headers.get('content-type')?.startsWith('application/json')) return say(403, { error: 'We could not read that request.' });
  if (!ASK_ON) return say(503, { error: 'Live answers are not switched on yet. The prepared answers below are open to everyone.' });
  if (!(await viewer()).user) return say(401, { error: 'Log in to look up a new question.' });
  const text = await req.text();
  let q: unknown;
  try { q = text.length < 4000 ? JSON.parse(text)?.question : null; } catch { q = null; }
  if (typeof q !== 'string' || q.trim().length < 6 || q.trim().length > 300) return say(400, { error: 'Ask in one sentence, up to 300 characters.' });
  // The database counts first, so many requests at once cannot slip past the limit.
  const { data, error } = await (await supabase()).rpc('start_ask');
  if (error) return say(503, { error: PROBLEM.busy });
  if (data === 'day') return say(429, { error: 'You have used your 8 lookups for today. They come back tomorrow. The prepared answers are always open.' });
  if (data === 'month') return say(429, { error: 'The site has used up its lookups for this month, which keeps it free. They come back on the 1st. The prepared answers are always open.' });
  const r = await lookUp(q.trim());
  if ('problem' in r) return say(r.problem === 'busy' ? 502 : 422, { error: PROBLEM[r.problem] });
  const saved = await remember('ask', q.trim(), null, { answer: r.answer });
  return say(200, { answer: r.answer, saved: saved === true });
}
