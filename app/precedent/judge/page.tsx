import type { Metadata } from 'next';
import Link from 'next/link';
import { RoundView } from '@/components/practice';
import { SignUpWall } from '@/components/sign-up-wall';
import { PrecedentTabs } from '@/components/tabs';
import { PageHead } from '@/components/ui';
import { viewer } from '@/lib/auth';
import { savedSearches } from '@/lib/history';
import { LIMITS } from '@/lib/plans';
import type { Practice } from '@/lib/practice-shape';
import { PRECEDENT_ON } from '@/lib/precedent';
import { refresh } from '@/lib/precedent-shape';
import { disputes } from '@/lib/rounds';
import { leftNote, usage } from '@/lib/usage';
import { Room } from './room';
export const metadata: Metadata = { title: 'Practice with a judge' };
// Written by us for people who do not have Pro yet. It is always labeled as a sample.
const SAMPLE: Practice = { question: 'Can a public school punish a student for a post made at home?', turns: [{
  q: 'Counsel, your client made this post at home. Would your answer change if she had made it in the school parking lot?',
  answer: 'It could, Your Honor. In Mahanoy, the Court said schools have less power over what students say off campus. A parking lot is school grounds, so the school would have a stronger case there. But my client was at home on a weekend.',
  feedback: { mark: 'close', good: 'You answered the question first, then came back to your own facts.', push: 'Even on school grounds, does the school win automatically? What would it still have to show?', better: 'Bring in Tinker. Say that even at school, the school needs proof of real disruption, then point out what the record shows about that.' },
}] };
export default async function Page() {
  const { user } = await viewer(), plan = user ? await usage() : null, pro = plan?.pro === true;
  const saved = user && pro ? await savedSearches(user.id) : [];
  const mine = saved.flatMap((s) => { const p = refresh(s.p); return p?.issues.some((i) => i.for.length + i.against.length) ? [{ id: s.id, p }] : []; });
  return (
    <>
      <PageHead id="precedent" steps={false} title="Practice with a judge" tabs={<PrecedentTabs at="judge" pro={pro} />}>A mock trial on your own case. An AI judge who knows your facts asks you hard questions, and you get notes after every answer.</PageHead>
      <div className="wrap">
        {!PRECEDENT_ON ? <p className="mb-8 max-w-4xl rounded-2xl bg-(--t) p-6 text-lg"><strong>The judge is not switched on yet.</strong></p>
          : pro ? <Room ready={disputes()} mine={mine} note={leftNote(plan, 'practice', 'rounds')} />
          : user ? <aside aria-label="Pro" className="max-w-4xl aura rounded-3xl p-6 sm:p-8"><h2 className="text-3xl font-extrabold">Practice with a judge is part of Pro</h2><p className="mt-2 max-w-[56ch] text-lg">Pro includes {LIMITS.pro.practice} rounds a month. Find precedent for your case, then argue it in front of a judge who asks about your facts.</p><p className="mt-5"><Link prefetch={false} className="btn bg-ink!" href="/pricing">See what Pro includes</Link></p></aside>
          : <SignUpWall title="Argue your own case" next="/precedent/judge">Practice with a judge comes with Pro. Start with a free account and find precedent for your case first.</SignUpWall>}
        {pro ? <p className="mt-10 max-w-4xl text-[15px] text-soft">The ready-made disputes are made up, and we drafted them with help from an AI tool. A lawyer has not reviewed them. The cases and quotes in them are real and matched to our library. To see your old rounds, open <Link className="link" prefetch={false} href="/history?show=practice">My History</Link>.</p>
          : <section className="mt-12 max-w-4xl border-t border-line pt-10"><p className="mb-6 max-w-3xl rounded-xl bg-tint px-5 py-4"><strong>Sample.</strong> One question out of five. We drafted this with help from an AI tool, for a student suspended over a post made at home.</p><RoundView r={SAMPLE} /></section>}
      </div>
    </>
  );
}
