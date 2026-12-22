'use client';
import { useState } from 'react';
import Image from 'next/image';
import { Icon } from './icons';

/** Navy and the Court's front for the majority; burgundy and the bench for the dissent. */
export function Hero({ children, court, other }: { children: React.ReactNode; court: React.ReactNode; other: React.ReactNode }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <section className="hero text-white" data-flipped={flipped}>
      <div className="hero-photo">
        <Image src="/photos/facade.jpg" alt="" fill priority sizes="(min-width: 64rem) 60vw, 100vw" />
        <Image src="/photos/bench.jpg" alt="" fill sizes="(min-width: 64rem) 60vw, 100vw" />
      </div>
      <div className="wrap grid items-center gap-12 py-14 lg:min-h-[46rem] lg:grid-cols-[1.08fr_1fr] lg:gap-20 lg:py-12">
        <div>{children}</div>
        <div className="mx-auto w-full max-w-lg lg:self-end">
          <div className="flipcard" data-flipped={flipped}>
            <div className="face" aria-hidden={flipped} inert={flipped}>{court}</div>
            <div className="face back" aria-hidden={!flipped} inert={!flipped}>{other}</div>
          </div>
          <button type="button" onClick={() => setFlipped(!flipped)} className="btn-sun relative z-10 mx-auto -mt-6 flex"><Icon name="flipper" />{flipped ? 'Back to the Court' : 'See the other side'}</button>
        </div>
      </div>
    </section>
  );
}
