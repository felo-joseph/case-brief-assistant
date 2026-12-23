'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { Paper } from '@/lib/papers';
import { AUTH_ON } from '@/lib/auth-config';
import { useSignedIn } from '@/lib/signed-in';
import { DropBox, PickPdf } from './drop-box';
import { JoinFirst } from './join-first';

/** On the home page. Finds the citations in a visitor's paper, then hands them to the checker. The reader loads only when someone uses it. */
export function PaperCheck() {
  const [status, setStatus] = useState(''), [error, setError] = useState(''), [paper, setPaper] = useState<Paper | null>(null);
  async function open([f]: File[]) {
    if (!f || status) return;
    setError(''); setPaper(null); setStatus('Opening…');
    try {
      const { handOver, readPaper } = await import('@/lib/papers');
      const p = await readPaper(f, (n, t) => setStatus(`Reading page ${n} of ${t}`));
      if (p.cites.length) { handOver(p); setPaper(p); } else setError('We could not see a case citation in that PDF. A citation looks like this: 393 U.S. 503.');
    } catch (e) { setError((e as { plain?: boolean }).plain ? (e as Error).message : 'Something went wrong while reading that file. Try another copy.'); }
    setStatus('');
  }
  const n = paper?.cites.length ?? 0, member = useSignedIn() || !AUTH_ON;
  if (paper && !member) return <div className="rounded-3xl bg-white p-6 sm:p-8"><JoinFirst title="Your paper is ready to check" next="/check">We found {n} case {n === 1 ? 'citation' : 'citations'} in {paper.name}. Make a free account to see which ones are real. Your list will be waiting inside.</JoinFirst><button type="button" className="mt-2 min-h-11 font-semibold underline underline-offset-4" onClick={() => setPaper(null)}>Pick another PDF</button></div>;
  return (
    <DropBox onFiles={(f) => void open(f)} className="rounded-3xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-5">
        <div className="min-w-0 max-w-[46ch]" aria-live="polite">
          {paper ? <><h3 className="text-2xl font-extrabold">We found {n} case {n === 1 ? 'citation' : 'citations'}</h3><p className="mt-1 [overflow-wrap:anywhere]">In {paper.name}. Next, see which ones are real.</p></>
            : <><h3 className="text-2xl font-extrabold">Drop your paper here</h3><p className="mt-1">We will pull out every case you cite, so you can see which ones are real. The PDF stays on your device.</p></>}
          {status && <p className="mt-2 font-semibold">{status}</p>}
          {error && <p role="alert" className="mt-2 font-semibold text-other">{error}</p>}
        </div>
        {paper ? <p className="flex flex-wrap items-center gap-4"><Link className="btn min-h-14 px-7 text-lg" href="/check">Check {n === 1 ? 'it' : `all ${n}`} free</Link><button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => setPaper(null)}>Pick another</button></p>
          : <p><PickPdf id="home-paper" disabled={Boolean(status)} onFiles={(f) => void open(f)}>Choose a PDF</PickPdf></p>}
      </div>
    </DropBox>
  );
}
/** On the sign-up box. Tells a visitor that the paper they just dropped is not lost. */
export function PaperWaiting() {
  const [name, setName] = useState('');
  useEffect(() => { void import('@/lib/papers').then((m) => { const p = m.waiting(); if (p) setName(`${p.name} is ready, with ${p.cites.length} case ${p.cites.length === 1 ? 'citation' : 'citations'}. It will be waiting for you inside.`); }); }, []);
  return name ? <strong className="mb-3 block [overflow-wrap:anywhere]">{name}</strong> : null;
}
