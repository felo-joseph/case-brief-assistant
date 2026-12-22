'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, Logo } from './icons';
import { AUTH_ON } from '@/lib/auth-config';
import { useSignedIn } from '@/lib/signed-in';
import { BRAND } from '@/lib/brand';
import { TOOLS } from '@/lib/tools';

export function SiteNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const known = useSignedIn();
  const here = (href: string) => path === href || path.startsWith(`${href}/`);
  const close = () => setOpen(false);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
      <div className="wrap flex min-h-[4.5rem] items-center justify-between gap-4">
        <Link href="/" onClick={close} className="flex min-h-11 items-center gap-2.5 font-display text-xl leading-none font-extrabold tracking-tight"><Logo /><span className="max-[23rem]:sr-only lg:max-xl:max-w-[5rem]">{BRAND}</span></Link>
        <nav aria-label="Study tools" className="hidden gap-1 lg:flex">
          {TOOLS.map((t) => (
            <Link key={t.id} href={t.href} aria-current={here(t.href) ? 'page' : undefined} className="tool flex items-center gap-2 rounded-xl px-2 py-2 xl:px-3 hover:bg-(--t) aria-[current=page]:bg-(--t)" style={vars(t)}>
              <span className="text-(--c)"><Icon name={t.id} /></span>
              <span className="leading-tight"><span className="block text-[15px] font-bold">{t.name}</span><span className="hidden text-[13px] text-soft xl:block">{t.short}</span></span>
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
        {known ? <><Link href="/account" prefetch={false} onClick={close} className="hidden min-h-11 items-center px-2 font-bold whitespace-nowrap hover:underline sm:inline-flex">Account</Link><Link href="/history" prefetch={false} onClick={close} className="btn min-h-11 px-4 whitespace-nowrap">My history</Link></> : AUTH_ON && <><Link href="/login" prefetch={false} onClick={close} className="hidden min-h-11 items-center px-2 font-bold whitespace-nowrap hover:underline sm:inline-flex">Log in</Link><Link href="/signup" prefetch={false} onClick={close} className="btn min-h-11 px-4 whitespace-nowrap">Sign up<span className="-ml-1 max-sm:hidden">free</span></Link></>}
        <button type="button" className="btn-quiet gap-2 px-3 sm:px-5 lg:hidden" aria-label="Study tools" aria-expanded={open} aria-controls="tools-menu" onClick={() => setOpen(!open)}><Icon name={open ? 'close' : 'menu'} size={20} /><span className="max-sm:hidden">Study tools</span></button>
        </div>
      </div>
      {open && (
        <nav id="tools-menu" aria-label="Study tools" className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto border-t border-line bg-white lg:hidden">
          <ul className="wrap grid gap-2 py-4 sm:grid-cols-2">
            {TOOLS.map((t) => <li key={t.id}><Link href={t.href} onClick={close} aria-current={here(t.href) ? 'page' : undefined} className="flex h-full gap-3 rounded-xl bg-(--t) p-4" style={vars(t)}><span className="text-(--c)"><Icon name={t.id} size={28} /></span><span><span className="block text-lg leading-tight font-bold">{t.name}</span><span className="mt-1 block text-[15px]">{t.what}</span></span></Link></li>)}
          </ul>
          {known && <p className="wrap pb-5 sm:hidden"><Link href="/account" prefetch={false} onClick={close} className="btn-quiet w-full">Account</Link></p>}
        </nav>
      )}
    </header>
  );
}
const vars = (t: { color: string; tint: string }) => ({ '--c': t.color, '--t': t.tint }) as React.CSSProperties;
