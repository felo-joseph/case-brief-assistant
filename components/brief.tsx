'use client';
import { useState } from 'react';
import { OpinionTag } from './opinion-tag';
import { Problem, post, type Trouble } from './problem';
import type { Brief, Quoted } from '@/lib/brief-shape';
import { nice } from '@/lib/marks-view';
import type { Mark } from '@/lib/annotations';
import { Annotate } from './annotate';

function Point({ x, base }: { x: Quoted; base: string }) {
  return <li><p>{x.say}</p><blockquote className="reading mt-2 border-l-4 border-ink/25 pl-4 text-[1.05rem]">“{x.quote}”</blockquote><p data-nomark className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]"><OpinionTag type={x.type} /><span>{nice(x.author) || 'Unsigned'}</span><a className="link" href={`${base}#p${x.page}`}>Read it at page {x.page}</a></p></li>;
}
export function BriefView({ b, base = '' }: { b: Brief; base?: string }) {
  return (
    <div className="grid max-w-[68ch] gap-7 text-lg [&_h3]:text-xl [&_h3]:font-semibold [&_h3+*]:mt-2 [overflow-wrap:anywhere]">
      {([['What happened', b.facts], ['The question', b.issue], ['What the court decided', b.holding]] as const).map(([h, t]) => <section key={h}><h3>{h}</h3><p>{t}</p></section>)}
      <section><h3>Why</h3><ol className="grid gap-5">{b.reasoning.map((x, i) => <Point key={i} x={x} base={base} />)}</ol></section>
      {b.others.length > 0 && <section><h3>What the other opinions said</h3><p className="text-base text-soft">These are not the law of the case.</p><ol className="mt-3 grid gap-5">{b.others.map((x, i) => <Point key={i} x={x} base={base} />)}</ol></section>}
      {b.matters && <section><h3>Why you were probably assigned it</h3><p>{b.matters}</p></section>}
      {b.questions.length > 0 && <section><h3>What your professor might ask</h3><p className="text-base text-soft">Answer out loud first, then open it.</p><div className="mt-2 border-t border-line">{b.questions.map((x) => <details key={x.q} className="border-b border-line"><summary className="min-h-12 cursor-pointer py-3 font-semibold">{x.q}</summary><p className="pb-4">{x.a}</p></details>)}</div></section>}
      <p data-nomark className="text-[15px] text-soft">AI wrote this from the opinions on this page, and nobody has reviewed it. The quotes were matched word for word to our copy. {b.part && 'This case is very long, so AI read only part of it. '}Use it to check your own brief, not to replace it, and follow your professor&apos;s rules on AI.</p>
    </div>
  );
}
export function BriefBox({ id, start, marks, live, note }: { id: string; start: Brief | null; marks: Mark[] | null; live: boolean; note: string }) {
  const [b, setB] = useState(start);
  const [kept, setKept] = useState(start !== null);
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<Trouble | null>(null);
  async function get() {
    setBusy(true); setBad(null);
    const r = await post<{ brief: Brief; saved: boolean }>('/api/brief', { id }, 'The brief did not finish. Try again in a moment.');
    if ('ok' in r) { setB(r.ok.brief); setKept(r.ok.saved); } else setBad(r.bad);
    setBusy(false);
  }
  if (!live && !b) return null;
  return (
    <section id="brief" aria-label="Case brief" className={`mt-8 rounded-3xl bg-[#fdf6e3] p-5 sm:p-8 ${b && kept && marks ? '' : 'max-w-4xl'}`}>
      <h2 className="text-3xl">Case brief</h2>
      {b ? <div className="mt-5">{kept && marks ? <Annotate caseId={id} start={marks}><BriefView b={b} /></Annotate> : <><p role="note" className="mb-5 max-w-[68ch] rounded-lg bg-white px-4 py-3">{kept ? 'We could not load your highlights. Reload the page in a moment.' : <>This brief is not saved, because your history is paused. To highlight it, turn history back on in <a className="link" href="/history">My History</a> and get the brief again.</>}</p><BriefView b={b} /></>}</div> : <><p className="mt-2 max-w-[60ch] text-lg">The facts, the question, the decision and the reasons, with the exact words behind each one. Read the case first, then use this to check yourself.</p><p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2"><button type="button" className="btn" disabled={busy} onClick={get}>{busy ? 'Writing…' : 'Get the brief'}</button><span className="text-soft">{busy ? 'This can take up to a minute.' : note}</span></p></>}
      <div aria-live="polite">{bad && <div className="mt-5"><Problem p={bad} /></div>}</div>
    </section>
  );
}
