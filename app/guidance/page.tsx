import type { Metadata } from 'next';
import Link from 'next/link';
import { GuideView } from '@/components/guide-view';
import { SignUpWall } from '@/components/sign-up-wall';
import { PageHead } from '@/components/ui';
import { viewer } from '@/lib/auth';
import { GUIDANCE_ON } from '@/lib/guidance';
import { SAMPLE_GUIDE } from '@/lib/guidance-sample';
import { STARTERS } from '@/lib/guidance-limits';
import { LIMITS } from '@/lib/plans';
import { left, usage } from '@/lib/usage';
import { Desk } from './desk';
export const metadata: Metadata = { title: 'Legal Guidance' };
export default async function Page({ searchParams }: { searchParams: Promise<{ start?: string | string[] }> }) {
  const { start } = await searchParams, first = STARTERS.find((s) => s.id === start)?.text;
  const member = Boolean((await viewer()).user), plan = member ? await usage() : null;
  const on = GUIDANCE_ON && plan?.pro === true;
  return (
    <>
      <PageHead id="guidance" title="Legal Guidance">Being sued, or got a letter you do not understand? See how situations like it usually work, which deadlines apply, and where to get help.</PageHead>
      <div className="wrap">
        {!GUIDANCE_ON ? <p className="max-w-4xl rounded-2xl bg-(--t) p-6 text-lg"><strong>Legal Guidance is not switched on yet.</strong> The sample below shows what you will get.</p>
          : on ? <Desk first={first} note={`${left(plan, 'guidance')} of ${LIMITS.pro.guidance} left this month.`} />
          : member ? <aside aria-label="Pro" className="max-w-4xl rounded-3xl bg-sun p-6 sm:p-8"><h2 className="text-3xl font-extrabold">Legal Guidance is part of Pro</h2><p className="mt-2 max-w-[52ch] text-lg">Pro includes {LIMITS.pro.guidance} a month, plus more searches, briefs and practice rounds. Here is a sample first.</p><p className="mt-5"><Link prefetch={false} className="btn bg-ink!" href="/pricing">See what Pro includes</Link></p></aside>
          : <SignUpWall title="Look up your own situation" next="/guidance">Legal Guidance comes with Pro. Start with a free account, and see a sample below.</SignUpWall>}
        <section className="noprint mt-12 max-w-4xl border-t border-line pt-10">{on ? <details><summary className="min-h-11 cursor-pointer text-xl font-bold">See a sample first</summary><div className="mt-6"><Sample /></div></details> : <Sample />}</section>
      </div>
    </>
  );
}
const Sample = () => <><p className="mb-6 max-w-3xl rounded-xl bg-tint px-5 py-4"><strong>Sample.</strong> This is the general information we prepared about being sued in federal court.</p><GuideView g={SAMPLE_GUIDE} id="s" sample /></>;
