'use client';
import { useActionState, useState, useSyncExternalStore } from 'react';
import type { FormState } from '@/app/auth/actions';

const never = () => () => {};
/** Shows the date where the reader is. The server only knows its own clock. */
export function When({ iso }: { iso: string }) {
  const show = (timeZone?: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone });
  return <time dateTime={iso} className="whitespace-nowrap">{useSyncExternalStore(never, () => show(), () => show('UTC'))}</time>;
}
export function NoteForm({ action, caseId, value }: { action: (s: FormState, f: FormData) => Promise<FormState>; caseId: string; value: string }) {
  const [s, go, busy] = useActionState(action, {});
  const [text, setText] = useState(value);
  const [saved, setSaved] = useState(value);
  return (
    <form action={go} onSubmit={() => setSaved(text)}>
      <input type="hidden" name="case" value={caseId} />
      <label htmlFor="note" className="sr-only">My notes</label>
      <textarea id="note" name="note" rows={5} maxLength={10000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Facts, issue, holding, or a question for class" className="field mt-2" />
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save notes'}</button>
        <p aria-live="polite" className={s.error ? 'text-other' : 'text-soft'}>{busy ? '' : s.error ?? (s.done && text === saved ? s.done : 'Other readers cannot see your notes.')}</p>
      </div>
    </form>
  );
}
