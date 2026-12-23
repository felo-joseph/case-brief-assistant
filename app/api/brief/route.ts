import { badRequest, json, say } from '@/lib/api';
import { viewer } from '@/lib/auth';
import { BRIEF_ON, makeBrief, storedBrief } from '@/lib/brief';
import { getInfo, type CaseInfo } from '@/lib/db';
import { briefFor, remember } from '@/lib/history';
import { giveBack, startUse } from '@/lib/usage';

export const maxDuration = 60;
export async function POST(req: Request) {
  if (badRequest(req)) return say(403, { error: 'We could not read that request.' });
  if (!BRIEF_ON) return say(503, { error: 'Case briefs are not switched on yet.' });
  const { user } = await viewer();
  if (!user) return say(401, { error: 'Log in to get a case brief.' });
  const b = await json(req, 1000);
  const c = typeof b?.id === 'string' ? getInfo(b.id) : null;
  if (!c) return say(400, { error: 'We could not find that case.' });
  // Clicking twice, or in two tabs, waits for the first click instead of using up another brief.
  const mine = `${user.id} ${c.id}`, first = running.get(mine);
  if (first) { const r = await first; return say(r.status, r.body); }
  const work = make(c, user.id).finally(() => running.delete(mine));
  running.set(mine, work);
  const r = await work;
  return say(r.status, r.body);
}
type Reply = { status: number; body: object };
const running = new Map<string, Promise<Reply>>();
async function make(c: CaseInfo, userId: string): Promise<Reply> {
  // Someone who already has this brief gets it back without using another.
  const have = await briefFor(c.id, userId);
  if (have) return { status: 200, body: { brief: have, saved: true } };
  const old = await storedBrief(c.id);
  const go = await startUse('brief', !old);
  if (!go.ok) return { status: go.status, body: go };
  const brief = old ?? (await makeBrief(c.id));
  if (!brief) return { status: 502, body: { error: `We could not make a brief we trust for this case. Try again in a moment.${await giveBack('brief')}` } };
  const saved = await remember('brief', `${c.name}, ${c.cite}`, `brief-${c.id}`, { brief });
  return { status: 200, body: { brief, saved: saved === true } };
}
