'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { DropBox, PickPdf } from '@/components/drop-box';
import { hold } from '@/components/held';
import { Icon } from '@/components/icons';
import { PrecedentView } from '@/components/precedent-view';
import { PdfProblem, countWords, readPdf } from '@/lib/pdf';
import { JudgePitch, Practice } from '@/components/practice';
import { Problem, type Trouble } from '@/components/problem';
import { pickUp, unfinished, work } from '@/components/run';
import { cut } from '@/lib/clean-text';
import { JUDGE_CHARS, MIN_CHARS, SIDES, type Side } from '@/lib/precedent-limits';
import type { Precedent } from '@/lib/precedent-shape';

type Doc = { name: string; text: string; scanned: number; pages: number };
export function Finder({ who, total, max, note: first, pro }: { who: string; total: string; max: number; note: string; pro: boolean }) {
  const [doc, setDoc] = useState<Doc | null>(null);
  const [pasted, setPasted] = useState('');
  const [side, setSide] = useState<Side | null>(null);
  const [focus, setFocus] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [bad, setBad] = useState<Trouble | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ p: Precedent; saved: boolean; doc?: string } | null>(null);
  const [note, setNote] = useState(first);
  const out = useRef<HTMLDivElement>(null);
  const text = doc ? doc.text : pasted;
  const ready = text.trim().length >= MIN_CHARS && side && !busy;

  async function open(file?: File) {
    if (!file) return;
    setError(''); setDoc(null); setStatus('Opening…');
    try {
      const d = await readPdf(new Uint8Array(await file.arrayBuffer()), (n, t) => setStatus(`Reading page ${n} of ${t}`));
      const words = d.pages.map((p) => p.text).join('\n\n');
      if (words.trim().length < MIN_CHARS) setError('We found almost no text in that PDF. It may be a scan. Try another copy, or paste the text.');
      else setDoc({ name: file.name, text: words, scanned: d.scanned.length, pages: d.pages.length });
    } catch (e) { setError(e instanceof PdfProblem ? e.message : 'Something went wrong while reading that file. Try another copy.'); }
    setStatus('');
  }
  async function find() {
    setBusy(true); setError(''); setBad(null); setResult(null); hold(null);
    requestAnimationFrame(() => out.current?.scrollIntoView({ block: 'nearest' }));
    const sent = cut(text, max);
    const r = await work<{ precedent: Precedent; saved: boolean }>('precedent', '/api/precedent', { text: sent, side, focus }, 'The search did not finish. Wait a moment and try again.');
    if ('ok' in r) { const doc = cut(sent, JUDGE_CHARS); setResult({ p: r.ok.precedent, saved: r.ok.saved, doc }); hold({ who, p: r.ok.precedent, doc }); requestAnimationFrame(() => out.current?.scrollIntoView({ block: 'start' })); } else setBad(r.bad);
    if (r.left) setNote(r.left);
    setBusy(false);
  }
  // The page reloaded before the last search showed up. It is still being saved, so bring it back.
  useEffect(() => {
    const k = unfinished('precedent');
    if (!k) return;
    setBusy(true);
    void pickUp<{ precedent: Precedent }>('precedent', k).then((r) => { if (r) { setResult({ p: r.precedent, saved: true }); hold({ who, p: r.precedent }); } else setBad({ error: 'Your last search did not finish. If nothing is saved in My History, it did not count. Try it again.' }); setBusy(false); });
  }, [who]);
  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); if (ready) void find(); }} className="noprint grid max-w-4xl gap-10">
        <fieldset disabled={busy} className="min-w-0">
          <legend className="text-2xl font-bold">1. Add your case</legend>
          <p className="mt-1 text-soft">A moot court problem, a complaint, a brief, a court opinion, or a few paragraphs you wrote.</p>
          {doc ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-(--t) p-5"><div className="min-w-0"><p className="text-lg font-bold [overflow-wrap:anywhere]">{doc.name}</p><p>{countWords(doc.text).toLocaleString('en-US')} words in {doc.pages} {doc.pages === 1 ? 'page' : 'pages'}{doc.scanned > 0 && `. ${doc.scanned} ${doc.scanned === 1 ? 'page has' : 'pages have'} no text we can read`}</p></div><button type="button" className="btn-quiet" onClick={() => setDoc(null)}>Remove</button></div>
          ) : (
            <div className="mt-4 grid gap-6 lg:grid-cols-2">
              <DropBox onFiles={(f) => void open(f[0])} className="grid content-center rounded-3xl px-6 py-10 text-center">
                <p className="font-display text-2xl font-extrabold">Drop a PDF here</p><p className="mt-1 text-soft">Up to 150 pages</p>
                <p className="mt-4"><PickPdf id="case-file" onFiles={(f) => void open(f[0])}>Choose a PDF</PickPdf></p>
              </DropBox>
              <div><label htmlFor="case-text" className="font-semibold">Or paste/type it...</label><textarea id="case-text" rows={8} maxLength={600000} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder="Who is suing whom, what happened, and what each side wants" className="field mt-2 font-body text-[17px]" /></div>
            </div>
          )}
          <p aria-live="polite" className="text-soft">{status}</p>
          {text.length > max && <p role="note" className="mt-3 rounded-lg bg-[#fbf0d5] p-4">This one is long, so we will read about the first {(Math.round(countWords(text.slice(0, max)) / 1000) * 1000).toLocaleString('en-US')} words. If the argument comes later, paste just that part.{!pro && <> Pro reads twice as much. <Link className="link" prefetch={false} href="/pricing">See Pro</Link></>}</p>}
        </fieldset>
        <fieldset disabled={busy}>
          <legend className="text-2xl font-bold">2. Pick your side</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">{SIDES.map((s) => <label key={s.id} className="flex cursor-pointer gap-3 rounded-xl border-2 border-line p-4 has-checked:border-(--c) has-checked:bg-(--t)"><input type="radio" name="side" value={s.id} checked={side === s.id} onChange={() => setSide(s.id)} className="mt-1 size-5 flex-none accent-(--c)" /><span><span className="block font-bold">{s.label}</span><span className="block text-[15px] text-soft">{s.hint}</span></span></label>)}</div>
          <label htmlFor="focus" className="mt-5 block font-semibold">What point do you most want to win? <span className="font-normal text-soft">Optional</span></label>
          <input id="focus" value={focus} maxLength={300} onChange={(e) => setFocus(e.target.value)} placeholder="The search of the phone was illegal" className="field mt-2" />
        </fieldset>
        <div>
          <p className="max-w-3xl">Avoid including sensitive personal information. Your text is sent out to run the search, and we do not save your document. <Link className="link" prefetch={false} href="/privacy">See how it works</Link></p>
          <p className="mt-5 flex flex-wrap items-center gap-4"><button className="btn min-h-14 px-8 text-lg" disabled={!ready}>{busy ? 'Searching…' : 'Find Precedent'}</button><span className="text-soft">{note}</span></p>
        </div>
      </form>
      <div ref={out} aria-live="polite" className="scroll-mt-28">
        {busy && <p className="mt-8 max-w-4xl rounded-2xl bg-(--t) p-6 text-lg"><strong>Reading your case, then searching {total} decisions.</strong> This usually takes 30 seconds to 2 minutes. You can leave this page open and keep working. The result is also saved in My History.</p>}
        {bad && <div className="mt-8"><Problem p={bad} /></div>}
        {error && <p role="alert" className="mt-8 max-w-4xl rounded-lg border-2 border-other bg-[#fbe9e9] p-4">{error}</p>}
        {result && <article className="mt-10 border-t-2 border-(--c) pt-8"><div className="mb-5 flex flex-wrap items-center justify-between gap-4"><p className="font-bold text-(--c)">Your results</p><a className="btn noprint" href="#judge"><Icon name="practice" size={20} />Mock trial on this case{!pro && <span className="rounded bg-sun px-1.5 text-sm text-ink">Pro</span>}</a></div><PrecedentView p={result.p} /><p className="noprint mt-6 flex flex-wrap items-center gap-4"><button type="button" className="btn-quiet px-5" onClick={() => window.print()}>Print or save as PDF</button>{result.saved && <span>Saved to <Link className="link" prefetch={false} href="/history">My History</Link>. Your document is not.</span>}</p>{pro ? <Practice p={result.p} doc={result.doc} /> : <JudgePitch />}</article>}
      </div>
    </div>
  );
}
