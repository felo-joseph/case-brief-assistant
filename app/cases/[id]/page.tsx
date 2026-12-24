import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OpinionTag, VERB } from '@/components/ui';
import { CopyButton } from '@/components/copy-button';
import { ReportForm } from '@/components/auth-forms';
import { SignUpWall } from '@/components/sign-up-wall';
import { fileCase, report, saveNote } from '@/app/auth/actions';
import { NoteForm } from '@/components/history-parts';
import { RememberCase } from '@/components/remember';
import { Annotate } from '@/components/annotate';
import { BriefBox } from '@/components/brief';
import { BRIEF_ON } from '@/lib/brief';
import { CourseBox } from '@/components/courses';
import { briefFor, coursesFor, marksFor, noteFor } from '@/lib/history';
import { isTop, isWide, reach } from '@/lib/courts';
import { LIMITS } from '@/lib/plans';
import { leftNote, usage } from '@/lib/usage';
import { viewer } from '@/lib/auth';
import { getInfo, getMeta, openCase } from '@/lib/db';
import { OPINION, nice, prettyDate } from '@/lib/marks-view';


type P = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const c = getInfo((await params).id);
  return c ? { title: `${c.name}, ${c.cite}` } : {};
}

function Marked({ text, op, seen }: { text: string; op: number; seen: Set<string> }) {
  return <>{text.split(/(\uE000[^\uE001]*\uE001|\uE002[^\uE003]*\uE003)/).map((t, i) => {
    if (t[0] === '\uE000') {
      const n = t.slice(1, -1);
      const id = seen.has(n) ? undefined : `p${n}`;
      seen.add(n);
      return <span key={i} id={id} data-page={n} data-nomark className="mx-1 rounded bg-tint px-1.5 font-ui text-xs font-semibold text-soft select-none" title={`Page ${n}`}><span className="sr-only">Page </span>{n}</span>;
    }
    if (t[0] === '\uE002') { const n = t.slice(1, -1); return <sup key={i} data-nomark className="font-ui text-xs select-none"><a className="link px-0.5" href={`#n${op}-${n}`} aria-label={`Note ${n}`}>{n}</a></sup>; }
    return t;
  })}</>;
}

