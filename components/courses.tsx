'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import type { FormState } from '@/app/auth/actions';
import { courseHref } from '@/lib/courses';

type Action = (s: FormState, f: FormData) => Promise<FormState>;
/** Every course someone has, one click each, and a box to start a new one. */
export function CourseBox({ action, caseId, name, courses, mine }: { action: Action; caseId: string; name: string; courses: string[]; mine: string[] }) {
  const [s, go, busy] = useActionState(action, {});
  const id = `course-${caseId}`, all = [...new Set([...mine, ...courses])].sort((a, b) => a.localeCompare(b));
  return (
    <div>
      {all.length > 0 && <><p className="text-[15px] text-soft">Click a course to add this case. Click again to take it out.</p>
        <ul aria-label="Your courses" className="mt-2 mb-4 flex max-h-64 flex-wrap gap-2 overflow-y-auto">{all.map((c) => { const on = courses.includes(c); return <li key={c}><form action={go}><input type="hidden" name="case" value={caseId} /><input type="hidden" name={on ? 'off' : 'into'} value={c} /><button disabled={busy} aria-pressed={on} aria-label={`${c}, ${name}`} className="flex min-h-11 items-center gap-2 rounded-2xl border-2 border-line bg-white px-3.5 py-1.5 text-left font-semibold [overflow-wrap:anywhere] hover:border-brand aria-pressed:border-brand aria-pressed:bg-brand aria-pressed:text-white"><span aria-hidden="true">{on ? '✓' : '+'}</span>{c}</button></form></li>; })}</ul></>}
      <form action={go} className="max-w-md"><input type="hidden" name="case" value={caseId} /><label htmlFor={id} className="mb-1 block text-[15px] font-semibold">{all.length ? 'Or start a new course' : 'Name your course'}<span className="sr-only"> for {name}</span></label><span className="flex gap-2"><input id={id} name="course" required maxLength={60} autoComplete="off" placeholder={all.length ? 'Course name' : 'Constitutional Law'} className="field" /><button className="btn px-4" disabled={busy}>{busy ? 'Saving…' : 'Add'}</button></span></form>
      <p aria-live="polite" className="text-other">{s.error}</p>
      {courses.length > 0 && <ul className="mt-3 grid text-[15px]">{courses.map((c) => <li key={c}><Link className="link inline-flex min-h-11 items-center [overflow-wrap:anywhere]" prefetch={false} href={courseHref(c)}>See everything in {c}</Link></li>)}</ul>}
    </div>
  );
}
/** Cases with an Add button each, for the course they are looking at. */
export function AddCases({ action, course, cases }: { action: Action; course: string; cases: { id: string; name: string }[] }) {
  const [s, go, busy] = useActionState(action, {});
  return <><p aria-live="polite" className="text-other">{s.error}</p><ul className="max-h-96 divide-y divide-line overflow-y-auto">{cases.map((c) => <li key={c.id}><form action={go} className="flex items-center justify-between gap-4 py-2"><input type="hidden" name="into" value={course} /><input type="hidden" name="case" value={c.id} /><span className="min-w-0 font-body text-lg [overflow-wrap:anywhere]">{c.name}</span><button disabled={busy} className="btn-quiet flex-none px-4" aria-label={`Add ${c.name} to ${course}`}>Add</button></form></li>)}</ul></>;
}
/** Takes one case out of one course. Its highlights, notes and brief stay. */
export function TakeOut({ action, course, caseId, name }: { action: Action; course: string; caseId: string; name: string }) {
  const [s, go, busy] = useActionState(action, {});
  return <form action={go}><input type="hidden" name="case" value={caseId} /><input type="hidden" name="off" value={course} /><button disabled={busy} className="min-h-11 py-2 text-[15px] font-semibold text-soft underline underline-offset-4 hover:text-ink" aria-label={`Take ${name} out of ${course}`}>Take out of this course</button><span aria-live="polite" className="text-other"> {s.error}</span></form>;
}
/** Starts a course from the My Courses tab, before there is a case to put in it. */
export function NewCourse({ action, first }: { action: Action; first: boolean }) {
  const [s, go, busy] = useActionState(action, {});
  return <form action={go} className="max-w-xl"><label htmlFor="new-course" className="mb-2 block text-xl font-bold">{first ? 'Name your first course' : 'Add a course'}</label><span className="flex gap-2"><input id="new-course" name="new" required maxLength={60} autoComplete="off" placeholder="Constitutional Law" className="field min-h-14 text-lg" /><button className="btn min-h-14 flex-none px-6 whitespace-nowrap" disabled={busy}>{busy ? 'Adding…' : 'Add course'}</button></span><p aria-live="polite" className="mt-2 text-other">{s.error}</p></form>;
}
