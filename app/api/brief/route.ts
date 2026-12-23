import { badRequest, json, say } from '@/lib/api';
import { viewer } from '@/lib/auth';
import { BRIEF_ON, makeBrief, storedBrief } from '@/lib/brief';
import { getInfo } from '@/lib/db';
import { remember } from '@/lib/history';
import { startUse } from '@/lib/usage';

export const maxDuration = 60;
export async function POST(req: Request) {
  if (badRequest(req)) return say(403, { error: 'We could not read that request.' });
  if (!BRIEF_ON) return say(503, { error: 'Case briefs are not switched on yet.' });
  if (!(await viewer()).user) return say(401, { error: 'Log in to get a case brief.' });
  const b = await json(req, 1000);
  const c = typeof b?.id === 'string' ? getInfo(b.id) : null;
  if (!c) return say(400, { error: 'We could not find that case.' });
  const old = await storedBrief(c.id);
  const go = await startUse('brief', !old);
  if (!go.ok) return say(go.status, go);
  const brief = old ?? (await makeBrief(c.id));
  if (!brief) return say(502, { error: 'We could not make a brief we trust for this case. Try again in a moment.' });
  const saved = await remember('brief', `${c.name}, ${c.cite}`.slice(0, 300), `brief-${c.id}`, { brief });
  return say(200, { brief, saved: saved === true });
}
