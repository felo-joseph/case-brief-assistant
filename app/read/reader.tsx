'use client';
import { useMemo, useRef, useState } from 'react';
import { CheckResults, runCheck } from '@/components/check-results';
import { SaveReading, forSaving } from '@/components/remember';
import { findCites } from '@/lib/cite-parse';
import { PdfProblem, countWords, readPdf, type PdfDoc } from '@/lib/pdf';
import type { CheckResult } from '@/lib/check';

const minutes = (w: number) => (w < 120 ? 'under a minute' : `about ${Math.round(w / 238)} min`);

export function Reader() {
  const [doc, setDoc] = useState<(PdfDoc & { name: string }) | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [drag, setDrag] = useState(false);
  const [pasted, setPasted] = useState('');
  const [results, setResults] = useState<CheckResult[] | null>(null);
  const [checking, setChecking] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const cites = useMemo(() => (doc ? findCites(doc.pages.map((p) => p.text).join('\n')).cites : []), [doc]);

  async function open(file?: File) {
    if (!file) return;
    setError(''); setDoc(null); setResults(null); setStatus('Opening…');
    try {
      const d = await readPdf(new Uint8Array(await file.arrayBuffer()), (n, t) => setStatus(`Reading page ${n} of ${t}`));
      setDoc({ ...d, name: file.name });
    } catch (e) { setError(e instanceof PdfProblem ? e.message : 'Something went wrong while reading that file. Try another copy.'); }
    setStatus('');
    if (input.current) input.current.value = '';
  }
  async function check() {
    setChecking(true); setError('');
    try { setResults(await runCheck(cites.slice(0, 80))); } catch (e) { setError((e as Error).message); }
    setChecking(false);
  }
  if (!doc) return (
    <div className="grid gap-x-10 gap-y-8 lg:grid-cols-2">
      <div><div onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); open(e.dataTransfer.files[0]); }}
        className={`rounded-3xl border-3 border-dashed border-(--c) px-6 py-14 text-center ${drag ? 'bg-sun' : 'bg-(--t)'}`}>
        <p className="font-display text-3xl font-extrabold">Drop a PDF here</p>
        <p className="mt-1 text-soft">Up to 150 pages. It is read on your device and never uploaded.</p>
        <input ref={input} id="file" type="file" accept="application/pdf,.pdf" className="sr-only peer" onChange={(e) => open(e.target.files?.[0])} />
        <label htmlFor="file" className="btn mt-5 cursor-pointer peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#ffb703]">Choose a PDF</label>
      </div>
      <p aria-live="polite" className="mt-3 min-h-6 text-soft">{status}</p>
      {error && <p role="alert" className="rounded-lg border-2 border-other bg-[#ffe9e4] p-4">{error}</p>}</div>
      <form onSubmit={(e) => { e.preventDefault(); const w = countWords(pasted); setResults(null); setDoc({ name: 'Pasted text', pages: [{ n: 1, text: pasted, words: w }], words: w, scanned: [] }); }}>
        <label htmlFor="paste" className="font-semibold">Or paste the text</label>
        <textarea id="paste" rows={8} maxLength={600000} value={pasted} onChange={(e) => setPasted(e.target.value)} className="field mt-2 font-body text-[17px]" />
        <button className="btn mt-3" disabled={!pasted.trim()}>Open text</button>
      </form>
    </div>
  );
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-brand pb-4">
        <div className="min-w-0"><h2 className="text-2xl font-semibold [overflow-wrap:anywhere]">{doc.name}</h2><p className="text-soft">{doc.words.toLocaleString('en-US')} words in {doc.pages.length} {doc.pages.length === 1 ? 'page' : 'pages'}, {minutes(doc.words)} to read</p></div>
        <button className="btn-quiet" onClick={() => { setDoc(null); setPasted(''); setResults(null); setError(''); }}>Close and clear</button>
      </div>
      {doc.scanned.length > 0 && <p role="note" className="mt-5 max-w-3xl rounded-lg border-2 border-gold bg-tint p-4">{doc.scanned.length === doc.pages.length ? 'This PDF is made of pictures, so there is no text to read. Try another copy from your library.' : `We found almost no text on ${doc.scanned.length === 1 ? 'page' : 'pages'} ${doc.scanned.slice(0, 15).join(', ')}${doc.scanned.length > 15 ? ' and others' : ''}. They may be scans or blank.`} Reading scanned pages is not available yet.</p>}
      {cites.length > 0 && <section className="mt-6 max-w-3xl"><h3 className="text-xl font-semibold">{cites.length} {cites.length === 1 ? 'case' : 'cases'} cited in this reading</h3>
        {results ? <div className="mt-3"><CheckResults results={results} total={Math.min(cites.length, 80)} next="/read" /></div> : <><p className="mt-1 text-soft">Only the names and citations are sent, not your document.</p><button className="btn mt-3" disabled={checking} onClick={check}>{checking ? 'Checking…' : cites.length > 80 ? 'Check the first 80' : 'Check that they are real'}</button></>}
        {error && <p role="alert" className="mt-3 rounded-lg border-2 border-other bg-[#ffe9e4] p-4">{error}</p>}</section>}
      <div className="mt-6"><SaveReading key={results ? 'checked' : 'plain'} body={{ name: doc.name, words: doc.words, pages: doc.pages.length, total: cites.length, cites: results ? forSaving(results) : [] }} /></div>
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[13rem_minmax(0,1fr)]">
        {doc.pages.length > 1 && <nav aria-label="Pages" className="min-w-0 self-start lg:sticky lg:top-24 lg:max-h-[88vh] lg:overflow-y-auto"><ol className="flex gap-2 overflow-x-auto pb-2 lg:block">{doc.pages.map((p) => <li key={p.n} className="flex-none"><a href={`#page-${p.n}`} className="flex min-h-11 items-center justify-between gap-3 rounded px-3 hover:bg-tint"><span className="font-semibold">Page {p.n}</span><span className="text-sm text-soft">{p.words.toLocaleString('en-US')} words</span></a></li>)}</ol></nav>}
        <div className="grid max-w-[44rem] gap-10">{doc.pages.map((p) => <section key={p.n} id={`page-${p.n}`} aria-label={`Page ${p.n}`}><p className="border-b border-line pb-1 text-sm font-semibold text-soft">Page {p.n}, {p.words.toLocaleString('en-US')} words</p><div className="reading mt-3 grid gap-4 [overflow-wrap:anywhere]">{p.text ? p.text.split(/\n\s*\n/).map((t, i) => <p key={i}>{t}</p>) : <p className="text-soft">No text on this page.</p>}</div></section>)}</div>
      </div>
    </div>
  );
}
