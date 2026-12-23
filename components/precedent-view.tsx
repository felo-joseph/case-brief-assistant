import Link from 'next/link';
import { OpinionTag, VERB } from './ui';
import { nice } from '@/lib/marks-view';
import type { Later } from '@/lib/db';
import type { Point, Precedent } from '@/lib/precedent-shape';

const CARE: Partial<Record<Point['type'], string>> = {
  dissent: 'This is from a dissent. It can persuade, but it is not the law.',
  concurrence: 'This is from a concurrence, which is one writer\u2019s view and not the Court\u2019s ruling.',
  plurality: 'Fewer than five Justices signed this opinion, so its weight can be debated.',
  mixed: 'This writer agreed with only part of the ruling. It is not the Court\u2019s opinion.',
};
const Warn = ({ later }: { later: Later[] }) => <>{VERB[later[0].kind]}{later[0].source === 'table' ? ' in whole or part' : ''} by {later[0].by}.</>;
function Points({ list, answer }: { list: Point[]; answer: boolean }) {
  return (
    <ol className="mt-5 grid gap-6">{list.map((p, i) => (
      <li key={i} className="border-t border-ink/20 pt-4 [overflow-wrap:anywhere]">
        <h4 className="font-body text-xl leading-snug font-semibold"><Link className="link" prefetch={false} href={`/cases/${p.id}#p${p.page}`}>{p.name}</Link></h4>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]"><OpinionTag type={p.type} /><span>{p.cite}, page {p.page} ({p.year}), {nice(p.author)}</span></p>
        {p.cited && <p className="mt-1 text-[15px] font-semibold">Your document already cites this case.</p>}
        <p className="mt-3">{p.why}</p>
        <blockquote className="reading mt-3 border-l-4 border-ink/25 pl-4 text-[1.05rem]">“{p.quote}”</blockquote>
        {CARE[p.type] && <p className="mt-3 rounded-lg bg-white px-3 py-2 text-[15px]"><strong>Careful.</strong> {CARE[p.type]}</p>}
        {p.later.length > 0 && <p className="mt-3 rounded-lg border-2 border-other bg-white px-3 py-2 text-[15px]"><strong className="text-other">Check this one.</strong> <Warn later={p.later} /> {p.later[0].note}</p>}
        {p.tip && <p className="mt-3"><strong>{answer ? 'How you could answer:' : 'How you could use it:'}</strong> {p.tip}</p>}
      </li>))}</ol>
  );
}
/** Everything here is plain text. Quotes were matched to our copy of the case before this is shown. */
export function PrecedentView({ p, sample = false, stacked = false }: { p: Precedent; sample?: boolean; stacked?: boolean }) {
  const sides = [
    { title: 'Helps you', lead: p.you, list: p.for, tint: 'bg-[#e6ecf7]', none: 'We did not find a case in our library that clearly helps you.' },
    { title: 'Could be used against you', lead: p.them, list: p.against, tint: 'bg-[#f7e4e4]', none: 'We did not find a case in our library that clearly hurts you.' },
  ];
  return (
    <div>
      <h3 className="max-w-[34ch] text-2xl font-semibold sm:text-3xl [overflow-wrap:anywhere]">{p.question}</h3>
      {p.about && <p className="mt-3 max-w-[68ch] text-lg [overflow-wrap:anywhere]">{p.about}</p>}
      {p.warn.length > 0 && <div role="note" className="mt-5 max-w-3xl rounded-xl border-2 border-other bg-[#fbe9e9] p-4"><p className="font-bold">Your document cites {p.warn.length === 1 ? 'a case' : 'cases'} later changed by another decision or law.</p><ul className="mt-2 grid gap-1">{p.warn.map((w) => <li key={w.id}><Link className="link" prefetch={false} href={`/cases/${w.id}`}>{w.name}, {w.cite}</Link>: <Warn later={w.later} /></li>)}</ul></div>}
      <div className={`mt-6 grid gap-6 ${stacked ? '' : 'lg:grid-cols-2'}`}>
        {sides.map((s) => <section key={s.title} className={`min-w-0 rounded-xl p-5 sm:p-6 ${s.tint}`}><h3 className="text-2xl font-semibold">{s.title}</h3>{s.lead && <p className="mt-2 text-lg">{s.lead}</p>}{s.list.length ? <Points list={s.list} answer={s.list === p.against} /> : <p className="mt-4 border-t border-ink/20 pt-4">{s.none} That does not mean there is none, so keep looking.</p>}</section>)}
      </div>
      {p.turns && <section className="mt-6 max-w-3xl"><h3 className="text-xl font-semibold">What it may turn on</h3><p className="mt-2 text-lg [overflow-wrap:anywhere]">{p.turns}</p></section>}
      {!sample && <p className="mt-6 max-w-[68ch] text-[15px] text-soft">AI chose these cases and wrote the explanations, and nobody has reviewed them. Every quote was matched word for word to our copy of the case. Open each case and read around the quote before you rely on it. This covers only the Supreme Court cases in our library, so look for state and lower court cases too. This is for learning, not legal advice.</p>}
    </div>
  );
}
