import type { Metadata } from 'next';
import { PrecedentView } from '@/components/precedent-view';
import { SignUpWall } from '@/components/sign-up-wall';
import { PageHead } from '@/components/ui';
import { viewer } from '@/lib/auth';
import { countCases, countCourts } from '@/lib/db';
import { DOC_CHARS, LIMITS } from '@/lib/plans';
import { PRECEDENT_ON } from '@/lib/precedent';
import { samplePrecedent } from '@/lib/samples';
import { left, usage } from '@/lib/usage';
import { Finder } from './finder';
export const metadata: Metadata = { title: 'Find Precedent' };
export default async function Page() {
  const member = Boolean((await viewer()).user);
  const plan = member ? await usage() : null;
  const n = countCourts();
  return (
    <>
      <PageHead id="precedent" title="Find Precedent">Precedent means past decisions that guide how a court decides the next case. Add the case you are arguing and see which decisions help you, and which ones the other side could use.</PageHead>
      <div className="wrap">
        {!PRECEDENT_ON ? <p className="max-w-4xl rounded-2xl bg-(--t) p-6 text-lg"><strong>Searches are not switched on yet.</strong> The sample below shows what you will get.</p>
          : member ? <Finder max={DOC_CHARS[plan?.pro ? 'pro' : 'free']} pro={plan?.pro ?? false} note={plan ? `${left(plan, 'precedent')} of ${LIMITS[plan.pro ? 'pro' : 'free'].precedent} searches left this month.` : ''} />
          : <SignUpWall title="Search with your own case" next="/precedent">A free account gives you {LIMITS.free.precedent} searches a month and keeps your results. Here is a sample first.</SignUpWall>}
        <p className="noprint mt-12 max-w-4xl rounded-xl bg-[#fbf0d5] px-5 py-4"><strong>What it searches.</strong> {countCases().toLocaleString('en-US')} cases: {n.us.toLocaleString('en-US')} from the U.S. Supreme Court, plus {n.fed} well-known ones from other federal courts and {n.state} from state courts. It works best for constitutional questions, such as speech, searches, equal protection and due process. Treat it as a strong start and not the whole search.</p>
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
