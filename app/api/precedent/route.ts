import { viewer } from '@/lib/auth';
import { remember } from '@/lib/history';
import { PRECEDENT_ON, findPrecedent } from '@/lib/precedent';
import { MIN_CHARS, SIDES, type Side } from '@/lib/precedent-limits';
import { badRequest, hold, json, runId, say, type Reply } from '@/lib/api';
import { DOC_CHARS } from '@/lib/plans';
import { giveBack, leftNow, startUse, usage } from '@/lib/usage';

export const maxDuration = 200;
const PROBLEM = {
  notlegal: 'We could not find a legal dispute in that. Try a case, a brief, a moot court problem or a few paragraphs about who is suing and why.',
  nofit: 'We did not find a case that truly fits, so we would rather show nothing. Try adding the facts that matter most, or type the point you want to win.',
  declined: 'We cannot work with that document. Try another one.',
  busy: 'The search did not finish. Wait a moment and try again.',
};

export async function POST(req: Request) {
  if (badRequest(req)) return say(403, { error: 'We could not read that request.' });
  if (!PRECEDENT_ON) return say(503, { error: 'Precedent searches are not switched on yet.' });
  if (!(await viewer()).user) return say(401, { error: 'Log in to search for precedent.' });
  if (Number(req.headers.get('content-length')) > 1_000_000) return say(413, { error: 'That is too long. Try a shorter part of it.' });
  const b = await json(req, 1_000_000);
  if (typeof b?.text !== 'string' || b.text.trim().length < MIN_CHARS) return say(400, { error: 'Add a little more. A few paragraphs about the case is enough.' });
  if (!SIDES.some((s) => s.id === b.side)) return say(400, { error: 'Pick the side you are arguing.' });
  // The database counts first, so many requests at once cannot slip past the limit.
  const plan = await usage();
  const go = await startUse('precedent');
  if (!go.ok) return say(go.status, go);
  const text = b.text.trim(), side = b.side as Side, focus = typeof b.focus === 'string' ? b.focus.trim().slice(0, 300) : '';
  return hold((async (): Promise<Reply> => {
    const r = await findPrecedent(text, side, focus, DOC_CHARS[plan?.pro ? 'pro' : 'free']).catch((e) => { console.error('precedent broke', (e as Error).name); return { problem: 'busy' as const }; });
    // No cases means it does not count, whatever the reason.
    if ('problem' in r) { const back = await giveBack('precedent'); return { status: r.problem === 'busy' ? 502 : 422, body: { error: PROBLEM[r.problem] + back, ...(await leftNow('precedent')) } }; }
    const saved = await remember('precedent', r.precedent.question, runId(b.run), { precedent: r.precedent });
    return { status: 200, body: { precedent: r.precedent, saved: saved === true, ...(await leftNow('precedent')) } };
  })());
}