export default async function CasePage({ params }: P) {
  const { id } = await params;
  const c = getInfo(id);
  if (!c) notFound();
  const who = await viewer(), wide = isWide(id);
  // A case from the wide library is read from Harvard only for someone who can see it.
  const all = wide && !who.full ? [] : ((await openCase(id)) ?? []);
  const lost = who.full && !all.length;
  // Without an account, none of the opinion text leaves the server.
  const ops = who.full ? all : [];
  const [note, brief, plan, marks, courses] = who.user ? await Promise.all([noteFor(id, who.user.id), briefFor(id, who.user.id), usage(), marksFor(id, who.user.id), coursesFor(id, who.user.id)]) : [null, null, null, null, null];
  const top = isTop(c);
  const seen = new Set<string>();
  const bluebook = `${c.name}, ${c.cite} (${c.year}).`;
  const text = (
    <div data-area="opinion" className="grid gap-16 sm:card sm:px-8 sm:pt-6 sm:pb-10">
      {ops.map((o, i) => { const who = `${OPINION[o.type].label}${o.author ? `, ${nice(o.author)}` : ''}`; return (
        <section key={i} id={`op${i}`} aria-label={who} data-who={who} data-page={o.paras[0]?.page || undefined}>
          {/* Stays in view, so nobody mistakes a dissent for the law. */}
          <div data-nomark className="sticky top-(--head) z-10 flex flex-wrap items-center gap-x-3 gap-y-1 border-t-4 border-b border-b-line bg-white py-2" style={{ borderTopColor: OPINION[o.type].color }}><OpinionTag type={o.type} /><h2 className="text-lg font-semibold sm:text-2xl">{o.type === 'votes' ? (top ? 'Other Justices' : 'Other judges') : nice(o.author) || 'Unsigned'}</h2></div>
          <p data-nomark className="mt-2 text-[15px] text-soft">{OPINION[o.type].note}</p>
          <div className="reading mt-5 grid gap-4 [overflow-wrap:anywhere]">
            {o.paras.map((p, k) => p.gap ? <p key={k} role="note" data-nomark className="rounded-lg border-2 border-gold bg-[#fbf0d5] px-4 py-3 font-ui text-base">{p.text}</p> : p.quote ? <blockquote key={k} className="ml-5 border-l-2 border-line pl-4 text-[1.02rem]"><Marked text={p.text} op={i} seen={seen} /></blockquote> : <p key={k} className={p.centered || p.text.length < 6 ? 'text-center font-semibold' : ''}><Marked text={p.text} op={i} seen={seen} /></p>)}
          </div>
          {o.notes.length > 0 && <details className="mt-8 border-t border-line pt-3"><summary data-nomark className="min-h-11 cursor-pointer py-2 font-semibold">Footnotes ({o.notes.length})</summary><ol className="mt-2 grid gap-3 font-body text-base">{o.notes.map((n, k) => <li key={k} id={`n${i}-${n.label}`} data-foot={n.label} className="grid grid-cols-[2.2rem_minmax(0,1fr)]"><span data-nomark className="font-ui text-sm font-semibold text-soft">{n.label}</span><span className="[overflow-wrap:anywhere]"><Marked text={n.text} op={i} seen={seen} /></span></li>)}</ol></details>}
        </section>
      ); })}
    </div>
  );
  const fold = 'rounded-2xl bg-tint px-4', head = 'min-h-11 cursor-pointer py-2.5 font-semibold';
  const notes = (
    <div className="grid gap-2">
      {note === null ? <p className="text-[15px] text-soft">We could not load your notes. Reload the page in a moment.</p> : <details open={note !== ''} className={fold}><summary className={head}>{note ? 'Your notes on this case' : 'Add notes on this case'}</summary><div className="pb-4"><NoteForm action={saveNote} caseId={id} value={note} /></div></details>}
      {plan?.pro && courses && <details open={courses.mine.length > 0} className={fold}><summary className={head}>{courses.here.length ? `In ${courses.here.join(', ')}` : 'Save to a course'}</summary><div className="pb-4"><CourseBox action={fileCase} caseId={id} name={c.name} courses={courses.here} mine={courses.mine} /></div></details>}
    </div>
  );
  return (
    <article className="flush">
      <div className="dots bg-[#d9ebff]"><div className="wrap py-8 sm:py-10">
      <p className="text-[15px]"><Link className="link" href="/cases">All cases</Link></p>
      <h1 className="mt-3 max-w-[22ch] text-4xl font-extrabold sm:text-5xl">{c.name}</h1>
      {!top && <p className="mt-3 text-lg font-semibold">{c.court}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-semibold"><span>{c.cite}</span><span>Decided {prettyDate(c.date)}</span><span>{c.words.toLocaleString('en-US')} words, about {Math.max(1, Math.round(c.words / 238 / 5) * 5)} minutes</span><CopyButton text={bluebook} label="Copy citation" /></div>
      </div></div>
      <div className="wrap pt-2">

      {c.later.map((l) => (
        <div key={l.by} role="note" className="mt-6 max-w-3xl rounded-lg border-2 border-other bg-[#fbe9e9] p-4">
          <p className="font-bold text-other">{VERB[l.kind]}{l.source === 'table' ? ', in whole or in part,' : ''} by {l.byId ? <Link className="underline underline-offset-4" href={`/cases/${l.byId}`}>{l.by}</Link> : l.by}</p>
          <p className="mt-1 text-[15px]">{l.note ?? (l.kind === 'overruled' ? 'Do not use it as current law without checking what is left of it.' : 'Check the later case before you rely on it.')}{l.source === 'table' && <> Source: <a className="link" href={getMeta('table')}>Congress&apos;s table of overruled decisions</a>.</>}</p>
        </div>
      ))}
      {!c.later.length && <p className="mt-6 max-w-3xl rounded-lg bg-tint px-4 py-3 text-[15px]"><strong>We have not checked everything that happened after this case.</strong> No warning here does not mean it is still good law. Confirm with Westlaw, Lexis or your library.</p>}

      {!top && <p className="mt-4 max-w-3xl rounded-lg bg-tint px-4 py-3 text-[15px]"><strong>Know its reach.</strong> {reach(c)}</p>}

      {!who.full && <div className="mt-8"><SignUpWall title="Read this case free" next={`/cases/${id}`}>An account opens all {c.words.toLocaleString('en-US')} words, a case brief and a place to highlight and take notes. It costs nothing. You can also read the <a className="font-semibold underline underline-offset-4" href={c.url}>original</a> without one.</SignUpWall></div>}
      {who.user && <RememberCase id={id} />}

      {c.summary && <section className="mt-8 max-w-3xl"><h2 className="text-xl font-semibold">The Court&apos;s own one-line summary</h2><p className="reading mt-2">{c.summary}</p></section>}

      </div>
      <div className="mt-8 bg-white pt-6 pb-20 sm:bg-[linear-gradient(#eceefd,#f7f8ff)] sm:pt-8"><div className="wrap">
      <div id="opinion" className="grid gap-6 xl:grid-cols-[11rem_minmax(0,1fr)]">
        <nav aria-label="Opinions in this case" className="noprint self-start xl:sticky xl:top-24">
          <h2 className="text-lg font-semibold">In this case</h2>
          <ol className="mt-2 grid gap-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-1">
            {all.map((o, i) => <li key={i}><a href={who.full ? `#op${i}` : undefined} className="block border-l-4 py-1.5 pl-3 [&[href]]:hover:underline" style={{ borderColor: OPINION[o.type].color }}><span className="block font-semibold">{OPINION[o.type].label}</span><span className="block text-[15px] text-soft">{o.author ? `${nice(o.author)}, ` : ''}{o.words.toLocaleString('en-US')} words</span></a></li>)}
          </ol>
          <p className="mt-4 text-[15px]"><a className="link" href={c.url}>{c.source === 'harvard' ? 'Original at Harvard' : 'Original at the Supreme Court'}</a></p>
        </nav>
        {lost ? <p role="alert" className="max-w-3xl self-start rounded-xl border-2 border-gold bg-[#fbf0d5] p-5 text-lg"><strong>The text did not load.</strong> We read this one from Harvard&apos;s library when you open it, and it did not answer in time. <a className="link" href={`/cases/${id}`}>Try again</a>, or read the <a className="link" href={c.url}>original</a>.</p> : who.user ? <Annotate key={id} caseId={id} start={marks} notes={notes}><div className="mb-6"><BriefBox id={id} start={brief} live={BRIEF_ON} note={plan ? leftNote(plan, 'brief', 'briefs') : ''} /></div>{text}</Annotate> : who.full && text}
      </div>
      <p className="mt-14 max-w-[62ch] text-[15px] text-soft">{c.source === 'harvard' ? "Text from Harvard's Caselaw Access Project, which scanned printed books, so a few letters may be wrong." : "Text taken from the Supreme Court's PDF, so line breaks may be slightly off."} Check quotes against the <a className="link" href={c.url}>original</a> before you hand anything in.</p>
      {who.user && <details className="noprint mt-6 max-w-xl"><summary className="min-h-11 cursor-pointer py-2 font-semibold">Report a mistake on this page</summary><ReportForm action={report} caseId={id} /></details>}
      </div></div>
    </article>
  );
}
