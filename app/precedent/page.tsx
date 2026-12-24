import type { Metadata } from 'next';
import { PrecedentView } from '@/components/precedent-view';
import { SignUpWall } from '@/components/sign-up-wall';
import { PrecedentTabs } from '@/components/tabs';
import { PageHead } from '@/components/ui';
import { viewer } from '@/lib/auth';
import { countAll, countCourts } from '@/lib/db';
import { countWideCourts } from '@/lib/wide';
import { DOC_CHARS, LIMITS } from '@/lib/plans';
import { PRECEDENT_ON } from '@/lib/precedent';
import { samplePrecedent } from '@/lib/samples';
import { leftNote, usage } from '@/lib/usage';
import { Finder } from './finder';
export const metadata: Metadata = { title: 'Find Precedent' };
export default async function Page() {
  const member = Boolean((await viewer()).user);
  const plan = member ? await usage() : null;
  const a = countCourts(), b = countWideCourts(), n = (k: 'us' | 'fed' | 'state') => (a[k] + b[k]).toLocaleString('en-US'), total = countAll().toLocaleString('en-US');
  return (
    <>
      <PageHead id="precedent" title="Find Precedent" tabs={<PrecedentTabs at="find" pro={plan?.pro ?? false} />}>Precedent means past decisions that guide how a court decides the next case. Add the case you are arguing and see which decisions help you, and which ones the other side could use.</PageHead>
      <div className="wrap">
        {!PRECEDENT_ON ? <p className="max-w-4xl rounded-2xl bg-(--t) p-6 text-lg"><strong>Searches are not switched on yet.</strong> The sample below shows what you will get.</p>
          : member ? <Finder total={total} max={DOC_CHARS[plan?.pro ? 'pro' : 'free']} pro={plan?.pro ?? false} note={plan ? leftNote(plan, 'precedent', 'searches') : ''} />
          : <SignUpWall title="Search with your own case" next="/precedent">A free account gives you {LIMITS.free.precedent} searches a month and keeps your results. Here is a sample first.</SignUpWall>}
        <p className="noprint mt-12 max-w-4xl rounded-xl bg-[#fbf0d5] px-5 py-4"><strong>What it searches.</strong> {total} real decisions: {n('us')} from the U.S. Supreme Court, {n('fed')} from other federal courts and {n('state')} from state courts in all 50 states and D.C. Name your state in your document and it looks there first. Most state and lower federal cases stop at 2020, and no search has everything, so check for newer ones too.</p>
        <section className="noprint mt-12 border-t border-line pt-10">
          {member && PRECEDENT_ON ? <details><summary className="min-h-11 cursor-pointer text-xl font-bold">See a sample first</summary><div className="mt-6"><Sample /></div></details> : <Sample />}
        </section>
      </div>
    </>
  );
}
function Sample() {
  return <><p className="mb-6 max-w-3xl rounded-xl bg-tint px-5 py-4"><strong>Sample.</strong> We drafted this with help from an AI tool, for a student suspended over a post made off campus. A lawyer has not reviewed it. The quotes are matched word for word to our copy of each case.</p><PrecedentView p={samplePrecedent()} sample /></>;
}
