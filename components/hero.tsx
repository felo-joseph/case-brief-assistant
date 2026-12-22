'use client';
import { useState } from 'react';
import { Icon } from './icons';

/** The whole top of the page turns over: teal for the Court, coral for the other side. */
export function Hero({ children, court, other }: { children: React.ReactNode; court: React.ReactNode; other: React.ReactNode }) {
  const [flipped, setFlipped] = useState(false);
  return (
    <section className="hero text-white" data-flipped={flipped}>
      <div className="wrap grid items-center gap-10 py-10 md:py-16 lg:grid-cols-[1.08fr_1fr] lg:gap-14">
        <div>{children}</div>
        <div className="relative">
          <Courthouse />
          <div className="relative mx-auto -mt-14 max-w-lg sm:-mt-20">
            <div className="flipcard" data-flipped={flipped}>
              <div className="face" aria-hidden={flipped} inert={flipped}>{court}</div>
              <div className="face back" aria-hidden={!flipped} inert={!flipped}>{other}</div>
            </div>
            <button type="button" onClick={() => setFlipped(!flipped)} className="btn-sun relative z-10 mx-auto -mt-6 flex"><Icon name="flipper" />{flipped ? 'Back to the Court' : 'See the other side'}</button>
          </div>
        </div>
      </div>
    </section>
  );
}
function Courthouse() {
  return (
    <svg aria-hidden="true" viewBox="0 0 520 270" className="block w-full">
      <circle cx="404" cy="78" r="58" fill="#ffc933" />
      <path d="M260 26 452 108H68L260 26Z" fill="#fff" /><path d="M260 26 452 108H260V26Z" fill="var(--hero-shade)" />
      <path d="M260 52 372 98H148l112-46Z" fill="var(--hero)" />
      <path d="M84 108h352v20H84z" fill="var(--hero-pale)" />
      <path d="M100 128h320v112H100z" fill="var(--hero-deep)" />
      {[108, 170, 232, 294, 356].map((x) => <g key={x}><path d={`M${x} 128h56v10h-56zM${x} 230h56v10h-56zM${x + 7} 138h42v92H${x + 7}z`} fill="#fff" /><path d={`M${x + 32} 138h17v92h-17zM${x + 38} 128h18v10h-18zM${x + 38} 230h18v10h-18z`} fill="var(--hero-shade)" /></g>)}
      <path d="M84 240h352v12H84z" fill="#fff" /><path d="M66 252h388v18H66z" fill="var(--hero-pale)" />
    </svg>
  );
}
