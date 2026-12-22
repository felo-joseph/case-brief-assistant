'use client';
import { useRouter } from 'next/navigation';
export const ASK_KEY = 'ask-now';
/** The box on the home page. Works as a plain form if JavaScript is off. */
export function AskForm() {
  const router = useRouter();
  return (
    <form action="/ask" onSubmit={(e) => {
      const q = String(new FormData(e.currentTarget).get('q') ?? '').trim();
      try { sessionStorage.setItem(ASK_KEY, q); } catch { return; }
      e.preventDefault(); if (q) router.push('/ask');
    }}>
      <label htmlFor="ask-q" className="sr-only">Your legal question</label>
      <div className="flex flex-col gap-3 sm:flex-row"><input id="ask-q" name="q" maxLength={300} required autoComplete="off" placeholder="What is a jury?" className="field min-h-14 text-lg" /><button className="btn min-h-14 px-8">Ask</button></div>
    </form>
  );
}
