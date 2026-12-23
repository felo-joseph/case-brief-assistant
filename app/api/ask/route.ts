import { viewer } from '@/lib/auth';
import { ASK_ON, lookUp } from '@/lib/ask';
import { remember } from '@/lib/history';
import { badRequest, json, say } from '@/lib/api';
import { giveBack, startUse } from '@/lib/usage';

export const maxDuration = 60;
const PROBLEM = {
  offtopic: 'That does not look like a question about law or government. Try asking it another way.',
  nosource: 'We could not find an official source that answers this, so we would rather not guess. Try different words, or ask a librarian.',
  declined: 'We cannot answer that one. Try asking it another way.',
  busy: 'The lookup did not finish. Wait a moment and try again.',
};

export async function POST(req: Request) {
  if (badRequest(req)) return say(403, { error: 'We could not read that request.' });
  if (!ASK_ON) return say(503, { error: 'Live answers are not switched on yet. The prepared answers below still work.' });
  if (!(await viewer()).user) return say(401, { error: 'Log in to look up a new question.' });
  const q = (await json(req, 4000))?.question;
  if (typeof q !== 'string' || q.trim().length < 6 || q.trim().length > 300) return say(400, { error: 'Ask in one sentence, up to 300 characters.' });
  // The database counts first, so many requests at once cannot slip past the limit.
  const go = await startUse('ask');
  if (!go.ok) return say(go.status, go);
  const r = await lookUp(q.trim());
  if ('problem' in r) return say(r.problem === 'busy' ? 502 : 422, { error: PROBLEM[r.problem] + (r.problem === 'busy' || r.problem === 'nosource' ? await giveBack('ask') : '') });
  const saved = await remember('ask', q.trim(), null, { answer: r.answer });
  return say(200, { answer: r.answer, saved: saved === true });
}
