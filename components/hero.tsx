'use client';
import { useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { Demo } from '@/lib/demo';
import { Icon } from './icons';

const Said = ({ who, color, d, say, quote, page }: { who: string; color: string; d: Demo; say: string; quote: string; page: string }) => (
  <><p className="self-start rounded-lg px-3 py-1 font-bold text-white" style={{ background: color }}>{who}</p>
    <p className="mt-4 text-lg leading-snug font-semibold">{say}</p>
    <blockquote className="mt-4 border-l-4 pl-4 font-body text-[1.05rem] leading-relaxed" style={{ borderColor: color }}><span className="swipe">“{/^[a-z]/.test(quote) && '… '}{quote}{!/[.?!]$/.test(quote) && ' …'}”</span></blockquote>
    <p className="mt-3 mb-4 text-[15px] text-soft"><Link className="link" href={`/cases/${d.id}`}>{d.name}</Link>, page {page}</p></>
);
/** A visitor reads the facts, votes, and sees what the real court said. The whole top of the page turns over for the dissent. */
export function Hero({ children, demos }: { children: React.ReactNode; demos: Demo[] }) {
  const [at, setAt] = useState(0), [vote, setVote] = useState<number | null>(null), [flipped, setFlipped] = useState(false);
  const top = useRef<HTMLDivElement>(null), d = demos[at];
  const go = (i: number) => { setAt(i); setVote(null); setFlipped(false); };
  const cast = (i: number) => { setVote(i); requestAnimationFrame(() => top.current?.focus({ preventScroll: true })); };
  return (
    <section className="hero text-white" data-flipped={flipped}>
      <div className="hero-photo">
        <Image src="/photos/facade.jpg" alt="" fill priority sizes="(min-width: 64rem) 60vw, 100vw" />
        <Image src="/photos/bench.jpg" alt="" fill sizes="(min-width: 64rem) 60vw, 100vw" />
      </div>
      <div className="wrap grid items-center gap-10 pt-10 pb-12 lg:min-h-[45rem] lg:grid-cols-[1fr_1.02fr] lg:gap-16 lg:py-12">
        <div>{children}</div>
        <div id="try" className="mx-auto w-full max-w-xl">
          <div className="mb-3 flex flex-wrap items-center gap-2" role="group" aria-label="Pick a case to try">{demos.map((x, i) => <button key={x.id} type="button" aria-pressed={i === at} onClick={() => go(i)} className="min-h-11 rounded-xl bg-[#0b1733]/75 px-4 font-bold text-white transition-colors hover:bg-[#0b1733] aria-pressed:bg-sun aria-pressed:text-ink">{x.short}</button>)}</div>
          <div ref={top} tabIndex={-1} aria-live="polite" className="outline-none!">
            {vote === null ? (
              <div key={d.id} className="rise flex min-h-[23rem] flex-col rounded-[20px] bg-white p-6 text-ink shadow-2xl sm:p-7">
                <p className="font-bold text-court">You be the judge</p>
                <p className="mt-3 text-xl leading-relaxed">{d.facts}</p>
                <div className="mt-auto pt-6"><p className="font-body text-2xl leading-tight font-semibold">{d.question}</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">{d.picks.map((p, i) => <button key={p} type="button" onClick={() => cast(i)} className="min-h-14 rounded-xl border-2 border-court px-4 text-lg font-bold text-court transition-colors hover:bg-court hover:text-white">{p}</button>)}</div></div>
              </div>
            ) : (
              <div className="flipcard" data-flipped={flipped}>
                <div className="face rise min-h-[23rem]" aria-hidden={flipped} inert={flipped}>
                  <p className="mb-4 text-lg font-bold"><span className="stamp mr-3" style={{ color: vote === d.won ? '#0b7a43' : '#8f1d2c' }}>{vote === d.won ? 'The court agreed' : 'You dissent'}</span>It ruled {d.vote}.</p>
                  <Said who="The court said" color="#1c3768" d={d} {...d.court} />
                  <p className="mt-auto rounded-xl bg-tint px-4 py-3"><strong>Your professor might ask:</strong> {d.ask}</p>
                </div>
                <div className="face back min-h-[23rem]" aria-hidden={!flipped} inert={!flipped}>
                  <Said who="The dissent said" color="#8f1d2c" d={d} {...d.other} />
                  <p className="mt-auto rounded-xl bg-[#f7e4e4] px-4 py-3">A dissent is not the rule. Knowing it is how you see the other side coming.</p>
                </div>
              </div>
            )}
          </div>
          {vote !== null && <p className="relative z-10 -mt-6 flex flex-wrap justify-center gap-3"><button type="button" onClick={() => setFlipped(!flipped)} className="btn-sun"><Icon name="flipper" />{flipped ? 'Back to the ruling' : 'See the other side'}</button><button type="button" onClick={() => go((at + 1) % demos.length)} className="btn border-2 border-white/40">Next case<Icon name="arrow" size={20} /></button></p>}
          <p className="mt-4 text-center"><span className="rounded-lg bg-[#0b1733]/80 px-3 py-1 text-[15px]">Samples we wrote ahead of time. The quotes are real.</span></p>
        </div>
      </div>
    </section>
  );
}
