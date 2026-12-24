import Link from 'next/link';
const JUDGE = '/precedent/judge';
type Tab = { href: string; name: string; pro?: boolean };
function Tabs({ label, at, list }: { label: string; at: string; list: Tab[] }) {
  const tab = 'inline-flex min-h-12 items-center gap-2 rounded-t-2xl bg-white/45 px-3 text-[15px] font-bold whitespace-nowrap hover:bg-white/80 aria-[current=page]:bg-white aria-[current=page]:text-(--c) sm:px-7 sm:text-base';
  return <nav aria-label={label} className="flex gap-2">{list.map((t) => <Link key={t.href} className={tab} prefetch={false} href={t.href} aria-current={at === t.href ? 'page' : undefined}>{t.name}{t.pro && <span className="rounded bg-sun px-1.5 text-sm text-ink">Pro</span>}</Link>)}</nav>;
}
/** The two halves of the Cases section. My Courses is part of Pro, so it only shows for Pro members. */
export const CaseTabs = ({ at }: { at: 'find' | 'courses' }) => <Tabs label="Cases" at={at === 'find' ? '/cases' : '/cases/courses'} list={[{ href: '/cases', name: 'Find a case' }, { href: '/cases/courses', name: 'My Courses' }]} />;
/** The two halves of Find Precedent. Everyone sees the judge, with a Pro label until they have it. */
export const PrecedentTabs = ({ at, pro }: { at: 'find' | 'judge'; pro: boolean }) => <Tabs label="Find Precedent" at={at === 'find' ? '/precedent' : JUDGE} list={[{ href: '/precedent', name: 'Find cases' }, { href: JUDGE, name: 'Practice with a judge', pro: !pro }]} />;
