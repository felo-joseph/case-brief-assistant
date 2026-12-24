'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AnswerView } from '@/components/answer';
import { Problem, post, type Trouble } from '@/components/problem';
import { ASK_KEY } from '@/components/ask-form';
import { send } from '@/components/remember';
import { COMMON, asAnswer, findReady, ready } from '@/lib/answers';
import type { Answer } from '@/lib/answer-shape';

type Shown = { q: string; answer: Answer; saved?: boolean; typed?: string };
export function AskBox({ start, live, note }: { start: string; live: boolean; note: string }) {
  const [q, setQ] = useState(start);
  const [shown, setShown] = useState<Shown | null>(() => { const r = start ? findReady(start) : null; return r ? { q: r.q, answer: asAnswer(r), typed: start } : null; });
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<Trouble | null>(null);
  const [wall, setWall] = useState(Boolean(start) && !shown);
  const router = useRouter();
  const out = useRef<HTMLDivElement>(null);

  async function look(question: string) {
    if (!live) { setShown(null); setWall(true); return; }
    setBusy(true); setBad(null); setShown(null); setWall(false);
    const r = await post<{ answer: Answer; saved: boolean }>('/api/ask', { question }, 'The lookup did not finish. Wait a moment and try again.');
    if ('ok' in r) setShown({ q: question, answer: r.ok.answer, saved: r.ok.saved }); else setBad(r.bad);
    setBusy(false); router.refresh(); // brings the number of questions left up to date
  }
  function open(id: string, typed?: string) {
    const r = ready(id)!;
    setBad(null); setWall(false); setShown({ q: r.q, answer: asAnswer(r), typed });
    void send({ kind: 'ask', id }).then((ok) => { if (ok) setShown((s) => (s?.q === r.q ? { ...s, saved: true } : s)); });
  }
  function ask(question: string) {
    const t = question.trim();
    if (t.length < 3) return;
    const r = findReady(t);
    if (r) open(r.id, t); else if (t.length < 6 || t.length > 300) setBad({ error: 'Ask in one sentence, up to 300 characters.' }); else void look(t);
  }
  // A question typed on the home page is asked once on arrival. A plain link never spends a lookup.
  useEffect(() => {
    let t: string | null = null;
    try { t = sessionStorage.getItem(ASK_KEY); sessionStorage.removeItem(ASK_KEY); } catch { /* storage is off */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    if (t) { setQ(t); ask(t); }
  }, []);
  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); ask(q); out.current?.scrollIntoView({ block: 'nearest' }); }}>
        <label htmlFor="question" className="text-xl font-bold">What do you want to know?</label>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row"><input id="question" name="q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} autoComplete="off" placeholder="How does a bill become a law?" className="field min-h-14 text-lg" /><button className="btn min-h-14 px-8" disabled={busy || !q.trim()}>{busy ? 'Looking…' : 'Ask'}</button></div>
        <p className="mt-3 text-[15px] text-soft">Do not include names, private details or anything about a real client. {note}</p>
      </form>
      <div ref={out} aria-live="polite" className="scroll-mt-28">
        {busy && <p className="mt-8 rounded-2xl bg-(--t) p-6 text-lg"><strong>Searching court, Congress and government sites.</strong> This can take up to 30 seconds.</p>}
        {bad && <div className="mt-8"><Problem p={bad} /></div>}
        {wall && <div className="mt-8 rounded-2xl bg-(--t) p-6"><p className="text-lg"><strong>We do not have a prepared answer for that yet.</strong> {live ? 'We can look it up on official sites.' : 'Looking up new questions is not switched on yet.'}</p>{live && <p className="mt-4"><button type="button" className="btn" onClick={() => look(q.trim())}>Look it up</button></p>}</div>}
        {shown && <article className="mt-8 rounded-2xl border-2 border-line p-6 sm:p-8"><h2 className="mb-5 text-3xl [overflow-wrap:anywhere]">{shown.q}</h2><AnswerView answer={shown.answer} />
          <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">{shown.saved && <span>Saved to <Link className="link" prefetch={false} href="/history">My History</Link>.</span>}{shown.typed && shown.typed.toLowerCase() !== shown.q.toLowerCase() && live && <button type="button" className="btn-quiet px-4" onClick={() => look(shown.typed!)}>Not what I asked. Look it up</button>}</p></article>}
      </div>
      <section className="mt-14"><h2 className="text-3xl">Questions students ask a lot</h2><p className="mt-2 text-soft">These never count toward your limit. Each one links to an official or law school source.</p>
        <ul className="mt-5 grid gap-x-10 border-t border-line sm:grid-cols-2">{COMMON.map((r) => <li key={r.id} className="border-b border-line"><a href={`/ask?q=${encodeURIComponent(r.q)}`} onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); setQ(r.q); open(r.id); out.current?.scrollIntoView({ block: 'start' }); }} className="flex min-h-14 items-center justify-between gap-3 py-2 text-lg font-semibold hover:underline underline-offset-4">{r.q}<span aria-hidden="true" className="text-(--c)">→</span></a></li>)}</ul></section>
    </div>
  );
}
