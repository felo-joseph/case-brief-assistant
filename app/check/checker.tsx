'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckResults, runCheck } from '@/components/check-results';
import { DropBox, PickPdf } from '@/components/drop-box';
import { forSaving, send } from '@/components/remember';
import { findCites, type OtherCite } from '@/lib/cite-parse';
import type { CheckResult } from '@/lib/check';
import { pickUp, readPaper, together, type Paper } from '@/lib/papers';
import { PdfProblem } from '@/lib/pdf';
import { MOST_CITES, PAPERS } from '@/lib/plans';

const EXAMPLE = `The school may not silence students just because it dislikes the message. Tinker v. Des Moines Independent Community School District, 393 U.S. 503 (1969). See also Smith v. Jones, 347 U.S. 483 (1954). Airlines face the same rule. Varghese v. China Southern Airlines Co., Ltd., 925 F.3d 1339 (11th Cir. 2019). The right was recognized in Roe v. Wade, 410 U.S. 113 (1973).`;
const WHY: Record<OtherCite['why'], string> = { statute: 'statute or regulation', article: 'article', database: 'database number', short: 'no page number' };
type Done = { list: CheckResult[]; where: Record<string, string[]>; total: number };

export function Checker({ example = false, pro = false }: { example?: boolean; pro?: boolean }) {
  const most = MOST_CITES[pro ? 'pro' : 'free'], room = PAPERS[pro ? 'pro' : 'free'];
  const [text, setText] = useState(example ? EXAMPLE : '');
  const [papers, setPapers] = useState<Paper[]>([]);
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [upsell, setUpsell] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [saved, setSaved] = useState(false);
  const [others, setOthers] = useState<OtherCite[]>([]);
  const reset = () => { setError(''); setUpsell(false); setDone(null); setSaved(false); setOthers([]); };
  // A paper dropped on the home page is waiting here.
  useEffect(() => { const p = pickUp(); if (p) setPapers([p]); }, []);

  async function open(files: File[]) {
    if (!files.length || status || busy) return;
    reset();
    // With one PDF allowed, a new one takes the old one's place.
    const had = room === 1 ? [] : papers, free = room - had.length, bad: string[] = [], good: Paper[] = [];
    for (const f of files.slice(0, free)) {
      setStatus(`Opening ${f.name}`);
      try { good.push(await readPaper(f, (n, t) => setStatus(`${f.name}: reading page ${n} of ${t}`))); }
      catch (e) { bad.push(`${files.length > 1 ? `${f.name}: ` : ''}${e instanceof PdfProblem ? e.message : 'Something went wrong while reading that file. Try another copy.'}`); }
    }
    if (good.length) setPapers([...had, ...good]);
    if (files.length > free) { if (pro) bad.push(`You can check up to ${room} PDFs at a time.`); else setUpsell(true); }
    setError(bad.join(' ')); setStatus('');
  }
  async function go(e: React.FormEvent) {
    e.preventDefault(); if (busy) return; reset();
    const found = together(papers.length ? papers : [{ name: '', ...findCites(text) }]);
    setOthers(found.others);
    if (!found.cites.length) { setError('We could not see a case citation in that. A citation looks like this: Tinker v. Des Moines, 393 U.S. 503 (1969).'); return; }
    const where = papers.length > 1 ? found.where : {}, total = found.cites.length;
    setBusy(true);
    const { list, problem } = await runCheck(found.cites.slice(0, most), (part) => setDone({ list: part, where, total }));
    if (problem) setError(list.length ? `${problem} The ones above are done. Check again to finish the rest.` : problem);
    if (list.length) void send({ kind: 'check', cites: forSaving(list) }).then((ok) => setSaved(ok === true));
    setBusy(false);
  }
  const goal = Math.min(done?.total ?? 0, most);
  return (
    <div className="min-w-0">
      <form onSubmit={go}>
        <DropBox onFiles={(f) => void open(f)} className="rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
            <div><p className="font-display text-2xl font-extrabold">{room > 1 ? `Drop up to ${room} PDFs here` : 'Drop your paper here'}</p><p className="mt-1 text-soft">Your writing stays on your device. Only the case names and citations are sent.</p></div>
            {(room === 1 || papers.length < room) && <PickPdf id="check-file" multiple={room > 1} disabled={busy || Boolean(status)} onFiles={(f) => void open(f)}>{papers.length ? (room > 1 ? 'Add another' : 'Pick another') : 'Choose a PDF'}</PickPdf>}
          </div>
          {papers.length > 0 && <ul className="mt-5 grid gap-2">{papers.map((p, i) => <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-2"><span className="min-w-0 [overflow-wrap:anywhere]"><strong>{p.name}</strong>, {p.cites.length} case {p.cites.length === 1 ? 'citation' : 'citations'} in {p.pages} {p.pages === 1 ? 'page' : 'pages'}{p.scanned > 0 && `. ${p.scanned} ${p.scanned === 1 ? 'page has' : 'pages have'} no text we can read`}</span><button type="button" disabled={busy} className="min-h-11 px-2 font-semibold underline underline-offset-4" aria-label={`Remove ${p.name}`} onClick={() => { setPapers(papers.filter((_, k) => k !== i)); reset(); }}>Remove</button></li>)}</ul>}
          <p aria-live="polite" className="font-semibold [overflow-wrap:anywhere] not-empty:mt-3">{status}</p>
        </DropBox>
        {!papers.length && <><label htmlFor="text" className="mt-6 block font-semibold">Or paste a paragraph or a list of cases</label><textarea id="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={300000} rows={6} className="field mt-2 font-body text-[17px]" /></>}
        <div className="mt-4 flex flex-wrap gap-3"><button className="btn min-h-12" disabled={busy || Boolean(status) || !(papers.length || text.trim())}>{busy ? 'Checking…' : 'Check these cases'}</button>
          {!papers.length && <button type="button" className="min-h-12 px-2 font-semibold underline underline-offset-4" onClick={() => { setText(EXAMPLE); reset(); }}>Use an example</button>}</div>
      </form>
      <div aria-live="polite" className="mt-8">
        {upsell && <p role="note" className="mb-4 rounded-lg bg-[#fbf0d5] p-4">Free checks one PDF at a time, as often as you like, so we used only the first one. Pro checks {PAPERS.pro} at once. <Link className="link" prefetch={false} href="/pricing">See Pro</Link></p>}
        {done && done.total > most && <p role="note" className="mb-4 rounded-lg bg-[#fbf0d5] p-4">That has {done.total} citations. We check the first {most}. Paste the rest on their own.</p>}
        {done && saved && <p className="mb-3 text-soft">Saved to <Link className="link" prefetch={false} href="/history">your history</Link>.</p>}
        {done && <CheckResults results={done.list} where={done.where} />}
        {busy && <p className="mt-4 text-soft">{done ? `Checked ${done.list.length} of ${goal}. Still looking.` : 'Looking through the case books. Lower court cases can take up to 20 seconds.'}</p>}
        {error && <p role="alert" className="mt-4 rounded-lg border-2 border-other bg-[#fbe9e9] p-4 [overflow-wrap:anywhere]">{error}</p>}
        {!busy && others.length > 0 && <p className="mt-5 text-[15px] text-soft">Not checked, because this tool only covers cases: {others.slice(0, 12).map((o) => `${o.raw} (${WHY[o.why]})`).join(', ')}{others.length > 12 ? ` and ${others.length - 12} more` : ''}.</p>}
      </div>
    </div>
  );
}
