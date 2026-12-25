'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { DropBox, PickPdf } from '@/components/drop-box';
import { GuideView } from '@/components/guide-view';
import { Problem, post, type Trouble } from '@/components/problem';
import { pickUp, unfinished, work } from '@/components/run';
import { ANYWHERE, MAX_FILES, MAX_STORY, MIN_STORY, STARTERS, STATES } from '@/lib/guidance-limits';
import type { Guide, Sorted } from '@/lib/guidance-shape';
import { PdfProblem, readPdf } from '@/lib/pdf';

type Doc = { name: string; text: string; pages: number };
export function Desk({ note: atFirst, first = '' }: { note: string; first?: string }) {
  const [story, setStory] = useState(first);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [place, setPlace] = useState('');
  const [sorted, setSorted] = useState<Sorted | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [busy, setBusy] = useState<'' | 'sort' | 'explain'>('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [bad, setBad] = useState<Trouble | null>(null);
  const [result, setResult] = useState<{ guide: Guide; saved: boolean } | null>(null);
  const [note, setNote] = useState(atFirst);
  const out = useRef<HTMLDivElement>(null);
  const all = [story.trim(), ...docs.map((d) => `[Paper they received]\n${d.text}`)].filter(Boolean).join('\n\n');
  const ready = all.length >= MIN_STORY && place && !busy;
  const show = () => requestAnimationFrame(() => out.current?.scrollIntoView({ block: 'start' }));

  async function add(list: File[]) {
    setError('');
    const room = MAX_FILES - docs.length;
    if (list.length > room) setError(`You can add up to ${MAX_FILES} PDFs.`);
    for (const f of list.slice(0, room)) {
      setStatus('Opening…');
      try {
        const d = await readPdf(new Uint8Array(await f.arrayBuffer()), (n, t) => setStatus(`Reading page ${n} of ${t}`));
        const text = d.pages.map((p) => p.text).join('\n\n').trim();
        if (text.length < MIN_STORY) setError('We found almost no text in that PDF. It may be a scan or a photo. Type the main lines instead.');
        else setDocs((was) => [...was, { name: f.name, text, pages: d.pages.length }].slice(0, MAX_FILES));
      } catch (e) { setError(e instanceof PdfProblem ? e.message : 'Something went wrong while reading that file. Try another copy.'); }
    }
    setStatus('');
  }
  async function explain(s: Sorted) {
    setBusy('explain'); setSorted(s);
    const r = await work<{ guide: Guide; saved: boolean }>('guidance', '/api/guidance', { topic: s.topic, place, help: s.help }, 'That did not finish. Wait a moment and try again.');
    if ('ok' in r) { setResult(r.ok); setSorted(null); } else setBad(r.bad);
    if (r.left) setNote(r.left);
    setBusy(''); show();
  }
  // The page reloaded before the last lookup showed up. It is still being saved, so bring it back.
  useEffect(() => {
    const k = unfinished('guidance');
    if (!k) return;
    setBusy('explain');
    void pickUp<{ guide: Guide }>('guidance', k).then((r) => { if (r) setResult({ guide: r.guide, saved: true }); else setBad({ error: 'Your last lookup did not finish. If nothing is saved in My History, it did not count. Try it again.' }); setBusy(''); });
  }, []);
  async function start(said = '') {
    setBusy('sort'); setBad(null); setResult(null); show();
    const r = await post<Sorted>('/api/guidance', { story: all.slice(0, MAX_STORY), place, answers: said }, 'That did not finish. Wait a moment and try again.');
    if ('bad' in r) { setBad(r.bad); setBusy(''); return; }
    if (r.ok.questions.length) { setSorted(r.ok); setAnswers(r.ok.questions.map(() => '')); setBusy(''); show(); } else await explain(r.ok);
  }
  const reply = () => void start((sorted?.questions ?? []).map((q, i) => `${q} ${answers[i]?.trim() || 'Not sure'}`).join('\n'));
  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); if (ready) void start(); }} className="noprint grid max-w-4xl gap-10">
        <fieldset disabled={Boolean(busy)} className="min-w-0"><legend className="text-2xl font-bold">1. Say what is going on</legend>
          <label htmlFor="story" className="mt-1 block text-soft">A few sentences is enough. You can leave out names and account numbers.</label>
          {!story && <p className="mt-3 flex flex-wrap gap-2">{STARTERS.map((s) => <button key={s.id} type="button" onClick={() => { setStory(s.text); document.getElementById('story')?.focus(); }} className="min-h-11 rounded-xl bg-(--t) px-4 font-semibold hover:underline">{s.name}</button>)}</p>}
          <textarea id="story" rows={6} maxLength={MAX_STORY} value={story} onChange={(e) => setStory(e.target.value)} placeholder="I got a summons from a debt collector over an old credit card" className="field mt-3 text-lg" />
          <DropBox onFiles={(f) => void add(f)} className="mt-4 rounded-2xl p-5">
            <p className="flex flex-wrap items-center gap-x-4 gap-y-3"><PickPdf id="papers" multiple disabled={docs.length >= MAX_FILES} onFiles={(f) => void add(f)}>Add papers</PickPdf><span>Got a letter or court papers? Add up to {MAX_FILES} PDFs, or drop them here.</span></p>
            {docs.length > 0 && <ul className="mt-4 grid gap-2">{docs.map((d, i) => <li key={i} className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-2"><span className="min-w-0 [overflow-wrap:anywhere]"><strong>{d.name}</strong>, {d.pages} {d.pages === 1 ? 'page' : 'pages'}</span><button type="button" className="min-h-11 px-2 font-semibold underline underline-offset-4" aria-label={`Remove ${d.name}`} onClick={() => setDocs(docs.filter((_, k) => k !== i))}>Remove</button></li>)}</ul>}
          </DropBox>
          <p aria-live="polite" className="mt-2 text-soft">{status}</p>
          {error && <p role="alert" className="rounded-lg border-2 border-other bg-[#fbe9e9] p-4">{error}</p>}
          {all.length > MAX_STORY && <p role="note" className="rounded-lg bg-[#fbf0d5] p-4">That is a lot of pages, so we will read only the first part. Put the most important paper first.</p>}
        </fieldset>
        <fieldset disabled={Boolean(busy)}><legend className="text-2xl font-bold">2. Pick the state</legend>
          <label htmlFor="place" className="mt-1 block text-soft">Rules and deadlines change from state to state.</label>
          <select id="place" value={place} onChange={(e) => setPlace(e.target.value)} className="field mt-3 max-w-sm text-lg"><option value="" disabled>Choose one</option><option>{ANYWHERE}</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></fieldset>
        <div><p className="flex flex-wrap items-center gap-4"><button className="btn min-h-14 px-8 text-lg" disabled={!ready}>{busy ? 'Working…' : 'Get guidance'}</button><span className="text-soft">{note}</span></p>
          <p className="mt-4 max-w-[62ch] text-soft">You get the general rules and where they come from. They are put together by AI and can be wrong. We do not judge your case, tell you what to do or fill in papers. If a court date or deadline is close, call the clerk or legal aid now.</p></div>
      </form>
      <div ref={out} aria-live="polite" className="scroll-mt-28">
        {busy && <p className="mt-8 max-w-4xl rounded-2xl bg-(--t) p-6 text-lg">{busy === 'sort' ? <strong>Working out what kind of situation this is.</strong> : <><strong>{sorted ? `Looking up the rules for: ${sorted.topic}.` : 'Finishing your last lookup.'}</strong> This can take up to two minutes.</>}</p>}
        {!busy && !bad && sorted && sorted.questions.length > 0 && <form onSubmit={(e) => { e.preventDefault(); reply(); }} className="mt-8 max-w-4xl rounded-3xl bg-(--t) p-6 sm:p-8"><h2 className="text-3xl">A quick question first</h2><p className="mt-2">Your answer changes which rules apply. Leave it blank if you are not sure.</p>
          <div className="mt-5 grid gap-5">{sorted.questions.map((q, i) => <div key={q}><label htmlFor={`q${i}`} className="text-lg font-bold">{q}</label><input id={`q${i}`} maxLength={300} autoComplete="off" value={answers[i] ?? ''} onChange={(e) => setAnswers(answers.map((a, k) => (k === i ? e.target.value : a)))} className="field mt-2" /></div>)}</div>
          <p className="mt-6"><button className="btn min-h-14 px-8 text-lg">Continue</button></p></form>}
        {bad && <div className="mt-8"><Problem p={bad} />{sorted && !sorted.questions.length && <p className="mt-4"><button type="button" className="btn" disabled={Boolean(busy)} onClick={() => { setBad(null); void explain(sorted); }}>Try again</button></p>}</div>}
        {result && <article className="mt-10 border-t-2 border-(--c) pt-8"><GuideView g={result.guide} /><p className="noprint mt-6 max-w-[62ch] rounded-xl bg-(--t) px-5 py-4"><strong>Not quite your situation?</strong> Add a detail above, such as the kind of court or the title on your papers, and try again.</p><p className="noprint mt-6 flex flex-wrap items-center gap-4"><button type="button" className="btn-quiet px-5" onClick={() => window.print()}>Print or save as PDF</button>{result.saved && <span>Saved to <Link className="link" prefetch={false} href="/history">My History</Link>. What you wrote and your papers are not.</span>}</p></article>}
      </div>
    </div>
  );
}
