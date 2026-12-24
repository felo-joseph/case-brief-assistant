'use client';
import { useRef, useState } from 'react';
import { Icon } from './icons';

export type Show = { id: string; icon: Parameters<typeof Icon>[0]['name']; name: string; line: string; color: string; tint: string; pro?: boolean; panel: React.ReactNode };
/** One example at a time. It never moves by itself: people miss things that do. */
export function Showcase({ items }: { items: Show[] }) {
  const [at, setAt] = useState(0), tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const move = (e: React.KeyboardEvent) => {
    const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    e.preventDefault(); const to = (at + by + items.length) % items.length; setAt(to); tabs.current[to]?.focus();
  };
  return (
    <div className="mt-6 grid items-stretch gap-5 lg:grid-cols-[21rem_minmax(0,1fr)] xl:grid-cols-[24rem_minmax(0,1fr)]">
      <div role="tablist" aria-label="What you can do" onKeyDown={move} className="grid grid-cols-2 content-start gap-2.5 sm:grid-cols-3 lg:grid-cols-1 lg:content-stretch lg:gap-2">
        {items.map((t, i) => <button key={t.id} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`tab-${t.id}`} aria-controls={`panel-${t.id}`} aria-selected={i === at} tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)} style={{ '--c': t.color, '--t': t.tint } as React.CSSProperties} className="group card flex min-h-20 items-center gap-3 rounded-[20px] p-3 text-left lg:min-h-19 lg:gap-4 lg:px-4 lg:py-2 font-bold transition-colors aria-selected:bg-(--c) aria-selected:text-white">
          <span className="tile lg:size-13! lg:[&_svg]:size-7 group-aria-selected:bg-white group-aria-selected:text-(--c)"><Icon name={t.icon} /></span><span className="text-lg leading-tight lg:text-xl">{t.name}{t.pro && <span className="block w-fit rounded lg:ml-2 lg:inline bg-sun px-1.5 text-sm text-ink">Pro</span>}<span className="mt-0.5 hidden text-base leading-snug font-normal lg:block">{t.line}</span></span></button>)}
      </div>
      {items.map((t, i) => <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={i !== at} style={{ '--c': t.color, '--t': t.tint } as React.CSSProperties} className="show rounded-[28px] bg-(--t) p-5 shadow-[0_24px_50px_-28px_var(--c)] sm:p-6">{t.panel}</div>)}
    </div>
  );
}
