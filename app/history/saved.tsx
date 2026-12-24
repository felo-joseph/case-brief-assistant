import Link from 'next/link';
import { fileCase, removeCase, renameCourse } from '@/app/auth/actions';
import { CourseBox } from '@/components/courses';
import { When } from '@/components/history-parts';
import { LaterTag } from '@/components/ui';
import { getInfo } from '@/lib/db';
import type { Hit, Kept } from '@/lib/history';
import { COLORS, STYLE_NAME, isColor } from '@/lib/annotations';

export const NONE = '-'; // the filter for cases in no course
const KIND: Record<Hit['kind'], string> = { brief: 'In the brief', mark: 'In your highlights and comments', note: 'In your notes' };
const many = (n: number, one: string, more: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : more}`;
const named = (id: string) => { const c = getInfo(id); return { name: c ? `${c.name}, ${c.cite}` : 'A case no longer in the library', href: c && `/cases/${c.id}`, later: c?.later ?? [] }; };
function Title({ id, to }: { id: string; to: string }) {
  const c = named(id);
  return c.href ? <><Link className="link font-body text-xl" prefetch={false} href={`${c.href}${to}`}>{c.name}</Link>{c.later.length > 0 && <> <LaterTag later={c.later} /></>}</> : <p className="font-body text-xl">{c.name}</p>;
}
function Row({ k, mine }: { k: Kept; mine: string[] }) {
  const { name } = named(k.case_id), has = [k.brief && 'Brief', k.marks > 0 && many(k.marks, 'highlight or comment', 'highlights and comments'), k.note && 'Notes'].filter(Boolean);
  return (
    <li className="py-4">
      <Title id={k.case_id} to={k.marks > 0 ? '#opinion' : k.brief ? '#brief' : k.note ? '#notes' : ''} />
      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-soft"><span>{has.length ? `${has.join(', ')}. ` : ''}<When iso={k.at} /></span>{k.courses.map((c) => <Link key={c} prefetch={false} href={`/history?course=${encodeURIComponent(c)}`} className="rounded-md bg-[#e8eafc] px-2 font-semibold text-ink underline-offset-4 hover:underline [overflow-wrap:anywhere]">{c}</Link>)}</p>
      <div className="mt-1 grid gap-x-6 sm:flex sm:flex-wrap">
        {(k.marks > 0 || k.note) && <details className="group min-w-0 open:w-full"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">See highlights and notes</summary>
          <div className="max-w-[68ch] pt-1 pb-3 [overflow-wrap:anywhere]">
            {k.note && <p className="mb-4 whitespace-pre-line">{k.note}{k.note.length >= 600 && '…'}</p>}
            {k.latest.length > 0 && <ul className="grid gap-3">{k.latest.map((m) => <li key={m.id}><p className="border-l-4 border-line pl-3"><span className="sr-only">{STYLE_NAME[m.style]}: </span><span className={m.style === 'underline' ? 'underline decoration-other decoration-2 underline-offset-4' : ''} style={isColor(m.style) ? { background: COLORS[m.style] } : undefined}>{m.quote}</span></p>{m.note && <p className="mt-1 pl-4 font-semibold whitespace-pre-line">{m.note}</p>}</li>)}</ul>}
            {k.marks > k.latest.length && <p className="mt-3"><Link className="link" prefetch={false} href={`/cases/${k.case_id}#opinion`}>See all {k.marks} on the case</Link></p>}
          </div></details>}
        <details className="open:w-full"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">{k.courses.length ? 'Change courses' : 'Add to a course'}</summary><div className="pt-1 pb-3"><CourseBox action={fileCase} caseId={k.case_id} name={name} courses={k.courses} mine={mine} /></div></details>
        <details className="open:w-full"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold text-soft">Remove<span className="sr-only"> {name}</span></summary><form action={removeCase} className="max-w-md pb-3"><input type="hidden" name="case" value={k.case_id} /><p>This removes {has.length ? `${[k.brief && 'the brief', k.marks > 0 && many(k.marks, 'highlight or comment', 'highlights and comments'), k.note && 'your notes'].filter(Boolean).join(', ')} and its place in your courses` : 'it from your courses'}. It cannot be undone.</p><button className="btn mt-3 bg-other!">Yes, remove it</button></form></details>
      </div>
    </li>
  );
}
const FIRST = 15;
/** One row for each case someone kept something about, filtered by course. */
export function MyCases({ all, course }: { all: Kept[]; course: string }) {
  const count = new Map<string, number>(); for (const k of all) for (const c of k.courses) count.set(c, (count.get(c) ?? 0) + 1);
  const mine = [...count.keys()].sort((a, b) => a.localeCompare(b)), loose = all.filter((k) => !k.courses.length).length;
  const rows = all.filter((k) => !course || (course === NONE ? !k.courses.length : k.courses.includes(course)));
  const tab = (v: string, label: string, n: number) => <li key={v}><Link prefetch={false} scroll={false} href={v ? `/history?course=${encodeURIComponent(v)}` : '/history'} aria-current={course === v ? 'true' : undefined} className="inline-flex min-h-11 items-center rounded-full border-2 border-line px-4 font-semibold hover:bg-tint aria-[current=true]:border-brand aria-[current=true]:bg-brand aria-[current=true]:text-white [overflow-wrap:anywhere]">{label} ({n.toLocaleString('en-US')})</Link></li>;
  return (
    <section aria-label="My cases"><h2 className="text-3xl">My cases</h2>
      {!all.length ? <p className="mt-2 text-lg text-soft">Cases you highlight, briefs you get, notes you write and cases you add to a course are kept here. <Link className="link" href="/cases">Find a case</Link></p> : <>
        <SearchForm />
        {mine.length > 0 && <ul aria-label="Courses" className="mt-5 flex flex-wrap gap-2">{tab('', 'All', all.length)}{mine.map((c) => tab(c, c, count.get(c)!))}{loose > 0 && tab(NONE, 'No course yet', loose)}</ul>}
        {!mine.length && <p className="mt-4 rounded-xl bg-[#e8eafc] px-5 py-4">Sort your cases by class. Choose <strong>Add to a course</strong> under any case, and a button for that course shows up here.</p>}
        {rows.length ? <ul className="mt-4 divide-y divide-line border-y border-line">{rows.slice(0, FIRST).map((k) => <Row key={k.case_id} k={k} mine={mine} />)}</ul> : <p className="mt-4">No cases here. <Link className="link" href="/history">See all of them</Link></p>}
        {rows.length > FIRST && <details className="mt-2"><summary className="min-h-11 cursor-pointer py-2 font-semibold">Show {rows.length - FIRST} more</summary><ul className="divide-y divide-line border-y border-line">{rows.slice(FIRST).map((k) => <Row key={k.case_id} k={k} mine={mine} />)}</ul></details>}
        {count.has(course) && <details className="mt-3"><summary className="min-h-11 cursor-pointer py-2 text-[15px] font-semibold">Rename or remove this course</summary><div className="flex flex-wrap items-start gap-3 pb-3"><form action={renameCourse} className="flex max-w-md gap-2"><input type="hidden" name="from" value={course} /><label className="sr-only" htmlFor="to">New name</label><input id="to" name="to" required maxLength={60} defaultValue={course} className="field" /><button className="btn px-4">Rename</button></form><form action={renameCourse}><input type="hidden" name="from" value={course} /><input type="hidden" name="drop" value="1" /><button className="btn-quiet min-h-12 px-4">Remove course, keep the cases</button></form></div></details>}
      </>}
    </section>
  );
}
export function SearchForm({ q = '' }: { q?: string }) {
  return <form action="/history" role="search" className="mt-4 flex max-w-xl gap-2"><label htmlFor="mine" className="sr-only">Search your briefs, highlights and notes</label><input id="mine" name="q" type="search" defaultValue={q} maxLength={200} placeholder="Search your briefs, highlights and notes" className="field" /><button className="btn">Search</button></form>;
}
const Bold = ({ text, q }: { text: string; q: string }) => { const w = q.trim().split(/\s+/).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'); return <>{text.split(new RegExp(`(${w})`, 'gi')).map((t, i) => (i % 2 ? <mark key={i} className="bg-[#ffe27a]">{t}</mark> : t))}</>; };
export function Found({ hits, q }: { hits: Hit[] | null; q: string }) {
  const by = new Map<string, Hit[]>(); for (const h of hits ?? []) by.set(h.case_id, [...(by.get(h.case_id) ?? []), h]);
  return (
    <section aria-label="Search results"><p><Link className="link" href="/history">Back to all my cases</Link></p><h2 className="mt-3 text-3xl">Search my cases</h2><SearchForm q={q} />
      {!hits ? <p role="alert" className="mt-5 rounded-lg border-2 border-other bg-[#fbe9e9] p-4">The search did not work. Try again in a moment.</p>
        : !by.size ? <p className="mt-5 text-lg">Nothing in your briefs, highlights or notes has all of those words. Try fewer words, or <Link className="link" href={`/cases?q=${encodeURIComponent(q)}`}>search the whole library</Link>.</p>
        : <><p className="mt-5 text-soft">Found in {many(by.size, 'case', 'cases')}.{hits.length >= 100 && ' Showing the newest 100 matches.'}</p><ul className="mt-3 divide-y divide-line border-y border-line">{[...by].map(([id, list]) => <li key={id} className="py-4"><Title id={id} to={list.every((h) => h.kind === 'note') ? '#notes' : list.every((h) => h.kind === 'brief') ? '#brief' : '#opinion'} /><ul className="mt-2 grid gap-2">{list.slice(0, 4).map((h, i) => <li key={i} className="max-w-[72ch] [overflow-wrap:anywhere]"><span className="text-[15px] font-semibold text-soft">{KIND[h.kind]}</span><br /><Bold text={h.text} q={q} />{h.text.length >= 260 && '…'}</li>)}{list.length > 4 && <li className="text-soft">And {list.length - 4} more in this case</li>}</ul></li>)}</ul></>}
    </section>
  );
}
