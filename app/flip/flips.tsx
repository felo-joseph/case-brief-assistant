'use client';
import { useState } from 'react';
type Item = { label: string; verdict: string; why: string; quote: React.ReactNode };
export function Flips({ items }: { items: Item[] }) {
  const [on, setOn] = useState(-1);
  const [shown, setShown] = useState(false);
  return (
    <section className="mt-10 border-t-2 border-navy pt-6">
      <h2 className="text-2xl font-semibold">Now change one fact</h2>
      <div className="mt-4 grid gap-3">{items.map((x, i) => <button key={x.label} type="button" aria-pressed={on === i} onClick={() => { setOn(i); setShown(false); }} className={`min-h-12 rounded-lg border-2 px-4 py-2.5 text-left font-semibold ${on === i ? 'border-navy bg-navy text-white' : 'border-[#b9b19a] bg-card hover:bg-tint'}`}>{x.label}</button>)}</div>
      <div aria-live="polite">{on >= 0 && (shown ? <div className="mt-6 rounded-xl bg-tint p-6"><p className="text-oxblood"><span className="stamp">{items[on].verdict}</span></p><p className="mt-3 text-lg">{items[on].why}</p>{items[on].quote}</div>
        : <div className="mt-6 rounded-xl bg-tint p-6"><p className="text-lg">Same answer or different? Say it out loud, with a reason.</p><button type="button" className="btn mt-4" onClick={() => setShown(true)}>Show me</button></div>)}</div>
    </section>
  );
}
