'use client';
import { useEffect } from 'react';
import { lostWords } from '@/components/calm';
/** Shown if a page breaks. The rest of the site keeps working around it. */
export default function Broken({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  const said = error instanceof Error ? error.message : '', lost = /^That was a lot|fetch|network|load failed/i.test(said);
  return <div className="wrap py-20"><h1 className="text-4xl font-extrabold">Something went wrong on this page</h1><p className="mt-4 max-w-[56ch] text-lg">{lost ? lostWords(error) : 'It is our fault, not yours.'} Anything that finished is saved in My History.</p><p className="mt-6 flex flex-wrap gap-3"><button type="button" className="btn" onClick={() => retry()}>Try again</button><a className="btn-quiet px-5" href="/history">Open My History</a></p></div>;
}
