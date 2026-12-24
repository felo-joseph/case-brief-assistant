import Link from 'next/link';
import { OpinionTag, VERB } from './ui';
import { isTop, isWide, reach, shortCourt } from '@/lib/courts';
import { nice } from '@/lib/marks-view';
import type { Later } from '@/lib/db';
import type { Point, Precedent } from '@/lib/precedent-shape';

const CARE: Partial<Record<Point['type'], string>> = {
  dissent: 'This is from a dissent. It can persuade, but it is not the law.',
  concurrence: 'This is from a concurrence, which is one writer\u2019s view and not the Court\u2019s ruling.',
  plurality: 'No opinion had a majority in this case, so its weight can be debated.',
  mixed: 'This writer agreed with only part of the ruling. It is not the Court\u2019s opinion.',
};
// Results saved before other courts were added have no court on them. Those were all U.S. Supreme Court cases.
const where = (p: Point) => ({ court: p.court ?? 'U.S. Supreme Court', place: p.place ?? 'U.S.' });
const Warn = ({ later }: { later: Later[] }) => <>{VERB[later[0].kind]}{later[0].source === 'table' ? ' in whole or part' : ''} by {later[0].by}.</>;
function Points({ list, answer }: { list: Point[]; answer: boolean }) {
  return (
    <ol className="mt-5 grid gap-6">{list.map((p, i) => (
      <li key={i} className="border-t border-ink/20 pt-4 [overflow-wrap:anywhere]">
        <h5 className="font-body text-xl leading-snug font-semibold"><Link className="link" prefetch={false} href={`/cases/${p.id}#p${p.page}`}>{p.name}</Link></h5>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]"><OpinionTag type={p.type} /><span>{p.cite}, page {p.page} ({p.year}), {nice(p.author)}</span></p>
        {!isTop(where(p)) && <p className="mt-1 text-[15px] font-semibold">{shortCourt(where(p))}</p>}
        {p.cited && <p className="mt-1 text-[15px] font-semibold">Your document already cites this case.</p>}
        <p className="mt-3">{p.why}</p>
        <blockquote className="reading mt-3 border-l-4 border-ink/25 pl-4 text-[1.05rem]">“{p.quote}”</blockquote>
        {CARE[p.type] && <p className="mt-3 rounded-lg bg-white px-3 py-2 text-[15px]"><strong>Careful.</strong> {CARE[p.type]}</p>}
        {!isTop(where(p)) && <p className="mt-3 rounded-lg bg-white px-3 py-2 text-[15px]"><strong>Know its reach.</strong> {reach(where(p))}</p>}
        {isWide(p.id) && <p className="mt-3 rounded-lg bg-white px-3 py-2 text-[15px]"><strong>Check that it still stands.</strong> We have not looked for later cases that changed this one. Run it through Westlaw, Lexis or your library before you cite it.</p>}
        {p.later.length > 0 && <p className="mt-3 rounded-lg border-2 border-other bg-white px-3 py-2 text-[15px]"><strong className="text-other">Check this one.</strong> <Warn later={p.later} /> {p.later[0].note}</p>}
        {p.tip && <p className="mt-3"><strong>{answer ? 'How you could answer:' : 'How you could use it:'}</strong> {p.tip}</p>}
      </li>))}</ol>
  );
}
/** Everything here is plain text. Quotes were matched to our copy of the case before this is shown. */
export function PrecedentView({ p, sample = false, stacked = false }: { p: Precedent; sample?: boolean; stacked?: boolean }) {
  const many = p.issues.length > 1;
  return (
    <div>
      <h3 className="max-w-[34ch] text-2xl font-semibold sm:text-3xl [overflow-wrap:anywhere]">{p.question}</h3>
      {p.about && <p className="mt-3 max-w-[68ch] text-lg [overflow-wrap:anywhere]">{p.about}</p>}
      <dl className="mt-4 grid max-w-[68ch] gap-1 text-lg [overflow-wrap:anywhere]">{([['Your side', p.you], ['The other side', p.them]] as const).map(([k, v]) => v && <div key={k}><dt className="inline font-bold">{k}: </dt><dd className="inline">{v}</dd></div>)}</dl>
      {p.state && <p role="note" className="mt-5 max-w-3xl rounded-xl bg-[#fbf0d5] px-5 py-4"><strong>This looks like a state law case.</strong> Disputes like this are mostly decided by your state&apos;s own courts. Cases from your own state count most, and one from another state can only persuade. A law librarian can help you find newer ones.</p>}
      {p.warn.length > 0 && <div role="note" className="mt-5 max-w-3xl rounded-xl border-2 border-other bg-[#fbe9e9] p-4"><p className="font-bold">Your document cites {p.warn.length === 1 ? 'a case' : 'cases'} later changed by another decision or law.</p><ul className="mt-2 grid gap-1">{p.warn.map((w) => <li key={w.id}><Link className="link" prefetch={false} href={`/cases/${w.id}`}>{w.name}, {w.cite}</Link>: <Warn later={w.later} /></li>)}</ul></div>}
      {p.issues.map((s, n) => (
        <section key={n} className={many ? 'mt-10' : ''}>
          {many && <h3 className="max-w-[48ch] text-2xl font-semibold [overflow-wrap:anywhere]"><span className="text-(--c,var(--color-brand))">Issue {n + 1}.</span> {s.question}</h3>}
          <div className={`mt-6 grid gap-6 ${stacked ? '' : 'lg:grid-cols-2'}`}>
            {([['Helps you', s.for, 'bg-[#e8eafc]', 'helps'], ['Could be used against you', s.against, 'bg-[#f7e4e4]', 'hurts']] as const).map(([title, list, tint, verb]) => <section key={title} className={`min-w-0 rounded-xl p-5 sm:p-6 ${tint}`}><h4 className="font-display text-2xl font-semibold">{title}</h4>{list.length ? <Points list={list} answer={verb === 'hurts'} /> : <p className="mt-4 border-t border-ink/20 pt-4">We did not find a case in our library that clearly {verb} you here. That does not mean there is none, so keep looking.</p>}</section>)}
          </div>
          {s.turns && <div className="mt-6 max-w-3xl"><h4 className="text-xl font-semibold">What it may turn on</h4><p className="mt-2 text-lg [overflow-wrap:anywhere]">{s.turns}</p></div>}
        </section>
      ))}
      {p.missed && p.missed.length > 0 && <div role="note" className="mt-10 max-w-3xl rounded-xl bg-[#fbf0d5] px-5 py-4"><h3 className="font-body text-lg font-bold">Not covered above</h3><ul className="mt-2 grid gap-2">{p.missed.map((m) => <li key={m.question} className="[overflow-wrap:anywhere]"><strong>{m.question}</strong> {m.why === 'busy' ? 'This part of the search did not finish. Search again with only this question to try it.' : 'We did not find a case in our library that fits. That does not mean there is none, so keep looking.'}</li>)}</ul></div>}
      {!sample && <p className="mt-8 max-w-[68ch] text-[15px] text-soft">AI chose these cases and wrote the explanations, and nobody has reviewed them. Every quote was matched word for word to our copy of the case. Open each case and read around the quote before you rely on it. Our state and lower federal cases mostly stop at 2020, so look for newer ones from your own state and circuit too. This is for learning, not legal advice.</p>}
    </div>
  );
}
