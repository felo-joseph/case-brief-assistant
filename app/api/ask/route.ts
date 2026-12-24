import { viewer } from '@/lib/auth';
import { MAX_QUESTION } from '@/lib/answer-shape';
import { ASK_ON, lookUp } from '@/lib/ask';
import { remember } from '@/lib/history';
import { badRequest, hold, json, runId, say, type Reply } from '@/lib/api';
import { giveBack, leftNow, startUse } from '@/lib/usage';

export const maxDuration = 120;
const PROBLEM = {
  offtopic: 'That does not look like a question about law or government. Try asking it another way.',
  nosource: 'We could not put together an answer we trust for that one. Try different words.',
  declined: 'We cannot answer that one. Try asking it another way.',
  busy: 'The answer did not finish. Wait a moment and try again.',
};

export async function POST(req: Request) {
  if (badRequest(req)) return say(403, { error: 'We could not read that request.' });
  if (!ASK_ON) return say(503, { error: 'Live answers are not switched on yet. The prepared answers below still work.' });
  if (!(await viewer()).user) return say(401, { error: 'Log in to look up a new question.' });
  const b = await json(req, 6000), q = typeof b?.question === 'string' ? b.question.trim() : '';
  if (q.length < 3 || q.length > MAX_QUESTION) return say(400, { error: `Type a question, up to ${MAX_QUESTION.toLocaleString('en-US')} characters.` });
  // The database counts first, so many requests at once cannot slip past the limit.
  const go = await startUse('ask');
  if (!go.ok) return say(go.status, go);
  return hold((async (): Promise<Reply> => {
    const r = await lookUp(q).catch((e) => { console.error('ask broke', (e as Error).name); return { problem: 'busy' as const }; });
    // No answer means it does not count, whatever the reason.
    if ('problem' in r) { const back = await giveBack('ask'); return { status: r.problem === 'busy' ? 502 : 422, body: { error: PROBLEM[r.problem] + back, ...(await leftNow('ask')) } }; }
    const saved = await remember('ask', q, runId(b?.run), { answer: r.answer });
    return { status: 200, body: { answer: r.answer, saved: saved === true, ...(await leftNow('ask')) } };
  })());
}
