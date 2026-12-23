'use client';
import { useState } from 'react';
import Link from 'next/link';

export type Cite = { name: string; cite: string; about: string; href?: string };
/** Three citations, one of them invented by an AI tool. */
export function SpotFake({ list, children }: { list: Cite[]; children: React.ReactNode }) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <div>
      <ul className="grid gap-4 md:grid-cols-3">{list.map((c, i) => { const fake = !c.href; return (
        <li key={c.name} className="flex flex-col rounded-2xl bg-white p-5">
          <p className="font-body text-xl leading-snug font-semibold">{c.name}</p><p className="mt-1 text-soft">{c.cite}</p>
          <div className="mt-auto pt-5">{pick === null ? <button type="button" onClick={() => setPick(i)} className="min-h-12 w-full rounded-xl border-2 border-ink px-4 font-bold hover:bg-ink hover:text-white">This one is fake</button>
            : <div aria-live="polite"><span className="stamp" style={{ color: fake ? '#8f1d2c' : '#0b7a43' }}>{fake ? 'Made up by AI' : 'Real case'}</span><p className="mt-3">{c.about}{c.href && <> <Link className="link" href={c.href}>Read it</Link></>}</p></div>}</div>
        </li>); })}</ul>
      <div className="mt-6 min-h-14 max-w-[70ch] text-lg" aria-live="polite">{pick === null ? <p>Take a guess. All three look real.</p> : <p className="rise"><strong>{list[pick].href ? 'That one is real. The fake one fooled lawyers too.' : 'You got it.'}</strong> {children}</p>}</div>
    </div>
  );
}
