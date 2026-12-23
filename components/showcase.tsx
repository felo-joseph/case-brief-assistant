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
    <div className="mt-8 grid items-stretch gap-5 lg:grid-cols-[21rem_minmax(0,1fr)]">
      <div role="tablist" aria-label="What you can do" onKeyDown={move} className="grid grid-cols-2 content-start gap-2 sm:grid-cols-3 lg:grid-cols-1">
        {items.map((t, i) => <button key={t.id} ref={(el) => { tabs.current[i] = el; }} type="button" role="tab" id={`tab-${t.id}`} aria-controls={`panel-${t.id}`} aria-selected={i === at} tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)} style={{ '--c': t.color, '--t': t.tint } as React.CSSProperties} className="flex min-h-16 items-center gap-3 rounded-2xl bg-(--t) p-3 text-left font-bold transition-colors aria-selected:bg-(--c) aria-selected:text-white lg:min-h-[4.6rem] lg:px-4">
          <Icon name={t.icon} size={28} /><span className="leading-tight sm:text-lg">{t.name}{t.pro && <span className="block w-fit rounded lg:ml-2 lg:inline bg-sun px-1.5 text-sm text-ink">Pro</span>}<span className="hidden text-[15px] font-normal lg:block">{t.line}</span></span></button>)}
      </div>
      {items.map((t, i) => <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} hidden={i !== at} style={{ '--c': t.color, '--t': t.tint } as React.CSSProperties} className="show rounded-3xl bg-(--t) p-5 sm:p-8">{t.panel}</div>)}
    </div>
  );
}
