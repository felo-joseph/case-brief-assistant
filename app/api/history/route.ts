import { viewer } from '@/lib/auth';
import { asAnswer, ready } from '@/lib/answers';
import { getInfo } from '@/lib/db';
import { remember } from '@/lib/history';
import { checkTitle, cleanCites } from '@/lib/history-shape';
import { practiceFrom } from '@/lib/practice-shape';

const reply = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const isCase = (id: string) => Boolean(getInfo(id));

export async function POST(req: Request) {
  const from = req.headers.get('sec-fetch-site');
  if ((from && from !== 'same-origin') || !req.headers.get('content-type')?.startsWith('application/json')) return reply(403, {});
  if (!(await viewer()).user) return reply(401, {});
  const text = await req.text();
  if (text.length > 60_000) return reply(413, {});
  let b;
  try { b = JSON.parse(text); } catch { return reply(400, {}); }
  let saved: boolean | null | undefined;
  if (b?.kind === 'case') {
    const c = typeof b.id === 'string' ? getInfo(b.id) : null;
    if (c) saved = await remember('case', `${c.name}, ${c.cite}`.slice(0, 300), c.id, null);
  } else if (b?.kind === 'check') {
    const cites = cleanCites(b.cites, isCase);
    if (cites.length) saved = await remember('check', checkTitle(cites), null, { cites });
  } else if (b?.kind === 'ask') {
    const r = typeof b.id === 'string' ? ready(b.id) : null;
    if (r) saved = await remember('ask', r.q, `ask-${r.id}`, { answer: asAnswer(r) });
  } else if (b?.kind === 'practice') {
    const p = practiceFrom(b);
    if (p) saved = await remember('practice', p.question, null, { practice: p });
  }
  return saved === undefined ? reply(400, {}) : saved === null ? reply(502, {}) : reply(200, { saved });
}
