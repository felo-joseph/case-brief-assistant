import { OneButton } from '@/components/one-button';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { clearHistory, removeItem, switchHistory } from '@/app/auth/actions';
import { AnswerView } from '@/components/answer';
import { GuideView } from '@/components/guide-view';
import { PrecedentView } from '@/components/precedent-view';
import { Practice, RoundView } from '@/components/practice';
import { When } from '@/components/history-parts';
import { LaterTag, PageHead } from '@/components/ui';
import { viewer } from '@/lib/auth';
import { getInfo } from '@/lib/db';
import { PAGE, everything, searchMine } from '@/lib/history';
import { usage } from '@/lib/usage';
import { PRECEDENT_ON } from '@/lib/precedent';
import { isGuide } from '@/lib/guidance-shape';
import { refresh } from '@/lib/precedent-shape';
import type { Item, SavedCite } from '@/lib/history-shape';
import { Found, MyCases } from './saved';

export const metadata: Metadata = { title: 'My History' };
const NAMES = { case: 'Cases I opened', precedent: 'Precedent I found', practice: 'Practice rounds', ask: 'Questions I asked', guidance: 'Legal Guidance', check: 'Citation checks', reading: 'Readings' } as const;
const LABEL: Record<SavedCite['status'], [string, string]> = { found: ['Found', '#0b7a43'], mismatch: ["Doesn't match", '#9a5b00'], notfound: ['Not found', '#a02a24'], unchecked: ['Could not check', '#4c5870'] };

