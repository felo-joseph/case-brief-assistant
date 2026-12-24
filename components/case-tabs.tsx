import Link from 'next/link';
/** The two halves of the Cases section. My Courses is part of Pro, so it only shows for Pro members. */
export function CaseTabs({ at }: { at: 'find' | 'courses' }) {
  const tab = 'inline-flex min-h-12 items-center rounded-t-2xl bg-white/45 px-5 font-bold hover:bg-white/80 aria-[current=page]:bg-white aria-[current=page]:text-(--c) sm:px-7';
  return <nav aria-label="Cases" className="flex gap-2"><Link className={tab} prefetch={false} href="/cases" aria-current={at === 'find' ? 'page' : undefined}>Find a case</Link><Link className={tab} prefetch={false} href="/cases/courses" aria-current={at === 'courses' ? 'page' : undefined}>My Courses</Link></nav>;
}
