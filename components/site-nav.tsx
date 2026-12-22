'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, Logo } from './icons';
import { TOOLS } from '@/lib/tools';

export function SiteNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const here = (href: string) => path === href || path.startsWith(`${href}/`);
  const close = () => setOpen(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
      <div className="wrap flex min-h-[4.5rem] items-center justify-between gap-4">
        <Link href="/" onClick={close} className="flex min-h-11 items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight"><Logo />Flipside</Link>
        <nav aria-label="Study tools" className="hidden gap-1 lg:flex">
          {TOOLS.map((t) => (
            <Link key={t.id} href={t.href} aria-current={here(t.href) ? 'page' : undefined} className="tool flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-(--t) aria-[current=page]:bg-(--t)" style={vars(t)}>
              <span className="text-(--c)"><Icon name={t.id} /></span>
              <span className="leading-tight"><span className="block text-[15px] font-bold">{t.name}</span><span className="block text-[13px] text-soft">{t.short}</span></span>
            </Link>
          ))}
        </nav>
        <button type="button" className="btn-quiet gap-2 lg:hidden" aria-expanded={open} aria-controls="tools-menu" onClick={() => setOpen(!open)}><Icon name={open ? 'close' : 'menu'} size={20} />Study tools</button>
      </div>
      {open && (
        <nav id="tools-menu" aria-label="Study tools" className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-line bg-white lg:hidden">
          <ul className="wrap grid gap-2 py-4 sm:grid-cols-2">
            {TOOLS.map((t) => <li key={t.id}><Link href={t.href} onClick={close} aria-current={here(t.href) ? 'page' : undefined} className="flex h-full gap-3 rounded-xl bg-(--t) p-4" style={vars(t)}><span className="text-(--c)"><Icon name={t.id} size={28} /></span><span><span className="block text-lg leading-tight font-bold">{t.name}</span><span className="mt-1 block text-[15px]">{t.what}</span></span></Link></li>)}
          </ul>
        </nav>
      )}
    </header>
  );
}
const vars = (t: { color: string; tint: string }) => ({ '--c': t.color, '--t': t.tint }) as React.CSSProperties;
