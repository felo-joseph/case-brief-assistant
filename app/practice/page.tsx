import type { Metadata } from 'next';
import Link from 'next/link';
import { SignUpWall } from '@/components/sign-up-wall';
import { PageHead } from '@/components/ui';
import { viewer } from '@/lib/auth';
import { savedSearches } from '@/lib/history';
import { LIMITS } from '@/lib/plans';
import { PRECEDENT_ON } from '@/lib/precedent';
import { refresh } from '@/lib/precedent-shape';
import { disputes } from '@/lib/rounds';
import { leftNote, usage } from '@/lib/usage';
import { Room } from './room';
export const metadata: Metadata = { title: 'Practice with a judge' };
export default async function Page() {
  const { user } = await viewer();
  const [plan, saved] = user ? await Promise.all([usage(), savedSearches(user.id)]) : [null, []];
  const mine = saved.flatMap((s) => { const p = refresh(s.p); return p?.issues.some((i) => i.for.length + i.against.length) ? [{ id: s.id, p }] : []; });
  return (
    <>
      <PageHead id="practice" title="Practice with a judge">Stand up for one side of a case while an AI judge asks you hard questions, the way a moot court bench would. You get notes after every answer.</PageHead>
      <div className="wrap">
        {!PRECEDENT_ON && <p className="mb-8 max-w-4xl rounded-2xl bg-(--t) p-6 text-lg"><strong>The judge is not switched on yet.</strong> You can still read the disputes below.</p>}
        {PRECEDENT_ON && !user && <div className="mb-10"><SignUpWall title="Step up to the bench" next="/practice">A free account gives you {LIMITS.free.practice} round a month. Pick a dispute below once you are in.</SignUpWall></div>}
        <Room ready={disputes()} mine={mine} live={PRECEDENT_ON && Boolean(user)} note={plan ? leftNote(plan, 'practice', 'rounds') : ''} />
        <p className="mt-10 max-w-4xl text-[15px] text-soft">The ready-made disputes are made up, and we drafted them with help from an AI tool. A lawyer has not reviewed them. The cases and quotes in them are real and matched to our library. To see your old rounds, open <Link className="link" prefetch={false} href="/history?show=practice">My History</Link>.</p>
      </div>
    </>
  );
}
