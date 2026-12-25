'use client';
import { useActionState } from 'react';
import { unstable_rethrow } from 'next/navigation';
import { lostWords, useAwake } from './calm';
/** A form with nothing to fill in, such as Remove or Pause. If it cannot reach us it says so under the button and the page stays. */
export function OneButton({ action, className, children }: { action: (f: FormData) => Promise<unknown>; className?: string; children: React.ReactNode }) {
  const awake = useAwake();
  const [bad, go] = useActionState(async (_: string, f: FormData) => { try { await action(f); return ''; } catch (e) { unstable_rethrow(e); return lostWords(e); } }, '');
  return <form action={awake ? go : (action as (f: FormData) => Promise<void>)} className={className}>{children}{bad && <p role="alert" className="mt-2 max-w-[36ch] text-[15px] font-semibold text-other">{bad}</p>}</form>;
}
