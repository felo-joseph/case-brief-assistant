'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import { Icon } from './icons';
import { Problem, post, type Trouble } from './problem';
import { send } from './remember';
import { JUDGE_CHARS } from '@/lib/precedent-limits';
import type { Feedback, JudgeQuestion, Practice as Round, Turn } from '@/lib/practice-shape';
import type { Precedent } from '@/lib/precedent-shape';

const MARK: Record<Feedback['mark'], [string, string]> = { strong: ['Strong answer', '#0b7a43'], close: ['Almost there', '#9a5b00'], weak: ['Needs work', '#a02a24'] };
function Notes({ f }: { f: Feedback }) {
  return <div className="mt-4 grid gap-2"><p className="text-xl font-bold" style={{ color: MARK[f.mark][1] }}>{MARK[f.mark][0]}</p>{([['What worked', f.good], ['The judge would push back', f.push], ['Make it stronger', f.better]] as const).map(([k, v]) => v && <p key={k}><strong>{k}:</strong> {v}</p>)}</div>;
}
export function RoundView({ r }: { r: Round }) {
  return <ol className="grid gap-6">{r.turns.map((t, i) => <li key={i} className="border-l-4 border-line pl-4 [overflow-wrap:anywhere]"><p className="text-lg font-semibold">{t.q}</p><p className="mt-2 whitespace-pre-line"><strong>You said:</strong> {t.answer}</p><Notes f={t.feedback} /></li>)}</ol>;
}
const Bench = ({ innerRef, title, children }: { innerRef?: React.Ref<HTMLElement>; title: string; children: React.ReactNode }) => <section ref={innerRef} id="judge" aria-label="Practice with a judge" className="noprint mt-12 max-w-4xl scroll-mt-28 rounded-3xl bg-[#14174f] p-6 text-white sm:p-9"><h3 className="flex items-center gap-3 text-3xl font-semibold"><span className="text-sun"><Icon name="practice" size={34} /></span>{title}</h3>{children}</section>;
/** What someone without Pro sees under their results. */
export const JudgePitch = () => <Bench title="Now argue it in front of a judge"><p className="mt-3 max-w-[60ch] text-lg">With Pro, an AI judge asks you five hard questions about this case, using your own facts and the cases above. You get notes after each answer.</p><p className="mt-5"><Link prefetch={false} className="btn-sun" href="/pricing">See what Pro includes</Link></p></Bench>;
/** A practice bench. The judge asks about the student's own facts and the cases found, and each answer gets notes.
 *  `doc` is what they added for the search. It is only here right after a search, because we never save it. */
export function Practice({ p, doc }: { p: Precedent; doc?: string }) {
  const [qs, setQs] = useState<JudgeQuestion[] | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [last, setLast] = useState<Turn | null>(null);
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);
  const [bad, setBad] = useState<Trouble | null>(null);
  const [saved, setSaved] = useState(false);
  const top = useRef<HTMLElement>(null);
  const at = last ? turns.length - 1 : turns.length;
  const over = qs !== null && turns.length === qs.length && !last;

  async function begin() {
    setBusy(true); setBad(null); setSaved(false);
    const r = await post<{ questions: JudgeQuestion[] }>('/api/practice', { precedent: p, doc }, 'The judge did not answer. Try again in a moment.');
    if ('ok' in r) { setTurns([]); setLast(null); setAnswer(''); setQs(r.ok.questions); } else setBad(r.bad);
    setBusy(false);
  }
  async function reply(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setBad(null);
    const q = qs![at].q;
    const r = await post<{ feedback: Feedback }>('/api/practice', { precedent: p, question: q, answer }, 'The judge did not answer. Try again in a moment.');
    if ('ok' in r) { const t = { q, answer: answer.trim(), feedback: r.ok.feedback }; setTurns([...turns, t]); setLast(t); setAnswer(''); } else setBad(r.bad);
    setBusy(false);
  }
  function finish(all: Turn[]) { setLast(null); setQs((x) => x!.slice(0, all.length)); void send({ kind: 'practice', question: p.question, turns: all }).then((ok) => setSaved(ok === true)); requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' })); }
  return (
    <Bench innerRef={top} title="Mock trial on this case">
      {!qs && <><p className="mt-3 max-w-[60ch] text-lg">{doc ? `An AI judge reads ${doc.length > JUDGE_CHARS - 2 ? 'the first 20,000 words of ' : ''}what you added` : 'An AI judge goes over your facts'} and the cases for and against you, then asks you five hard questions. You get notes after each answer.</p>{p.facts && p.facts.length > 0 && <details className="mt-4 max-w-[68ch]"><summary className="min-h-11 cursor-pointer py-2 font-semibold">What the judge knows about your case</summary><ul className="mt-1 grid list-disc gap-1.5 pl-6 [overflow-wrap:anywhere]">{p.facts.map((f) => <li key={f}>{f}</li>)}</ul></details>}<button type="button" className="btn-sun mt-5" disabled={busy} onClick={begin}>{busy ? 'The judge is reading…' : 'Start the mock trial'}</button></>}
      {qs && !over && <div className="mt-6 rounded-2xl bg-white p-5 text-ink sm:p-7">
        <p className="font-bold text-soft">Question {at + 1} of {qs.length}</p>
        <p className="mt-2 font-body text-2xl leading-snug font-semibold [overflow-wrap:anywhere]" aria-live="polite">{qs[at].q}</p>
        {last ? <><p className="mt-4 whitespace-pre-line [overflow-wrap:anywhere]"><strong>You said:</strong> {last.answer}</p><div aria-live="polite"><Notes f={last.feedback} /></div><button type="button" className="btn mt-6" onClick={() => (turns.length === qs.length ? finish(turns) : setLast(null))}>{turns.length === qs.length ? 'See the whole round' : 'Next question'}</button></>
          : <form onSubmit={reply} className="mt-5"><label htmlFor="judge-answer" className="font-semibold">Your answer</label><textarea id="judge-answer" rows={5} maxLength={1500} value={answer} disabled={busy} onChange={(e) => setAnswer(e.target.value)} placeholder="Answer the question first, then give your reason" className="field mt-2" /><p className="mt-4 flex flex-wrap items-center gap-4"><button className="btn" disabled={busy || answer.trim().length < 20}>{busy ? 'The judge is thinking…' : 'Answer the judge'}</button>{turns.length > 0 && !busy && <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => finish(turns)}>End the round here</button>}</p></form>}
      </div>}
      {qs && over && <div className="mt-6 rounded-2xl bg-white p-5 text-ink sm:p-7"><p className="mb-5 text-xl font-bold">That is the round. {turns.filter((t) => t.feedback.mark === 'strong').length} of {turns.length} answers were strong.{saved && <span className="font-normal"> It is saved in My History.</span>}</p><RoundView r={{ question: p.question, turns }} /><button type="button" className="btn mt-7" disabled={busy} onClick={begin}>{busy ? 'The judge is reading…' : 'Try another round'}</button></div>}
      <div aria-live="polite">{bad && <div className="mt-5 text-ink"><Problem p={bad} /></div>}</div>
      <p className="mt-5 text-[15px] text-white/80">The judge is AI and can be wrong. {doc && 'What you added is sent to Claude again for the questions, and we still do not save it. '}Your answers are sent to Claude too, so leave out anything confidential. Use this to practice, and follow your school&apos;s rules.</p>
    </Bench>
  );
}
