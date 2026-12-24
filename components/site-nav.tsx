'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, Logo } from './icons';
import { AUTH_ON } from '@/lib/auth-config';
import { useSignedIn } from '@/lib/signed-in';
import { BRAND } from '@/lib/brand';
import { TOOLS } from '@/lib/tools';

const vars = (t: { color: string; tint: string }) => ({ '--c': t.color, '--t': t.tint }) as React.CSSProperties;

/** Two rows on wide screens: name and account on top, tools spread out below. The top row scrolls away. */
export function SiteNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const known = useSignedIn();
  const here = (href: string) => path === href || path.startsWith(`${href}/`);
  const close = () => setOpen(false);
  return (
    <header className="sticky top-0 z-40 bg-white shadow-[0_1px_0_var(--color-line)] lg:-top-[5.5rem]" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
      <div className="wrap flex min-h-[4.75rem] items-center justify-between gap-4 lg:h-[5.5rem]">
        <Link href="/" onClick={close} className="flex min-h-11 items-center gap-3 text-[1.02rem] leading-none font-semibold tracking-[.15em] uppercase lg:text-[1.3rem]"><Logo size={48} /><span className="max-[23rem]:sr-only">{BRAND}</span></Link>
        <div className="flex items-center gap-2 lg:gap-4">
          <Link href="/pricing" prefetch={false} onClick={close} aria-current={here('/pricing') ? 'page' : undefined} className="hidden min-h-11 items-center px-3 font-bold underline-offset-4 hover:underline aria-[current=page]:underline sm:inline-flex">Pricing</Link>
          {known ? <><Link href="/courses" prefetch={false} onClick={close} aria-current={here('/courses') ? 'page' : undefined} className="hidden min-h-11 items-center px-3 font-bold whitespace-nowrap underline-offset-4 hover:underline aria-[current=page]:underline lg:inline-flex">My Courses</Link><Link href="/account" prefetch={false} onClick={close} className="hidden min-h-11 items-center px-3 font-bold whitespace-nowrap underline-offset-4 hover:underline sm:inline-flex">Account</Link><Link href="/history" prefetch={false} onClick={close} className="btn min-h-11 px-4 whitespace-nowrap lg:px-6">My History</Link></> : AUTH_ON && <><Link href="/login" prefetch={false} onClick={close} className="hidden min-h-11 items-center px-3 font-bold whitespace-nowrap underline-offset-4 hover:underline sm:inline-flex">Log in</Link><Link href="/signup" prefetch={false} onClick={close} className="btn min-h-11 px-4 whitespace-nowrap lg:px-6">Sign up<span className="-ml-1 max-sm:hidden">free</span></Link></>}
          <button type="button" className="btn-quiet gap-2 px-3 sm:px-5 lg:hidden" aria-label="Study tools" aria-expanded={open} aria-controls="tools-menu" onClick={() => setOpen(!open)}><Icon name={open ? 'close' : 'menu'} size={20} /><span className="max-sm:hidden">Study tools</span></button>
        </div>
      </div>
      <nav aria-label="Study tools" className="hidden bg-[#14174f] text-white lg:block">
        <ul className="wrap flex justify-start gap-10">
          {TOOLS.map((t) => (
            <li key={t.id}><Link href={t.href} aria-current={here(t.href) ? 'page' : undefined} className="flex h-[3.6rem] items-center gap-2.5 border-b-4 border-transparent px-2 pt-1 font-semibold whitespace-nowrap hover:border-white/50 aria-[current=page]:border-sun"><span className="text-sun"><Icon name={t.id} size={21} /></span>{t.name}</Link></li>
          ))}
        </ul>
      </nav>
      {open && (
        <nav id="tools-menu" aria-label="Study tools" className="max-h-[calc(100dvh-4.75rem)] overflow-y-auto border-t border-line bg-white lg:hidden">
          <ul className="wrap grid gap-3 py-5 sm:grid-cols-2">
            {TOOLS.map((t) => <li key={t.id}><Link href={t.href} onClick={close} aria-current={here(t.href) ? 'page' : undefined} className="flex h-full gap-4 rounded-[20px] bg-(--t) p-4" style={vars(t)}><span className="tile"><Icon name={t.id} /></span><span><span className="block text-lg leading-tight font-bold">{t.name}</span><span className="mt-1 block text-[15px]">{t.what}</span></span></Link></li>)}
          </ul>
          {known && <p className="wrap pb-3"><Link href="/courses" prefetch={false} onClick={close} className="btn-quiet w-full">My Courses</Link></p>}
          <p className="wrap grid gap-3 pb-5 sm:hidden"><Link href="/pricing" prefetch={false} onClick={close} className="btn-quiet w-full">Pricing</Link>{known ? <Link href="/account" prefetch={false} onClick={close} className="btn-quiet w-full">Account</Link> : AUTH_ON && <Link href="/login" prefetch={false} onClick={close} className="btn-quiet w-full">Log in</Link>}</p>
        </nav>
      )}
    </header>
  );
}
