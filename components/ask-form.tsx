'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MAX_QUESTION } from '@/lib/answer-shape';
import { AUTH_ON } from '@/lib/auth-config';
import { useSignedIn } from '@/lib/signed-in';
import { JoinFirst } from './join-first';
export const ASK_KEY = 'ask-now';
/** The box on the home page. Works as a plain form if JavaScript is off. */
export function AskForm() {
  const router = useRouter(), member = useSignedIn() || !AUTH_ON, [asked, setAsked] = useState('');
  if (asked) return <><JoinFirst title="Make a free account to get your answer" next="/ask">We saved “{asked}” and will answer it as soon as you are in, with sources you can open.</JoinFirst><button type="button" className="mt-2 min-h-11 font-semibold underline underline-offset-4" onClick={() => setAsked('')}>Ask something else</button></>;
  return (
    <form action="/ask" onSubmit={(e) => {
      const q = String(new FormData(e.currentTarget).get('q') ?? '').trim();
      try { sessionStorage.setItem(ASK_KEY, q); } catch { return; }
      e.preventDefault(); if (!q) return; if (member) router.push('/ask'); else setAsked(q);
    }}>
      <label htmlFor="ask-q" className="sr-only">Your legal question</label>
      <div className="flex flex-col gap-3 sm:flex-row"><input id="ask-q" name="q" maxLength={MAX_QUESTION} required autoComplete="off" placeholder="What is a jury?" className="field min-h-14 text-lg" /><button className="btn min-h-14 px-8">Ask</button></div>
    </form>
  );
}
