'use client';
import { useEffect } from 'react';
import { hasSession } from '@/lib/signed-in';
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
