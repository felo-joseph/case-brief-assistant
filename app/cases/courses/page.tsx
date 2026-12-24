import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { fileCase, newCourse, renameCourse } from '@/app/auth/actions';
import { Rows, named } from '@/app/history/saved';
import { AddCases, NewCourse } from '@/components/courses';
import { CaseTabs } from '@/components/case-tabs';
import { PageHead, toolVars } from '@/components/ui';
import { viewer } from '@/lib/auth';
import { courseHref } from '@/lib/courses';
import { search } from '@/lib/db';
import { myCases } from '@/lib/history';
import { tool } from '@/lib/tools';
import { usage } from '@/lib/usage';

export const metadata: Metadata = { title: 'My Courses' };
const cases = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'case' : 'cases'}`;

export default async function Page({ searchParams }: { searchParams: Promise<{ name?: string | string[]; q?: string | string[]; problem?: string }> }) {
  const p = await searchParams, asked = typeof p.name === 'string' ? p.name : '', q = typeof p.q === 'string' ? p.q.trim().slice(0, 200) : '';
  const { user } = await viewer();
  if (!user) redirect(`/login?next=${encodeURIComponent(asked ? courseHref(asked) : '/cases/courses')}`);
  const [all, plan] = await Promise.all([myCases(), usage()]);
  // Someone whose Pro ended, or a free member with the address, sees why it is closed. Nothing is deleted.
  if (plan && !plan.pro) return <><PageHead id="cases" steps={false} title="My Courses">Make a course for each class and keep its cases together.</PageHead><div className="wrap"><aside aria-label="Pro" className="max-w-4xl aura rounded-3xl p-6 sm:p-8"><h2 className="text-3xl font-extrabold">My Courses is part of Pro</h2><p className="mt-2 max-w-[52ch] text-lg">Sort your cases by class and open each class in one click.{all?.some((k) => k.courses.length) && ' The courses you already made are saved, and they come back with Pro.'} Your highlights, notes and briefs are in <Link className="underline underline-offset-4" prefetch={false} href="/history">My History</Link> on any plan.</p><p className="mt-5"><Link prefetch={false} className="btn bg-ink!" href="/pricing">See what Pro includes</Link></p></aside></div></>;
  // A course made on this page has no cases at first. It is saved with an empty case id, so `real` leaves that row out.
  const by = new Map<string, NonNullable<typeof all>>(); for (const k of all ?? []) for (const c of k.courses) by.set(c, [...(by.get(c) ?? []), ...(k.case_id ? [k] : [])]);
  const real = (all ?? []).filter((k) => k.case_id), mine = [...by.keys()].sort((a, b) => a.localeCompare(b)), loose = real.filter((k) => !k.courses.length);
  const name = mine.find((c) => c === asked) ?? mine.find((c) => c.toLowerCase() === asked.toLowerCase()) ?? asked;
  const here = by.get(name), rest = here ? real.filter((k) => !k.courses.includes(name) && named(k.case_id).href).map((k) => ({ id: k.case_id, name: named(k.case_id).name })) : [];
  const hits = here && q ? search(q, false, 10) : [], found = hits.filter((h) => !here!.some((k) => k.case_id === h.info.id)).map((h) => ({ id: h.info.id, name: named(h.info.id).name }));
  return (
    <>
      <PageHead id="cases" steps={false} title="My Courses" tabs={<CaseTabs at="courses" />}>Make a course for each class and keep its cases together.</PageHead>
      <div className="wrap"><div className={here ? 'max-w-4xl' : ''}>
        {(!all || p.problem) && <p role="alert" className="mb-8 rounded-lg border-2 border-other bg-[#fbe9e9] p-4">{all ? 'That did not work, so nothing was changed. Try again in a moment.' : 'We could not load your courses. Reload the page in a moment.'}</p>}
        {here ? <>
          <p><Link className="link inline-flex min-h-11 items-center" href="/cases/courses">All my courses</Link></p>
          <h2 className="mt-2 text-3xl [overflow-wrap:anywhere] sm:text-4xl">{name}</h2><p className="mt-2 text-lg text-soft">{cases(here.length)}</p>
          <section aria-label="Add a case" className="mt-6 rounded-[20px] bg-(--t) p-5 sm:p-6" style={toolVars(tool('cases'))}>
            <form action="/cases/courses" role="search"><input type="hidden" name="name" value={name} /><label htmlFor="find" className="mb-2 block text-xl font-bold">Add a case to this course</label><span className="flex gap-2"><input id="find" name="q" type="search" key={q} defaultValue={q} required maxLength={200} placeholder="Case or topic" className="field" /><button className="btn px-6">Search</button></span></form>
            {q && <div className="mt-4">{found.length ? <AddCases action={fileCase} course={name} cases={found} /> : <p role="status">{hits.length ? 'Every case we found for that is already in this course.' : <>No case in our library matches “{q}”. Try the name of one side, or a topic.</>}</p>}</div>}
            {rest.length > 0 && <details className="mt-3"><summary className="min-h-11 cursor-pointer py-2 font-semibold">Or add from cases you already saved ({rest.length})</summary><AddCases action={fileCase} course={name} cases={rest} /></details>}</section>
          {here.length > 0 ? <Rows rows={here} mine={mine} course={name} /> : <p className="mt-6 text-lg">No cases here yet. Search above to add your first one.</p>}
          <details className="mt-8 border-t border-line pt-4"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">Rename or remove this course</summary><div className="flex flex-wrap items-start gap-3 pb-3"><form action={renameCourse} className="flex max-w-md gap-2"><input type="hidden" name="from" value={name} /><label className="sr-only" htmlFor="to">New name</label><input id="to" name="to" required maxLength={60} defaultValue={name} key={name} className="field" /><button className="btn px-4">Rename</button></form><form action={renameCourse}><input type="hidden" name="from" value={name} /><input type="hidden" name="drop" value="1" /><button className="btn-quiet min-h-12 px-4">Remove course, keep the cases</button></form></div><p className="text-[15px] text-soft">Cases with no highlights, notes or brief are only kept by their course, so those leave My cases too.</p></details>
        </> : all && <>
          {name && <p role="status" className="mb-6 rounded-xl bg-tint px-5 py-4">There are no cases left in {name}, so it is no longer listed.</p>}
          <div className="mb-10"><NewCourse action={newCourse} first={!mine.length} />{!mine.length && <p className="mt-3 max-w-[60ch] text-soft">Then add cases to it here, or click <strong>Save to a course</strong> on any case you open.</p>}</div>
          {mine.length > 0 && <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{mine.map((c) => { const list = by.get(c)!; return <li key={c}><Link prefetch={false} href={courseHref(c)} className="group card flex h-full flex-col p-6"><h2 className="text-2xl [overflow-wrap:anywhere] group-hover:underline">{c}</h2><p className="mt-1 text-soft">{cases(list.length)}</p><ul className="mt-4 grid gap-1.5 border-t border-line pt-4 font-body">{list.length ? list.slice(0, 3).map((k) => <li key={k.case_id} className="line-clamp-2">{named(k.case_id).name}</li>) : <li className="text-soft">Open it to add your first case.</li>}</ul><span className="mt-auto pt-4 font-bold text-brand">{list.length > 3 ? `See all ${list.length}` : 'Open course'}</span></Link></li>; })}</ul>}
          {loose.length > 0 && <section className="mt-14 max-w-4xl"><h2 className="text-3xl">Not in a course yet</h2><p className="mt-2 text-soft">{cases(loose.length)} you highlighted, briefed or took notes on.</p><Rows rows={loose} mine={mine} /></section>}
        </>}
      </div></div>
    </>
  );
}
