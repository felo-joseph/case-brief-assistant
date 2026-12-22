import type { Metadata } from 'next';
import { PageHead, SampleNote } from '@/components/ui';
import { CheckedQuote } from '@/components/checked-quote';
import { BOTH_SIDES as S } from '@/lib/samples';
export const metadata: Metadata = { title: 'Both sides' };
export const dynamic = 'force-static';
export default function Page() {
  return (
    <>
      <PageHead id="both" title="Both sides">Ask a legal question and get the best case for each side, with the exact words that support it.</PageHead>
      <div className="wrap">
        <div className="max-w-3xl"><SampleNote>This shows how an answer will look. You cannot ask your own question yet. We drafted it with help from an AI tool, and a lawyer has not reviewed it. The quotes are matched word for word to our copy of each case.</SampleNote></div>
        <h2 className="mt-10 max-w-[26ch] text-3xl font-semibold">{S.question}</h2>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {S.sides.map((s, i) => (
            <section key={s.title} className={`rounded-xl p-6 ${i ? 'bg-[#f7e4e4]' : 'bg-[#e6ecf7]'}`}>
              <h3 className="text-2xl font-semibold">{s.title}</h3>
              <p className="mt-2 text-lg">{s.lead}</p>
              <ol className="mt-5 grid gap-6">{s.points.map((p) => <li key={p.say} className="border-t border-ink/20 pt-4"><p className="font-semibold">{p.say}</p><CheckedQuote q={p.quote} /></li>)}</ol>
            </section>
          ))}
        </div>
        <section className="mt-8 max-w-3xl"><h3 className="text-2xl font-semibold">What it is likely to turn on</h3><p className="mt-2 text-lg">{S.turns}</p></section>
      </div>
    </>
  );
}