/** Looked up each time, so an old result never hides a newer warning. */
const Later = ({ id }: { id: string | null }) => { const later = id && getInfo(id)?.later; return later && later.length ? <> <LaterTag later={later} /></> : null; };
function Remove({ name, value, what }: { name: string; value: string | number; what: string }) {
  return <OneButton action={removeItem} className="flex-none"><input type="hidden" name={name} value={value} /><button className="min-h-11 px-2 text-[15px] font-semibold text-soft underline underline-offset-4 hover:text-ink" aria-label={`Remove ${what}`}>Remove</button></OneButton>;
}
function Cites({ list }: { list: SavedCite[] }) {
  return <ul className="mt-2 grid gap-3 border-l-4 border-line pl-4">{list.map((c, i) => <li key={i} className="[overflow-wrap:anywhere]"><p><span className="font-bold" style={{ color: LABEL[c.status][1] }}>{LABEL[c.status][0]}</span> {c.name ? `${c.name}, ` : ''}{c.cite}</p>{c.actual && <p className="text-[15px] text-soft">At this citation: {c.caseId ? <Link className="link" prefetch={false} href={`/cases/${c.caseId}`}>{c.actual}</Link> : c.actual}<Later id={c.caseId} /></p>}</li>)}</ul>;
}
/** The newest few. The rest are a click away, so a long history still opens fast. */
function List({ rows, kind, n }: { rows: React.ReactNode[]; kind: Item['kind']; n: number }) {
  return <><ul className="mt-3 divide-y divide-line border-y border-line">{rows}</ul>{n > rows.length && <p className="mt-2"><Link className="link inline-flex min-h-11 items-center font-semibold" prefetch={false} href={`/history?show=${kind}`}>See all {n}</Link></p>}</>;
}
function Row({ item, pro }: { item: Item; pro: boolean }) {
  const cites = item.data?.cites ?? [];
  const found = item.data?.precedent ? refresh(item.data.precedent) : null;
  const facts = item.kind === 'reading' ? [`${(item.data?.pages ?? 0).toLocaleString('en-US')} ${item.data?.pages === 1 ? 'page' : 'pages'}`, `${(item.data?.words ?? 0).toLocaleString('en-US')} words`, `${item.data?.total ?? 0} ${item.data?.total === 1 ? 'case' : 'cases'} cited`] : [];
  return (
    <li className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0 [overflow-wrap:anywhere]">
        {item.kind === 'case' && item.ref ? <><Link className="link font-body text-lg" prefetch={false} href={`/cases/${item.ref}`}>{item.title}</Link><Later id={item.ref} /></> : <p className="font-body text-lg">{item.title}</p>}
        <p className="text-[15px] text-soft"><When iso={item.seen_at} />{facts.map((f) => `, ${f}`)}</p>
        {item.data?.answer && <details className="mt-1"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">See the answer</summary><div className="pt-2 pb-3"><AnswerView answer={item.data.answer} id={`h${item.id}`} /></div></details>}
        {found && <details className="mt-1"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">See the cases for and against</summary><div className="pt-2 pb-3"><PrecedentView stacked p={found} />{PRECEDENT_ON && pro && <Practice p={found} />}</div></details>}
        {item.data?.practice && <details className="mt-1"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">See your answers and notes</summary><div className="pt-2 pb-3"><RoundView r={item.data.practice} /></div></details>}
        {isGuide(item.data?.guide) && <details className="mt-1"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">See the guidance</summary><div className="pt-2 pb-3"><GuideView g={item.data.guide} id={`g${item.id}`} /></div></details>}
        {cites.length > 0 && <details className="mt-1"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">See {cites.length === 1 ? 'the result' : `all ${cites.length} results`}</summary><Cites list={cites} /></details>}
      </div>
      <Remove name="id" value={item.id} what={item.title} />
    </li>
  );
}
export default async function Page({ searchParams }: { searchParams: Promise<{ problem?: string; q?: string | string[]; course?: string | string[]; show?: string; page?: string }> }) {
  const { user } = await viewer();
  if (!user) redirect('/login?next=/history');
  const { problem, ...p } = await searchParams;
  const q = typeof p.q === 'string' ? p.q.trim().slice(0, 200) : '';
  if (typeof p.course === 'string') redirect(`/cases/courses?name=${encodeURIComponent(p.course)}`);
  if (q) return <><PageHead title="My History">Your cases, notes and results in one place.</PageHead><div className="wrap"><div className="max-w-4xl"><Found q={q} hits={await searchMine(q)} /></div></div></>;
  const show = Object.hasOwn(NAMES, String(p.show)) ? (p.show as keyof typeof NAMES) : null, page = Math.min(12, Math.max(1, Math.floor(Number(p.page)) || 1));
  const [all, plan] = await Promise.all([everything(user.id, show ? { kind: show, page } : undefined), usage()]), pro = plan?.pro === true;
  if (show && all) {
    const n = all.count(show), last = Math.max(1, Math.ceil(n / PAGE)), go = (to: number, label: string) => <Link className="btn-quiet px-5" prefetch={false} href={`/history?show=${show}&page=${to}`}>{label}</Link>;
    return <><PageHead title="My History">Your cases, notes and results in one place.</PageHead><div className="wrap"><div className="max-w-4xl"><p><Link className="link" href="/history">Back to My History</Link></p><h2 className="mt-4 text-3xl">{NAMES[show]} <span className="font-normal text-soft">({n})</span></h2>
      {all.items.length ? <ul className="mt-3 divide-y divide-line border-y border-line">{all.items.map((i) => <Row key={i.id} item={i} pro={pro} />)}</ul> : <p className="mt-3 text-soft">Nothing on this page.</p>}
      {last > 1 && <nav aria-label="Pages" className="mt-5 flex flex-wrap items-center gap-4">{page > 1 && go(Math.min(page - 1, last), 'Newer')}<span>Page {page} of {last}</span>{page < last && go(page + 1, 'Older')}</nav>}</div></div></>;
  }
  const of = (k: Item['kind']) => (all?.items ?? []).filter((i) => i.kind === k).map((i) => <Row key={i.id} item={i} pro={pro} />);
  const groups = [
    { kind: 'case' as const, rows: of('case'), none: <>Cases you open will show up here. <Link className="link" href="/cases">Find one</Link></> },
    { kind: 'precedent' as const, rows: of('precedent'), none: <><Link className="link" href="/precedent">Add a case you are arguing</Link> and the results will be kept here. We keep the results, not the document.</> },
    ...(pro || of('practice').length ? [{ kind: 'practice' as const, rows: of('practice'), none: <><Link className="link" href="/precedent/judge">Practice with a judge</Link> and your answers and notes will be kept here.</> }] : []),
    { kind: 'ask' as const, rows: of('ask'), none: <><Link className="link" href="/ask">Ask a question</Link> and the answer will be kept here with its sources.</> },
    ...(of('guidance').length ? [{ kind: 'guidance' as const, rows: of('guidance'), none: null }] : []),
    { kind: 'check' as const, rows: of('check'), none: <>Results from <Link className="link" href="/check">Is it real?</Link> will show up here.</> },
    ...(of('reading').length ? [{ kind: 'reading' as const, rows: of('reading'), none: null }] : []),
  ];
  return (
    <>
      <PageHead title="My History">Your cases, notes and results in one place.</PageHead>
      <div className="wrap"><div className="grid max-w-4xl gap-12">
        {(!all || problem) && <p role="alert" className="rounded-lg border-2 border-other bg-[#fbe9e9] p-4">{all ? 'That did not work, so nothing was changed. Try again in a moment.' : 'We could not load your history. Reload the page in a moment.'}</p>}
        {all && !all.on && <p role="status" className="rounded-xl bg-[#fbf0d5] px-5 py-4"><strong>History is paused.</strong> New cases, questions, searches, briefs, practice rounds and checks are not being saved. Your notes and highlights still are.</p>}
        {all && <MyCases all={all.cases} pro={pro} />}
        {all && <div className="pt-4"><h2 className="text-3xl">Recent activity</h2><p className="mt-1 text-soft">We keep your latest 300 items here. My cases does not count toward that.</p></div>}
        {all && groups.map((g) => <section key={g.kind}><h3 className="text-2xl font-semibold">{NAMES[g.kind]}{g.rows.length > 0 && <span className="font-normal text-soft"> ({all.count(g.kind)})</span>}</h3>{g.rows.length ? <List rows={g.rows} kind={g.kind} n={all.count(g.kind)} /> : <p className="mt-2 text-soft">{g.none}</p>}</section>)}
        {all && <section className="border-t border-line pt-8"><h2 className="text-2xl font-semibold">Your controls</h2>
          <div className="mt-4 flex flex-wrap items-start gap-3">
            <OneButton action={switchHistory}><input type="hidden" name="on" value={all.on ? '0' : '1'} /><button className="btn-quiet px-5">{all.on ? 'Pause history' : 'Turn history back on'}</button></OneButton>
            {all.total > 0 && <details><summary className="btn-quiet cursor-pointer px-5">Clear history</summary><OneButton action={clearHistory} className="mt-3 max-w-sm"><p>This removes all {all.total} items under Recent activity. My cases stays, with your briefs, highlights and notes. It cannot be undone.</p><button className="btn mt-3 bg-other!">Yes, clear it</button></OneButton></details>}
          </div>
          <p className="mt-4 text-[15px] text-soft">See <Link className="link" href="/privacy">what we save and why</Link>.</p></section>}
      </div></div>
    </>
  );
}
