import type { Metadata } from 'next';
import { PageHead } from '@/components/ui';
import { ASK_ON } from '@/lib/ask';
import { viewer } from '@/lib/auth';
import { MAX_QUESTION } from '@/lib/answer-shape';
import { AnswerView } from '@/components/answer';
import { SignUpWall } from '@/components/sign-up-wall';
import { COMMON, READY, asAnswer } from '@/lib/answers';
import { LIMITS } from '@/lib/plans';
import { leftNote, usage } from '@/lib/usage';
import { AskBox } from './ask-box';
export const metadata: Metadata = { title: 'Ask a legal question' };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const start = typeof q === 'string' ? q.slice(0, MAX_QUESTION) : '';
  const who = await viewer();
  const plan = who.user ? await usage() : null;
  return (
    <>
      <PageHead id="ask" title="Ask a legal question">Any question about law, courts or government, big or small. We look for an official source and show it to you. If we cannot find one, we still answer and tell you so.</PageHead>
      <div className="wrap"><div className="max-w-4xl">{who.full ? <AskBox start={start} live={ASK_ON} note={plan ? leftNote(plan, 'ask', 'questions') : ''} />
        : <><SignUpWall title={start ? `Sign up free to get an answer to \u201c${start.slice(0, 100)}\u201d` : 'Ask your own question'} next={start ? `/ask?q=${encodeURIComponent(start)}` : '/ask'}>A free account gives you {LIMITS.free.ask} new questions a month, plus {COMMON.length} prepared answers you can open any time.</SignUpWall>{!start && <article className="mt-10 rounded-2xl border-2 border-line p-6 sm:p-8"><p className="font-bold text-(--c)">Here is one to start</p><h2 className="mt-1 mb-5 text-3xl">{READY[0].q}</h2><AnswerView answer={asAnswer(READY[0])} /></article>}</>}</div></div>
    </>
  );
}
