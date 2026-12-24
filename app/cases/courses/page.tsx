import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { fileCase, renameCourse } from '@/app/auth/actions';
import { Rows, named } from '@/app/history/saved';
import { AddSaved } from '@/components/courses';
import { CaseTabs } from '@/components/case-tabs';
import { PageHead } from '@/components/ui';
import { viewer } from '@/lib/auth';
import { courseHref } from '@/lib/courses';
import { myCases } from '@/lib/history';
import { usage } from '@/lib/usage';

export const metadata: Metadata = { title: 'My Courses' };
const cases = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'case' : 'cases'}`;

export default async function Page({ searchParams }: { searchParams: Promise<{ name?: string | string[]; problem?: string }> }) {
  const p = await searchParams, asked = typeof p.name === 'string' ? p.name : '';
  const { user } = await viewer();
  if (!user) redirect(`/login?next=${encodeURIComponent(asked ? courseHref(asked) : '/cases/courses')}`);
  const [all, plan] = await Promise.all([myCases(), usage()]);
  // Someone whose Pro ended, or a free member with the address, sees why it is closed. Nothing is deleted.
  if (plan && !plan.pro) return <><PageHead id="cases" steps={false} title="My Courses">Every case you saved, sorted by class.</PageHead><div className="wrap"><aside aria-label="Pro" className="max-w-4xl aura rounded-3xl p-6 sm:p-8"><h2 className="text-3xl font-extrabold">My Courses is part of Pro</h2><p className="mt-2 max-w-[52ch] text-lg">Sort your cases by class and open each class in one click.{all?.some((k) => k.courses.length) && ' The courses you already made are saved, and they come back with Pro.'} Your highlights, notes and briefs are in <Link className="underline underline-offset-4" prefetch={false} href="/history">My History</Link> on any plan.</p><p className="mt-5"><Link prefetch={false} className="btn bg-ink!" href="/pricing">See what Pro includes</Link></p></aside></div></>;
  const by = new Map<string, NonNullable<typeof all>>(); for (const k of all ?? []) for (const c of k.courses) by.set(c, [...(by.get(c) ?? []), k]);
  const mine = [...by.keys()].sort((a, b) => a.localeCompare(b)), loose = (all ?? []).filter((k) => !k.courses.length);
  const name = mine.find((c) => c === asked) ?? mine.find((c) => c.toLowerCase() === asked.toLowerCase()) ?? asked;
  const here = by.get(name), rest = here ? all!.filter((k) => !k.courses.includes(name)).filter((k) => named(k.case_id).href).map((k) => ({ id: k.case_id, name: named(k.case_id).name })) : [];
  return (
    <>
      <PageHead id="cases" steps={false} title="My Courses" tabs={<CaseTabs at="courses" />}>Every case you saved, sorted by class.</PageHead>
      <div className="wrap"><div className={here ? 'max-w-4xl' : ''}>
        {(!all || p.problem) && <p role="alert" className="mb-8 rounded-lg border-2 border-other bg-[#fbe9e9] p-4">{all ? 'That did not work, so nothing was changed. Try again in a moment.' : 'We could not load your courses. Reload the page in a moment.'}</p>}
        {here ? <>
          <p><Link className="link inline-flex min-h-11 items-center" href="/cases/courses">All my courses</Link></p>
          <h2 className="mt-2 text-3xl [overflow-wrap:anywhere] sm:text-4xl">{name}</h2><p className="mt-2 text-lg text-soft">{cases(here.length)}</p>
          <Rows rows={here} mine={mine} course={name} />
          <section className="mt-10"><h3 className="text-2xl font-semibold">Add more cases</h3>
            <p className="mt-2 max-w-[62ch]"><Link className="link" href="/cases">Find a case</Link>, open it, and click <strong>{name}</strong> under Save to a course.</p>
            {rest.length > 0 && <details className="mt-3"><summary className="min-h-11 cursor-pointer py-2 font-semibold">Add from cases you already saved ({rest.length})</summary><AddSaved action={fileCase} course={name} cases={rest} /></details>}</section>
          <details className="mt-8 border-t border-line pt-4"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">Rename or remove this course</summary><div className="flex flex-wrap items-start gap-3 pb-3"><form action={renameCourse} className="flex max-w-md gap-2"><input type="hidden" name="from" value={name} /><label className="sr-only" htmlFor="to">New name</label><input id="to" name="to" required maxLength={60} defaultValue={name} key={name} className="field" /><button className="btn px-4">Rename</button></form><form action={renameCourse}><input type="hidden" name="from" value={name} /><input type="hidden" name="drop" value="1" /><button className="btn-quiet min-h-12 px-4">Remove course, keep the cases</button></form></div><p className="text-[15px] text-soft">Cases with no highlights, notes or brief are only kept by their course, so those leave My cases too.</p></details>
        </> : all && <>
          {name && <p role="status" className="mb-6 rounded-xl bg-tint px-5 py-4">There are no cases left in {name}, so it is no longer listed.</p>}
          {mine.length ? <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{mine.map((c) => { const list = by.get(c)!; return <li key={c}><Link prefetch={false} href={courseHref(c)} className="group card flex h-full flex-col p-6"><h2 className="text-2xl [overflow-wrap:anywhere] group-hover:underline">{c}</h2><p className="mt-1 text-soft">{cases(list.length)}</p><ul className="mt-4 grid gap-1.5 border-t border-line pt-4 font-body">{list.slice(0, 3).map((k) => <li key={k.case_id} className="line-clamp-2">{named(k.case_id).name}</li>)}</ul><span className="mt-auto pt-4 font-bold text-brand">{list.length > 3 ? `See all ${list.length}` : 'Open course'}</span></Link></li>; })}</ul>
            : <div className="card max-w-2xl p-7"><h2 className="text-2xl">Make your first course</h2><ol className="mt-4 grid list-decimal gap-2 pl-5"><li><Link className="link" href="/cases">Open any case</Link>.</li><li>Click <strong>Save to a course</strong> beside the opinion.</li><li>Type a name, such as Constitutional Law, and click <strong>Add</strong>.</li></ol><p className="mt-4 text-soft">On your next case, that course will be there to click.</p></div>}
          {loose.length > 0 && <section className="mt-14 max-w-4xl"><h2 className="text-3xl">Not in a course yet</h2><p className="mt-2 text-soft">{cases(loose.length)} you highlighted, briefed or took notes on.</p><Rows rows={loose} mine={mine} /></section>}
        </>}
      </div></div>
    </>
  );
}
