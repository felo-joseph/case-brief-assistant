'use client';
import { useEffect, useState } from 'react';
import { Icon } from './icons';
import { OpinionTag } from './opinion-tag';
import { Problem, post, type Trouble } from './problem';
import type { Brief, Quoted } from '@/lib/brief-shape';
import { nice } from '@/lib/marks-view';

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
      <p data-nomark className="text-[15px] text-soft">This comes from the opinions on this page, and nobody has reviewed it. The quotes were matched word for word to our copy. {b.part && 'This case is very long, so the brief covers only part of it. '}Use it to check your own brief, not to replace it, and follow your professor&apos;s rules on outside help.</p>
    </div>
  );
}
export function BriefBox({ id, start, live, note }: { id: string; start: Brief | null; live: boolean; note: string }) {
  const [b, setB] = useState(start);
  const [kept, setKept] = useState(start !== null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  // My History links straight to a saved brief.
  useEffect(() => { if (start && location.hash === '#brief') setOpen(true); }, [start]);
  const [bad, setBad] = useState<Trouble | null>(null);
  async function get() {
    setBusy(true); setBad(null);
    const r = await post<{ brief: Brief; saved: boolean }>('/api/brief', { id }, 'The brief did not finish. Try again in a moment.');
    if ('ok' in r) { setB(r.ok.brief); setKept(r.ok.saved); setOpen(true); } else setBad(r.bad);
    setBusy(false);
  }
  if (!live && !b) return null;
  return (
    <section id="brief" aria-label="Case brief" className="card">
      <details open={open} onToggle={(e) => { if (e.target === e.currentTarget) setOpen(e.currentTarget.open); }}>
        <summary aria-busy={busy} onClick={(e) => { if (!b) { e.preventDefault(); if (!busy) void get(); } else if (e.detail > 1) e.preventDefault(); /* the second half of a double click must not close it again */ }} className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
          <span className="tile"><Icon name="cases" /></span>
          <span className="min-w-0 flex-1 basis-48"><span className="block text-lg leading-tight font-bold">Case brief <span className="font-normal text-soft">(optional)</span></span><span aria-live="polite" className="block text-[15px] text-soft">{busy ? 'Writing it now. This can take up to a minute.' : b ? 'A short summary. You can highlight it too.' : `A short summary, made when you ask. ${note}`}</span></span>
          <span className="btn-quiet px-5">{busy ? 'Writing…' : open ? 'Hide brief' : 'View brief'}</span>
        </summary>
        {b && <div className="border-t border-line p-4 sm:p-6">{!kept && <p role="note" className="mb-5 rounded-2xl bg-[#fbf0d5] px-4 py-3">This brief is not saved, because your history is paused, so you cannot highlight it. To keep it, turn history back on in <a className="link" href="/history">My History</a> and open the brief again.</p>}<div data-area="brief"><BriefView b={b} /></div></div>}
      </details>
      <div aria-live="polite">{bad && <div className="p-4 pt-0"><Problem p={bad} /></div>}</div>
    </section>
  );
}
