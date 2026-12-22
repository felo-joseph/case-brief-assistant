'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { hasSession, useSignedIn } from '@/lib/signed-in';
import { AUTH_ON } from '@/lib/auth-config';
import type { CheckResult } from '@/lib/check';

export async function send(body: object): Promise<boolean | null> {
  if (!hasSession()) return null;
  try {
    const r = await fetch('/api/history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    return r.ok ? (await r.json()).saved : null;
  } catch { return null; }
}
export const forSaving = (rs: CheckResult[]) => rs.map((r) => ({ cite: r.cite, name: r.name, status: r.status, actual: r.actual ? `${r.actual.name}, ${r.actual.cite} (${r.actual.year})` : null, caseId: r.actual?.inLibrary ?? null }));

/** Adds the open case to the reader's history. Runs in the browser so page previews never count. */
export function RememberCase({ id }: { id: string }) {
  useEffect(() => { void send({ kind: 'case', id }); }, [id]);
  return null;
}
export function SaveReading({ body }: { body: object }) {
  const known = useSignedIn();
  const [s, set] = useState<'idle' | 'busy' | 'done' | 'failed'>('idle');
  if (!known) return AUTH_ON ? <p className="text-[15px] text-soft"><Link className="link" prefetch={false} href="/signup?next=/read">Make a free account</Link> to save results like this one.</p> : null;
  if (s === 'done') return <p role="status" className="font-semibold">Saved. <Link className="link" prefetch={false} href="/history">See your history</Link></p>;
  return (
    <div>
      <button type="button" className="btn-quiet" disabled={s === 'busy'} onClick={async () => { set('busy'); set((await send({ kind: 'reading', ...body })) ? 'done' : 'failed'); }}>{s === 'busy' ? 'Saving…' : 'Save to my history'}</button>
      <p className="mt-2 text-[15px] text-soft">Saves the file name, length and cited cases. The document itself stays on your device.</p>
      {s === 'failed' && <p role="alert" className="mt-2 text-other">We could not save that. Try again in a moment.</p>}
    </div>
  );
}
