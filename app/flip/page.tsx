import type { Metadata } from 'next';
import { PageHead, SampleNote } from '@/components/ui';
import { CheckedQuote } from '@/components/checked-quote';
import { FLIP as F } from '@/lib/samples';
import { Flips } from './flips';
export const metadata: Metadata = { title: 'Flip the facts' };
export const dynamic = 'force-static';
export default function Page() {
  return (
    <>
      <PageHead id="flip" title="Flip the facts">Professors love to change one fact and ask again. Practice that before class.</PageHead>
      <div className="wrap">
        <SampleNote>This one uses Riley v. California. You cannot pick your own case yet. We drafted it with help from an AI tool, and a lawyer has not reviewed it. The quotes are matched word for word to our copy of the case.</SampleNote>
        <div className="mt-10 grid items-start gap-10 lg:grid-cols-2"><section className="rounded-3xl bg-tint p-6 sm:p-8"><h2 className="text-2xl font-semibold">What happened</h2><p className="mt-2 text-lg">{F.facts}</p><p className="mt-4 text-lg font-semibold">{F.base.answer}</p><CheckedQuote q={F.base.quote} /></section>
        <Flips compact items={F.flips.map((f) => ({ label: f.label, verdict: f.verdict, why: f.why, quote: <CheckedQuote q={f.quote} /> }))} /></div>
      </div>
    </>
  );
}
