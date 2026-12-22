'use client';
import { useState } from 'react';
type Item = { label: string; verdict: string; why: string; quote: React.ReactNode };
export function Flips({ items, compact = false }: { items: Item[]; compact?: boolean }) {
  const [on, setOn] = useState(-1);
  const [shown, setShown] = useState(false);
  return (
    <section className={compact ? 'mt-6 lg:mt-0' : 'mt-10 border-t-2 border-ink pt-6'} style={{ '--c': '#5f3a86', '--t': '#ece4f5' } as React.CSSProperties}>
      {compact ? <p className="text-xl font-bold">Now change one fact</p> : <h2 className="text-2xl font-bold">Now change one fact</h2>}
      <div className="mt-4 grid gap-3">{items.map((x, i) => <button key={x.label} type="button" aria-pressed={on === i} onClick={() => { setOn(i); setShown(false); }} className={`min-h-12 rounded-lg border-2 px-4 py-2.5 text-left font-semibold ${on === i ? 'border-(--c) bg-(--c) text-white' : 'border-line bg-card hover:bg-(--t)'}`}>{x.label}</button>)}</div>
      <div aria-live="polite">{on >= 0 && (shown ? <div className="mt-6 rounded-xl bg-(--t) p-6"><p className="text-other"><span className="stamp">{items[on].verdict}</span></p><p className="mt-3 text-lg">{items[on].why}</p>{items[on].quote}</div>
        : <div className="mt-6 rounded-xl bg-(--t) p-6"><p className="text-lg">Same answer or different? Say it out loud, with a reason.</p><button type="button" className="btn mt-4" onClick={() => setShown(true)}>Show me</button></div>)}</div>
    </section>
  );
}
