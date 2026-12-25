'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { heldFor } from '@/components/held';
import { Icon } from '@/components/icons';
import { Practice } from '@/components/practice';
import type { Precedent } from '@/lib/precedent-shape';
import type { Dispute } from '@/lib/rounds';

/** Choose what to argue, then argue it. The round itself is the same one shown under a precedent search. */
export function Room({ who, ready, mine, note }: { who: string; ready: Dispute[]; mine: { id: number; p: Precedent }[]; note: string }) {
  const [on, setOn] = useState<{ key: string; p: Precedent; side?: string; doc?: string; fresh?: boolean } | null>(() => { const h = heldFor(who); return h && { key: 'fresh', p: h.p, doc: h.doc, fresh: true }; });
  const bench = useRef<HTMLDivElement>(null);
  const go = (key: string, p: Precedent, side?: string) => { setOn({ key, p, side }); };
  useEffect(() => { if (on && !on.fresh) bench.current?.scrollIntoView({ block: 'start' }); }, [on]);
  if (on) return (
    <div ref={bench} className="scroll-mt-28">
      <button type="button" className="btn-quiet px-5" onClick={() => setOn(null)}>Pick a different case</button>
      <div className="mt-6 max-w-4xl rounded-[20px] bg-(--t) p-6 [overflow-wrap:anywhere]">
        {on.fresh && <p className="mb-2 font-bold text-(--c)">From the search you just did</p>}
        <h2 className="text-2xl font-extrabold">{on.side ? `You are arguing for: ${on.side}` : on.p.question}</h2>
        <p className="mt-2 text-lg">{on.p.about}</p>
        {on.p.you && <p className="mt-3"><strong>Your position:</strong> {on.p.you}</p>}
        {on.p.issues.map((i) => <div key={i.question} className="mt-5 grid gap-4 sm:grid-cols-2">{([['Cases that help you', i.for], ['Cases the other side will use', i.against]] as const).map(([t, list]) => list.length > 0 && <div key={t}><h3 className="font-bold">{t}</h3><ul className="mt-1 grid gap-2">{list.map((x) => <li key={x.id + x.quote}><Link className="link font-semibold" prefetch={false} target="_blank" href={`/cases/${x.id}`}>{x.name}</Link> ({x.year}). {x.why}</li>)}</ul></div>)}</div>)}
      </div>
      <Practice key={on.key} p={on.p} doc={on.doc} />
    </div>
  );
  return (
    <div className="max-w-5xl">
      {note && <p className="mb-6 font-semibold">{note}</p>}
      <h2 className="text-3xl font-extrabold">Argue your own case</h2>
      {mine.length > 0 ? <><p className="mt-2 text-lg text-soft">From your precedent searches. The judge asks about the facts and the cases in each one.</p><ul className="mt-4 grid gap-3">{mine.map((m) => <li key={m.id}><button type="button" className="card flex w-full items-center gap-4 rounded-[20px] p-4 text-left text-lg font-semibold hover:bg-(--t)" onClick={() => go(`mine-${m.id}`, m.p)}><span className="flex-none text-(--c)"><Icon name="practice" size={26} /></span><span className="min-w-0 [overflow-wrap:anywhere]">{m.p.question}</span></button></li>)}</ul><p className="mt-4"><Link className="btn-quiet px-5" href="/precedent">Add another case</Link></p></>
        : <div className="mt-4 rounded-[20px] bg-(--t) p-6"><p className="max-w-[60ch] text-lg">Add your case and find precedent for it first. Then the judge can ask about your facts, the cases that help you and the ones that hurt.</p><p className="mt-4"><Link className="btn" href="/precedent">Add your case</Link></p></div>}
      <h2 className="mt-12 text-3xl font-extrabold">Or try a ready-made one</h2>
      <ul className="mt-5 grid gap-5 lg:grid-cols-3">
        {ready.map((d) => (
          <li key={d.id} className="card flex flex-col rounded-[20px] p-6">
            <h3 className="text-2xl font-extrabold">{d.title}</h3><p className="mt-2 mb-5">{d.story}</p>
            <p className="mt-auto font-bold">Argue for</p>
            <p className="mt-2 grid gap-2">{d.sides.map((s, i) => <button key={s} type="button" className="btn w-full bg-(--c)!" onClick={() => go(`${d.id}-${i}`, d.p[i], s)}>{s}</button>)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
