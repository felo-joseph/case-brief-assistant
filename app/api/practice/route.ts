import { badRequest, hold, json, say, type Reply } from '@/lib/api';
import { viewer } from '@/lib/auth';
import { askLikeAJudge, judgeAnswer } from '@/lib/practice';
import { MAX_ANSWER, caseIds, caseNames, cleanResult } from '@/lib/practice-shape';
import { JUDGE_CHARS } from '@/lib/precedent-limits';
import { PRECEDENT_ON } from '@/lib/precedent';
import { namesAnother, tidy } from '@/lib/precedent-shape';
import { isWide } from '@/lib/courts';
import { loadWide } from '@/lib/wide';
import { giveBack, startUse, usage } from '@/lib/usage';

export const maxDuration = 120;
const BUSY = 'The judge did not answer. Wait a moment and try again.';
export async function POST(req: Request) {
  if (badRequest(req)) return say(403, { error: 'We could not read that request.' });
  if (!PRECEDENT_ON) return say(503, { error: 'Practice is not switched on yet.' });
  if (!(await viewer()).user) return say(401, { error: 'Log in to practice.' });
  const plan = await usage();
  if (!plan) return say(503, { error: 'That did not work. Wait a moment and try again.' });
  if (!plan.pro) return say(403, { error: 'Practice with a judge is part of Pro.', upgrade: true });
  const b = await json(req, 60_000 + JUDGE_CHARS * 2); // quotes and line breaks take two characters each
  await loadWide(caseIds(b?.precedent).filter(isWide)); // so quotes from the wide library can be matched again
  const p = cleanResult(b?.precedent);
  if (!b || !p) return say(400, { error: 'Search for precedent first, then practice with the result.' });
  if (b.answer === undefined) {
    // Held only while the judge writes the questions. It is never saved or logged.
    const doc = typeof b.doc === 'string' ? b.doc.trim().slice(0, JUDGE_CHARS) : '';
    const go = await startUse('practice');
    if (!go.ok) return say(go.status, go);
    return hold((async (): Promise<Reply> => { const questions = await askLikeAJudge(p, doc); return questions ? { status: 200, body: { questions } } : { status: 502, body: { error: BUSY + (await giveBack('practice')) } }; })());
  }
  const question = tidy(b.question, 400);
  const answer = typeof b.answer === 'string' ? b.answer.trim() : '';
  if (question.length < 15 || namesAnother(question, caseNames(p))) return say(400, { error: 'We could not read that question.' });
  if (answer.length < 20) return say(400, { error: 'Say a little more. A sentence or two is enough.' });
  if (answer.length > MAX_ANSWER) return say(400, { error: `Keep it under ${MAX_ANSWER.toLocaleString('en-US')} characters. Judges like short answers too.` });
  const go = await startUse('feedback');
  if (!go.ok) return say(go.status, go);
  return hold((async (): Promise<Reply> => { const feedback = await judgeAnswer(p, question, answer); return feedback ? { status: 200, body: { feedback } } : { status: 502, body: { error: BUSY + (await giveBack('feedback')) } }; })());
}
