import Link from 'next/link';
import { site } from '@/lib/answer-shape';
import { ANYWHERE, oldEdition } from '@/lib/guidance-limits';
import type { Guide, Help, Line } from '@/lib/guidance-shape';
import { courtSite } from '@/lib/guidance-sites';

const A = ({ href, children }: { href: string; children: React.ReactNode }) => <a className="font-semibold underline underline-offset-4" href={href} target="_blank" rel="noreferrer">{children}</a>;
const HELP: Record<Help, React.ReactNode> = {
  danger: <><strong>If anyone is in danger now, call 911.</strong> The <A href="https://www.thehotline.org/">National Domestic Violence Hotline</A> is 1-800-799-7233, and you can call or text 988 in a crisis. Both are free and open all day.</>,
  criminal: <><strong>In a criminal case, talk to a lawyer before you talk to police.</strong> If you cannot afford one, ask the court for a public defender.</>,
  housing: <><strong>If you could lose your home, reach out early.</strong> A housing counselor approved by HUD, the federal housing agency, can explain your options at <A href="tel:+18005694287">800-569-4287</A>. Being told to leave is not always the same as a court order, so ask the court clerk what has been filed.</>,
  immigration: <><strong>This can affect immigration status,</strong> so check with an immigration lawyer first. The Justice Department keeps a <A href="https://www.justice.gov/eoir/list-pro-bono-legal-service-providers">list of free ones</A>.</>,
};
function Part({ title, lines, id, ordered, className = '' }: { title: string; lines: Line[]; id: string; ordered?: boolean; className?: string }) {
  if (!lines.length) return null;
  const List = ordered ? 'ol' : 'ul';
  return (
    <section className={className}>
      <h3 className="text-2xl font-bold">{title}</h3>
      <List className="mt-3 grid max-w-[66ch] gap-3 text-lg">{lines.map((l, i) => <li key={i} className="grid grid-cols-[2.2rem_minmax(0,1fr)] [overflow-wrap:anywhere]">{ordered ? <span className="grid size-7 place-items-center rounded-full bg-[#5f3a86] text-sm font-bold text-white">{i + 1}</span> : <span aria-hidden="true" className="mt-[.65rem] ml-1 size-2 rounded-full bg-current" />}<span>{l.text}{l.refs.map((r) => <sup key={r}><a href={`#${id}-${r + 1}`} className="ml-1 rounded bg-[#ece4f5] px-1.5 font-bold text-ink no-underline" aria-label={`Source ${r + 1}`}>{r + 1}</a></sup>)}{l.check && <span className="mt-1 block text-[15px] font-semibold">Confirm this number before you rely on it. The part of the source we can quote does not show it.</span>}</span></li>)}</List>
    </section>
  );
}
/** Plain text and links only, because parts of it come from other websites. */
export function GuideView({ g, id = 'g', sample = false }: { g: Guide; id?: string; sample?: boolean }) {
  const old = g.deadlines.some((l) => l.refs.some((r) => oldEdition(g.sources[r]?.url ?? '')));
  return (
    <div>
      <p className="font-bold text-[#5f3a86]">{g.place === ANYWHERE ? 'General rules' : `General rules in ${g.place}`}{g.on && <span className="font-normal text-soft">, looked up {new Date(`${g.on}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>}</p>
      <h2 className="mt-1 max-w-[30ch] text-3xl [overflow-wrap:anywhere]">{g.topic}</h2>
      {g.help.map((h) => <p key={h} role="note" className="mt-5 max-w-3xl rounded-xl border-2 border-other bg-[#fbe9e9] p-4">{HELP[h]}</p>)}
      <div className="mt-5 grid max-w-[62ch] gap-3 text-lg">{g.overview.map((l, i) => <p key={i} className="[overflow-wrap:anywhere]">{l.text}{l.refs.map((r) => <sup key={r}><a href={`#${id}-${r + 1}`} className="ml-1 rounded bg-[#ece4f5] px-1.5 font-bold no-underline" aria-label={`Source ${r + 1}`}>{r + 1}</a></sup>)}</p>)}</div>
      <div className="mt-7 max-w-3xl rounded-2xl bg-[#fbf0d5] p-5 sm:p-6">
        <Part title="Deadlines" lines={g.deadlines} id={id} />
        {!g.deadlines.length && <><h3 className="text-2xl font-bold">Deadlines</h3><p className="mt-2 text-lg">We could not confirm a time limit for this, so we left it out. There may still be one, and it can be short.</p></>}
        {old && <p role="note" className="mt-4 border-t border-ink/15 pt-4"><strong>Check these against the current law.</strong> At least one comes from an older copy, marked in the sources below.</p>}
        <p className="mt-4 border-t border-ink/15 pt-4"><strong>The date on the papers comes first.</strong> If the papers give a deadline or a court date, that is the one to follow. If you are not sure, ask the court clerk.</p>
      </div>
      <Part title="How it usually goes" lines={g.steps} id={id} ordered className="mt-9" />
      <Part title="What courts look at" lines={g.matters} id={id} className="mt-9" />
      <Part title="Laws behind this" lines={g.laws} id={id} className="mt-9" />
      <Part title="Questions to bring to a lawyer or the clerk" lines={g.ask} id={id} className="mt-9" />
      <section className="mt-9 max-w-3xl rounded-2xl bg-[#ece4f5] p-5 sm:p-6"><h3 className="text-2xl font-bold">Free and low-cost help</h3>
        {courtSite(g.place) && <p className="mt-2"><A href={courtSite(g.place)!}>{g.place}&apos;s official court website</A> has the court&apos;s own contacts. The clerk can confirm a deadline and tell you which forms exist.</p>}
        <p className="mt-2"><A href="https://www.usa.gov/legal-aid">USA.gov</A> and <A href="https://www.lawhelp.org/">LawHelp.org</A> list legal aid near you. If you do not qualify, your state or county bar association can refer you to a lawyer, often with a low-cost first meeting.</p></section>
      <h3 className="mt-9 text-lg font-bold">Sources</h3>
      <ol className="mt-2 grid max-w-[68ch] gap-4">{g.sources.map((s, i) => <li key={i} id={`${id}-${i + 1}`} className="grid grid-cols-[2rem_minmax(0,1fr)] [overflow-wrap:anywhere]"><span className="font-bold">{i + 1}</span><div><a className="link font-semibold" href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <span className="text-[15px] text-soft">{site(s.url)}</span>{oldEdition(s.url) && <p className="mt-1 w-fit rounded bg-[#fbf0d5] px-2 py-0.5 text-[15px] font-semibold">{oldEdition(s.url)} copy of this law. It may have changed.</p>}{s.quote && <p className="mt-1 border-l-4 border-line pl-3 font-body">“{s.quote}”</p>}</div></li>)}</ol>
      <p className="mt-6 max-w-[62ch] text-[15px] text-soft">{sample ? 'We prepared this sample with help from AI and checked each quote against the page it links to. A lawyer has not reviewed it.' : 'AI wrote this from the pages above, and nobody has reviewed it. A point with no number has no direct source.'} It is general information, and a licensed lawyer can tell you how it applies to you. <Link className="link" prefetch={false} href="/terms">Terms</Link></p>
    </div>
  );
}
