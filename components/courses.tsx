'use client';
import { useActionState } from 'react';
import type { FormState } from '@/app/auth/actions';

/** Files a case under one or more courses. */
export function CourseBox({ action, caseId, name, courses, mine }: { action: (s: FormState, f: FormData) => Promise<FormState>; caseId: string; name: string; courses: string[]; mine: string[] }) {
  const [s, go, busy] = useActionState(action, {});
  const id = `course-${caseId}`;
  return (
    <div>
      {courses.length > 0 && <ul className="mb-3 flex flex-wrap gap-2">{courses.map((c) => <li key={c} className="flex items-center rounded-lg bg-[#e6ecf7] pl-3 font-semibold [overflow-wrap:anywhere]">{c}<form action={go}><input type="hidden" name="case" value={caseId} /><input type="hidden" name="off" value={c} /><button disabled={busy} className="min-h-11 min-w-10 text-xl leading-none" aria-label={`Take ${name} out of ${c}`}>×</button></form></li>)}</ul>}
      <form action={go} className="flex max-w-md gap-2"><input type="hidden" name="case" value={caseId} /><label htmlFor={id} className="sr-only">Course for {name}</label><input id={id} name="course" list={`${id}-list`} required maxLength={60} autoComplete="off" placeholder="Constitutional Law" className="field" /><datalist id={`${id}-list`}>{mine.filter((c) => !courses.includes(c)).map((c) => <option key={c} value={c} />)}</datalist><button className="btn px-4" disabled={busy}>{busy ? 'Adding…' : 'Add'}</button></form>
      <p aria-live="polite" className="text-other">{s.error}</p>
    </div>
  );
}
