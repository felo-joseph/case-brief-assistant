'use client';
import { useActionState, useSyncExternalStore } from 'react';
import { unstable_rethrow } from 'next/navigation';
import type { FormState } from '@/app/auth/actions';
export type Action = (s: FormState, f: FormData) => Promise<FormState>;
/** What to tell someone when a form or a page could not reach us. */
export const lostWords = (e: unknown): string => { const said = (e as Error)?.message ?? ''; return said.startsWith('That was a lot') ? said : 'We could not reach the server. Check your connection and try again.'; };
const never = () => () => {};
/** False while the page is still plain HTML, true once buttons are handled here. Forms work both ways. */
export const useAwake = () => useSyncExternalStore(never, () => true, () => false);
/** useActionState for our forms. If a save cannot reach us, the form says so and keeps what was typed. Without this, one dropped connection takes the whole page away. */
export function useForm(action: Action) {
  const awake = useAwake();
  const calm: Action = async (s, f) => {
    try { return await action(s, f); } catch (e) {
      unstable_rethrow(e); // going to another page also arrives as an error, and that one is fine
      return { ...s, done: undefined, error: lostWords(e) };
    }
  };
  return useActionState(awake ? calm : action, {});
}
