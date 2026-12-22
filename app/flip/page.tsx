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
      <PageHead title="Flip the facts">Professors love to change one fact and ask again. Practice that before class.</PageHead>
      <div className="wrap max-w-3xl!">
        <SampleNote>We wrote this one by hand, using Riley v. California. You cannot pick your own case yet. The quotes are real and were checked against the case.</SampleNote>
        <section className="mt-8"><h2 className="text-2xl font-semibold">What happened</h2><p className="mt-2 text-lg">{F.facts}</p><p className="mt-4 text-lg font-semibold">{F.base.answer}</p><CheckedQuote q={F.base.quote} /></section>
        <Flips items={F.flips.map((f) => ({ label: f.label, verdict: f.verdict, why: f.why, quote: <CheckedQuote q={f.quote} /> }))} />
      </div>
    </>
  );
}
