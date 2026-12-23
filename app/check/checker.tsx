'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { CheckResults, runCheck } from '@/components/check-results';
import { forSaving, send } from '@/components/remember';
import { findCites, type OtherCite } from '@/lib/cite-parse';
import type { CheckResult } from '@/lib/check';
import { PdfProblem, countWords, readPdf } from '@/lib/pdf';

const EXAMPLE = `The school may not silence students just because it dislikes the message. Tinker v. Des Moines Independent Community School District, 393 U.S. 503 (1969). See also Smith v. Jones, 347 U.S. 483 (1954). Airlines face the same rule. Varghese v. China Southern Airlines Co., Ltd., 925 F.3d 1339 (11th Cir. 2019). The right was recognized in Roe v. Wade, 410 U.S. 113 (1973).`;
const WHY: Record<OtherCite['why'], string> = { statute: 'statute or regulation', article: 'article', database: 'database number', short: 'no page number' };
const MOST = 80;
type Doc = { name: string; text: string; words: number; pages: number; scanned: number };

export function Checker({ example = false }: { example?: boolean }) {
  const [text, setText] = useState(example ? EXAMPLE : '');
  const [doc, setDoc] = useState<Doc | null>(null);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<CheckResult[] | null>(null);
  const [total, setTotal] = useState(0);
  const [saved, setSaved] = useState(false);
  const [others, setOthers] = useState<OtherCite[]>([]);
  const file = useRef<HTMLInputElement>(null);
  const reset = () => { setError(''); setResults(null); setSaved(false); setOthers([]); };

  async function open(f?: File) {
    if (!f) return;
    reset(); setDoc(null); setStatus('Opening…');
    try {
      const d = await readPdf(new Uint8Array(await f.arrayBuffer()), (n, t) => setStatus(`Reading page ${n} of ${t}`));
      const all = d.pages.map((p) => p.text).join('\n\n');
      if (countWords(all) < 20) setError('We found almost no text in that PDF. It may be a scan. Try another copy, or paste the text.');
      else setDoc({ name: f.name, text: all, words: d.words, pages: d.pages.length, scanned: d.scanned.length });
    } catch (e) { setError(e instanceof PdfProblem ? e.message : 'Something went wrong while reading that file. Try another copy.'); }
    setStatus('');
    if (file.current) file.current.value = '';
  }
  async function go(e: React.FormEvent) {
    e.preventDefault(); reset();
    const found = findCites(doc ? doc.text : text);
    setOthers(found.others);
    if (!found.cites.length) { setError('We could not see a case citation in that. A citation looks like this: Tinker v. Des Moines, 393 U.S. 503 (1969).'); return; }
    setBusy(true); setTotal(found.cites.length);
    try { const r = await runCheck(found.cites.slice(0, MOST)); setResults(r); void send({ kind: 'check', cites: forSaving(r) }).then((ok) => setSaved(ok === true)); }
    catch (err) { setError(err instanceof TypeError ? 'We could not reach the server. Check your connection and try again.' : (err as Error).message); } finally { setBusy(false); }
  }
  return (
    <div className="min-w-0">
      <form onSubmit={go}>
        {doc ? <div className="rounded-2xl bg-(--t) p-5"><p className="text-lg font-bold [overflow-wrap:anywhere]">{doc.name}</p><p className="mt-1">{doc.words.toLocaleString('en-US')} words in {doc.pages} {doc.pages === 1 ? 'page' : 'pages'}, about {Math.max(1, Math.round(doc.words / 238))} {Math.round(doc.words / 238) > 1 ? 'minutes' : 'minute'} to read.{doc.scanned > 0 && ` ${doc.scanned} ${doc.scanned === 1 ? 'page has' : 'pages have'} no text we can read.`}</p><button type="button" className="btn-quiet mt-4" onClick={() => { setDoc(null); reset(); }}>Remove</button></div>
          : <><label htmlFor="text" className="font-semibold">Paste your paragraph or list of cases</label><textarea id="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={300000} rows={7} className="field mt-2 font-body text-[17px]" /></>}
        <p className="mt-2 text-[15px] text-soft">Your writing stays on your device. Only the case names and citations are sent.</p>
        <div className="mt-4 flex flex-wrap gap-3"><button className="btn" disabled={busy || !(doc || text.trim())}>{busy ? 'Checking…' : 'Check these cases'}</button>
          {!doc && <><span><input ref={file} id="check-file" type="file" accept="application/pdf,.pdf" className="peer sr-only" onChange={(e) => void open(e.target.files?.[0])} /><label htmlFor="check-file" className="btn-quiet min-h-12! cursor-pointer px-5 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#d99a1c]">Open a PDF</label></span><button type="button" className="min-h-12 px-2 font-semibold underline underline-offset-4" onClick={() => { setText(EXAMPLE); reset(); }}>Use an example</button></>}</div>
      </form>
      <div aria-live="polite" className="mt-8">
        {status && <p className="text-soft">{status}</p>}
        {busy && <p className="text-soft">Looking through the case books. Lower court cases can take up to 20 seconds.</p>}
        {error && <p role="alert" className="rounded-lg border-2 border-other bg-[#fbe9e9] p-4">{error}</p>}
        {results && total > MOST && <p role="note" className="mb-4 rounded-lg bg-[#fbf0d5] p-4">That has {total} citations. We checked the first {MOST}. Paste the rest on their own.</p>}
        {results && saved && <p className="mb-3 text-soft">Saved to <Link className="link" prefetch={false} href="/history">your history</Link>.</p>}
        {results && <CheckResults results={results} />}
        {!busy && others.length > 0 && <p className="mt-5 text-[15px] text-soft">Not checked, because this tool only covers cases: {others.slice(0, 12).map((o) => `${o.raw} (${WHY[o.why]})`).join(', ')}{others.length > 12 ? ` and ${others.length - 12} more` : ''}.</p>}
      </div>
    </div>
  );
}
