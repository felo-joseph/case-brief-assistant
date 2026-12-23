import type { Metadata } from 'next';
import Link from 'next/link';
import { PrecedentView } from '@/components/precedent-view';
import { PageHead } from '@/components/ui';
import { viewer } from '@/lib/auth';
import { countCases } from '@/lib/db';
import { PRECEDENT_ON } from '@/lib/precedent';
import { PER_DAY } from '@/lib/precedent-limits';
import { samplePrecedent } from '@/lib/samples';
import { Finder } from './finder';
export const metadata: Metadata = { title: 'Find precedent' };
export default async function Page() {
  const member = Boolean((await viewer()).user);
  const n = countCases();
  return (
    <>
      <PageHead id="precedent" title="Find precedent">Precedent means past decisions that guide how a court decides the next case. Add the case you are arguing and see which Supreme Court decisions help you, and which ones the other side could use.</PageHead>
      <div className="wrap">
        <div className="mb-10 max-w-4xl rounded-xl bg-[#fbf0d5] px-5 py-4"><strong>What it searches.</strong> The {n} U.S. Supreme Court cases in our library. It works best for constitutional questions, such as speech, searches, equal protection and due process. It does not search state courts or lower federal courts, so treat it as a strong start and not the whole search.</div>
        {!PRECEDENT_ON ? <p className="max-w-4xl rounded-2xl bg-(--t) p-6 text-lg"><strong>Searches are not switched on yet.</strong> The sample below shows what you will get.</p>
          : member ? <Finder />
          : <div className="max-w-4xl rounded-2xl bg-(--t) p-6 sm:p-8"><h2 className="text-3xl">Search with your own case</h2><p className="mt-3 text-lg">A free account gives you {PER_DAY} searches a day and keeps your results. Here is a sample first.</p><p className="mt-5 flex flex-wrap gap-3"><Link className="btn" prefetch={false} href="/signup?next=/precedent">Sign up free</Link><Link className="btn-quiet" prefetch={false} href="/login?next=/precedent">Log in</Link></p></div>}
        <section className="mt-16 border-t border-line pt-10">
          {member && PRECEDENT_ON ? <details><summary className="min-h-11 cursor-pointer text-xl font-bold">See a sample first</summary><div className="mt-6"><Sample /></div></details> : <Sample />}
        </section>
      </div>
    </>
  );
}
function Sample() {
  return <><p className="mb-6 max-w-3xl rounded-xl bg-tint px-5 py-4"><strong>Sample.</strong> We drafted this with help from an AI tool, for a student suspended over a post made off campus. A lawyer has not reviewed it. The quotes are matched word for word to our copy of each case.</p><PrecedentView p={samplePrecedent()} sample /></>;
}
