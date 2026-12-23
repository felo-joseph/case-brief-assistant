import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { clearHistory, removeItem, switchHistory } from '@/app/auth/actions';
import { AnswerView } from '@/components/answer';
import { PrecedentView } from '@/components/precedent-view';
import { BriefView } from '@/components/brief';
import { Practice, RoundView } from '@/components/practice';
import { When } from '@/components/history-parts';
import { LaterTag, PageHead } from '@/components/ui';
import { viewer } from '@/lib/auth';
import { getInfo } from '@/lib/db';
import { everything } from '@/lib/history';
import { PRECEDENT_ON } from '@/lib/precedent';
import { refresh } from '@/lib/precedent-shape';
import type { Item, SavedCite } from '@/lib/history-shape';

export const metadata: Metadata = { title: 'My History' };
const LABEL: Record<SavedCite['status'], [string, string]> = { found: ['Found', '#0b7a43'], mismatch: ["Doesn't match", '#9a5b00'], notfound: ['Not found', '#a02a24'], unchecked: ['Could not check', '#4c5870'] };
const FIRST = 10;

/** Looked up each time, so an old result never hides a newer warning. */
const Later = ({ id }: { id: string | null }) => { const later = id && getInfo(id)?.later; return later && later.length ? <> <LaterTag later={later} /></> : null; };
function Remove({ name, value, what }: { name: string; value: string | number; what: string }) {
  return <form action={removeItem} className="flex-none"><input type="hidden" name={name} value={value} /><button className="min-h-11 px-2 text-[15px] font-semibold text-soft underline underline-offset-4 hover:text-ink" aria-label={`Remove ${what}`}>Remove</button></form>;
}
function Cites({ list }: { list: SavedCite[] }) {
  return <ul className="mt-2 grid gap-3 border-l-4 border-line pl-4">{list.map((c, i) => <li key={i} className="[overflow-wrap:anywhere]"><p><span className="font-bold" style={{ color: LABEL[c.status][1] }}>{LABEL[c.status][0]}</span> {c.name ? `${c.name}, ` : ''}{c.cite}</p>{c.actual && <p className="text-[15px] text-soft">At this citation: {c.caseId ? <Link className="link" prefetch={false} href={`/cases/${c.caseId}`}>{c.actual}</Link> : c.actual}<Later id={c.caseId} /></p>}</li>)}</ul>;
}
/** Long lists fold after the first few. */
function List({ rows }: { rows: React.ReactNode[] }) {
  return (
    <>
      <ul className="mt-3 divide-y divide-line border-y border-line">{rows.slice(0, FIRST)}</ul>
      {rows.length > FIRST && <details className="mt-2"><summary className="min-h-11 cursor-pointer py-2 font-semibold">Show {rows.length - FIRST} more</summary><ul className="divide-y divide-line border-y border-line">{rows.slice(FIRST)}</ul></details>}
    </>
  );
}
function Row({ item }: { item: Item }) {
  const cites = item.data?.cites ?? [];
  const found = item.data?.precedent ? refresh(item.data.precedent) : null;
  const facts = item.kind === 'reading' ? [`${(item.data?.pages ?? 0).toLocaleString('en-US')} ${item.data?.pages === 1 ? 'page' : 'pages'}`, `${(item.data?.words ?? 0).toLocaleString('en-US')} words`, `${item.data?.total ?? 0} ${item.data?.total === 1 ? 'case' : 'cases'} cited`] : [];
  return (
    <li className="flex items-start justify-between gap-4 py-3">
      <div className="min-w-0 [overflow-wrap:anywhere]">
        {item.kind === 'case' && item.ref ? <><Link className="link font-body text-lg" prefetch={false} href={`/cases/${item.ref}`}>{item.title}</Link><Later id={item.ref} /></> : <p className="font-body text-lg">{item.title}</p>}
        <p className="text-[15px] text-soft"><When iso={item.seen_at} />{facts.map((f) => `, ${f}`)}</p>
        {item.data?.answer && <details className="mt-1"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">See the answer</summary><div className="pt-2 pb-3"><AnswerView answer={item.data.answer} id={`h${item.id}`} /></div></details>}
        {found && <details className="mt-1"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">See the cases for and against</summary><div className="pt-2 pb-3"><PrecedentView stacked p={found} />{PRECEDENT_ON && <Practice p={found} />}</div></details>}
        {item.data?.brief && <details className="mt-1"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">See the brief</summary><div className="pt-2 pb-3"><BriefView b={item.data.brief} base={`/cases/${item.ref?.replace('brief-', '')}`} /></div></details>}
        {item.data?.practice && <details className="mt-1"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">See your answers and notes</summary><div className="pt-2 pb-3"><RoundView r={item.data.practice} /></div></details>}
        {cites.length > 0 && <details className="mt-1"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">See {cites.length === 1 ? 'the result' : `all ${cites.length} results`}</summary><Cites list={cites} /></details>}
      </div>
      <Remove name="id" value={item.id} what={item.title} />
    </li>
  );
}
export default async function Page({ searchParams }: { searchParams: Promise<{ problem?: string }> }) {
  const { user } = await viewer();
  if (!user) redirect('/login?next=/history');
  const all = await everything(user.id);
  const { problem } = await searchParams;
  const of = (k: Item['kind']) => (all?.items ?? []).filter((i) => i.kind === k).map((i) => <Row key={i.id} item={i} />);
  const notes = (all?.notes ?? []).map((n) => {
    const c = getInfo(n.case_id);
    return <li key={n.case_id} className="flex items-start justify-between gap-4 py-3"><div className="min-w-0 [overflow-wrap:anywhere]">{c ? <Link className="link font-body text-lg" prefetch={false} href={`/cases/${c.id}#notes`}>{c.name}, {c.cite}</Link> : <p className="font-body text-lg">A case no longer in the library</p>}<p className="mt-1 line-clamp-4 whitespace-pre-line">{n.body}</p><p className="mt-1 text-[15px] text-soft"><When iso={n.updated_at} /></p></div><Remove name="case" value={n.case_id} what={`your notes on ${c?.name ?? 'this case'}`} /></li>;
  });
  const groups = [
    { title: 'My notes', rows: notes, none: <>Open <Link className="link" href="/cases">any case</Link> and choose Add notes.</> },
    { title: 'Cases I opened', rows: of('case'), none: <>Cases you open will show up here. <Link className="link" href="/cases">Find one</Link></> },
    { title: 'Precedent I found', rows: of('precedent'), none: <><Link className="link" href="/precedent">Add a case you are arguing</Link> and the results will be kept here. We keep the results, not the document.</> },
    { title: 'Case briefs', rows: of('brief'), none: <>Open a case and choose Get the brief.</> },
    { title: 'Practice rounds', rows: of('practice'), none: <>Search for precedent, then choose Start a round to practice with a judge.</> },
    { title: 'Questions I asked', rows: of('ask'), none: <><Link className="link" href="/ask">Ask a question</Link> and the answer will be kept here with its sources.</> },
    { title: 'Citation checks', rows: of('check'), none: <>Results from <Link className="link" href="/check">Is it real?</Link> will show up here.</> },
    ...(of('reading').length ? [{ title: 'Readings', rows: of('reading'), none: null }] : []),
  ];
  return (
    <>
      <PageHead title="My History">Your notes, questions, cases and results in one place. We keep your latest 300 items.</PageHead>
      <div className="wrap"><div className="grid max-w-3xl gap-12">
        {(!all || problem) && <p role="alert" className="rounded-lg border-2 border-other bg-[#fbe9e9] p-4">{all ? 'That did not work, so nothing was changed. Try again in a moment.' : 'We could not load your history. Reload the page in a moment.'}</p>}
        {all && !all.on && <p role="status" className="rounded-xl bg-[#fbf0d5] px-5 py-4"><strong>History is paused.</strong> New cases, questions, searches, briefs, practice rounds and checks are not being saved. Your notes still are.</p>}
        {all && groups.map((g) => <section key={g.title}><h2 className="text-2xl font-semibold">{g.title}{g.rows.length > 0 && <span className="font-normal text-soft"> ({g.rows.length})</span>}</h2>{g.rows.length ? <List rows={g.rows} /> : <p className="mt-2 text-soft">{g.none}</p>}</section>)}
        {all && <section className="border-t border-line pt-8"><h2 className="text-2xl font-semibold">Your controls</h2>
          <div className="mt-4 flex flex-wrap items-start gap-3">
            <form action={switchHistory}><input type="hidden" name="on" value={all.on ? '0' : '1'} /><button className="btn-quiet px-5">{all.on ? 'Pause history' : 'Turn history back on'}</button></form>
            {all.items.length > 0 && <details><summary className="btn-quiet cursor-pointer px-5">Clear history</summary><form action={clearHistory} className="mt-3 max-w-sm"><p>This removes all {all.items.length} saved items. Your notes stay. It cannot be undone.</p><button className="btn mt-3 bg-other!">Yes, clear it</button></form></details>}
          </div>
          <p className="mt-4 text-[15px] text-soft">See <Link className="link" href="/privacy">what we save and why</Link>.</p></section>}
      </div></div>
    </>
  );
}
