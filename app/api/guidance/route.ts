import { badRequest, hold, json, runId, say, type Reply } from '@/lib/api';
import { viewer } from '@/lib/auth';
import { GUIDANCE_ON, explain, sortStory } from '@/lib/guidance';
import { MAX_STORY, MIN_STORY, isPlace } from '@/lib/guidance-limits';
import { cleanHelp, cleanTopic } from '@/lib/guidance-shape';
import { remember } from '@/lib/history';
import { overLimit } from '@/lib/plans';
import { canAdd, giveBack, left, leftNow, startUse, usage } from '@/lib/usage';

export const maxDuration = 180;
const PROBLEM = {
  notlegal: 'We could not find a legal question in that. Say what happened, who is involved and what papers you have.',
  nosource: 'We could not find an official source for that, so we would rather not guess. Your court clerk or a legal aid office can point you to the right rules.',
  declined: 'We cannot help with that one. A lawyer or a legal aid office may be able to.',
  busy: 'That did not finish. Wait a moment and try again.',
};
export async function POST(req: Request) {
  if (badRequest(req)) return say(403, { error: 'We could not read that request.' });
  if (!GUIDANCE_ON) return say(503, { error: 'Legal Guidance is not switched on yet.' });
  if (!(await viewer()).user) return say(401, { error: 'Log in to use Legal Guidance.' });
  // Pro is checked here, and again by the database when it counts the use.
  const plan = await usage();
  if (!plan) return say(503, { error: PROBLEM.busy });
  if (!plan.pro) return say(403, { error: 'Legal Guidance is part of Pro.', upgrade: true });
  if (!left(plan, 'guidance')) return say(429, overLimit('guidance', 'mine', true, canAdd(plan)));
  const b = await json(req, MAX_STORY + 10_000);
  if (!b || !isPlace(b.place)) return say(400, { error: 'Pick a state, or choose Federal or not sure.' });
  if (b.topic !== undefined) {
    const topic = cleanTopic(b.topic);
    if (topic.length < 10) return say(400, { error: PROBLEM.notlegal });
    const go = await startUse('guidance');
    if (!go.ok) return say(go.status, go);
    const place = b.place, help = cleanHelp(b.help);
    return hold((async (): Promise<Reply> => {
      const r = await explain(topic, place, help).catch((e) => { console.error('guidance broke', (e as Error).name); return { problem: 'busy' as const }; });
      if ('problem' in r) { const back = await giveBack('guidance'); return { status: r.problem === 'busy' ? 502 : 422, body: { error: PROBLEM[r.problem] + back, ...(await leftNow('guidance')) } }; }
      return { status: 200, body: { guide: r.guide, saved: (await remember('guidance', topic, runId(b.run), { guide: r.guide })) === true, ...(await leftNow('guidance')) } };
    })());
  }
  const story = typeof b.story === 'string' ? b.story.trim() : '';
  if (story.length < MIN_STORY) return say(400, { error: 'Say a little more. A few sentences is enough.' });
  if (story.length > MAX_STORY) return say(413, { error: 'That is too long. Add only the pages that matter most.' });
  const go = await startUse('sort');
  if (!go.ok) return say(go.status, go);
  const r = await sortStory(story, b.place, typeof b.answers === 'string' ? b.answers.trim().slice(0, 2000) : '');
  return 'problem' in r ? say(r.problem === 'busy' ? 502 : 422, { error: PROBLEM[r.problem] + (await giveBack('sort')) }) : say(200, r);
}
