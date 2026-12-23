import { badRequest, json, say } from '@/lib/api';
import { viewer } from '@/lib/auth';
import { asAnswer, ready } from '@/lib/answers';
import { getInfo } from '@/lib/db';
import { remember } from '@/lib/history';
import { checkTitle, cleanCites } from '@/lib/history-shape';
import { practiceFrom } from '@/lib/practice-shape';

const isCase = (id: string) => Boolean(getInfo(id));

export async function POST(req: Request) {
  if (badRequest(req)) return say(403, {});
  if (!(await viewer()).user) return say(401, {});
  const b = await json(req, 150_000);
  if (!b) return say(400, {});
  let saved: boolean | null | undefined;
  if (b.kind === 'case') {
    const c = typeof b.id === 'string' ? getInfo(b.id) : null;
    if (c) saved = await remember('case', `${c.name}, ${c.cite}`.slice(0, 300), c.id, null);
  } else if (b.kind === 'check') {
    const cites = cleanCites(b.cites, isCase);
    if (cites.length) saved = await remember('check', checkTitle(cites), null, { cites });
  } else if (b.kind === 'ask') {
    const r = typeof b.id === 'string' ? ready(b.id) : null;
    if (r) saved = await remember('ask', r.q, `ask-${r.id}`, { answer: asAnswer(r) });
  } else if (b.kind === 'practice') {
    const p = practiceFrom(b);
    if (p) saved = await remember('practice', p.question, null, { practice: p });
  }
  return saved === undefined ? say(400, {}) : saved === null ? say(502, {}) : say(200, { saved });
}
