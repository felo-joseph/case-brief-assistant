import Link from 'next/link';
import { Flips } from './flip/flips';
import { CheckedQuote } from '@/components/checked-quote';
import { Hero } from '@/components/hero';
import { Icon } from '@/components/icons';
import { CaseLine, SearchBox, Steps, toolVars } from '@/components/ui';
import { PREVIEW_CITES } from '@/lib/access';
import { AUTH_ON } from '@/lib/auth-config';
import { countCases, countCites, getMany } from '@/lib/db';
import { COLLECTIONS } from '@/lib/collections';
import { BOTH_SIDES, FLIP } from '@/lib/samples';
import { TOOLS, tool, type ToolId } from '@/lib/tools';
import report from '@/data/check.json';

const QUESTIONS = [
  ['Is it really free?', 'Yes. There is nothing to buy and we never ask for a card.'],
  ['Do I need an account?', AUTH_ON ? `Not to look around. Without one you can search every case, read the opening of each, see both samples in full and check ${PREVIEW_CITES} citations at a time. A free account opens everything.` : 'No. Every tool is open right now. We plan to add free accounts, which will open the full version of each tool.'],
  ['How do you know the cases are right?', `We compared all ${report.cases} cases in the library with the Supreme Court Database, a separate record kept by scholars. We fixed what did not match. Our scans can still have small typing errors, so check a quote against the original before you use it.`],
  ['Who is it for?', 'Undergraduates thinking about law school, and law students. If a class asks you to read cases, it should help.'],
  ['Does it use AI?', 'Not while you use it. The samples in Both sides and Flip the facts were drafted with help from an AI tool, and their quotes are matched word for word to our copy of the case. If we add live AI answers, they will be labeled and every quote will be checked against the case first.'],
  ['What happens to my PDF or paper?', 'It is read in your browser and is not uploaded or saved. When you check citations, only the case names and citations are sent.'],
  ['Can I trust a case marked Found?', 'Found means a case with that name starts at that page. It does not mean the case supports your point, so open it and read. It also does not mean the case is still good law.'],
  ['Will my professor be okay with this?', 'Rules differ by school and by class. Check your academic integrity policy, and ask your professor if you are not sure.'],
];
const COLORS = [['#00796b', '#d9f3ee'], ['#1d5fd0', '#dfeaff'], ['#bf3420', '#ffe3dc'], ['#8a5a00', '#fff0c2'], ['#7a3fb0', '#efe2fb'], ['#00796b', '#d9f3ee']];

function Side({ label, color, quote, where }: { label: string; color: string; quote: string; where: string }) {
  return <figure className="flex flex-1 flex-col"><p className="self-start rounded-lg px-3 py-1 font-bold text-white" style={{ background: color }}>{label}</p><blockquote className="my-4 font-body text-lg leading-relaxed sm:text-xl">“{quote}”</blockquote><figcaption className="mt-auto text-[15px] text-soft"><Link className="link" href="/cases/us-594-180">Mahanoy v. B. L.</Link>, {where}</figcaption></figure>;
}
function Feature({ id, title, demo, cta, href, swap }: { id: ToolId; title: string; demo: React.ReactNode; cta: string; href?: string; swap?: boolean }) {
  const t = tool(id);
  return (
    <section className="rounded-3xl bg-(--t) p-6 sm:p-10" style={toolVars(t)} aria-label={t.name}>
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div className={swap ? 'lg:order-2' : ''}>
          <p className="flex flex-wrap items-center gap-3 text-lg font-bold text-(--c)"><span className="grid size-12 place-items-center rounded-xl bg-(--c) text-white"><Icon name={id} size={28} /></span>{t.name}{t.sample && <span className="rounded-lg border-2 border-(--c) px-2 text-[15px]">Sample for now</span>}</p>
          <h3 className="mt-5 text-3xl font-extrabold sm:text-4xl">{title}</h3>
          <p className="mt-3 max-w-[50ch] text-lg">{t.what}</p>
          <p className="mt-3 max-w-[50ch]"><strong>Good for when:</strong> {t.when[0].toLowerCase() + t.when.slice(1)}</p>
          <p className="mt-6"><Link className="btn" href={href ?? t.href}>{cta}<Icon name="arrow" size={20} /></Link></p>
        </div>
        <div className="rounded-2xl bg-white p-5 sm:p-7">{demo}</div>
      </div>
      <div className="mt-8 border-t border-ink/15 pt-6"><Steps id={id} /></div>
    </section>
  );
}

const STAMPS = [
  ['Found', '#0b7a43', 'Tinker v. Des Moines, 393 U.S. 503', 'A real case starts on that page.'],
  ["Doesn't match", '#9a5b00', 'Smith v. Jones, 347 U.S. 483', 'That page is Brown v. Board of Education.'],
  ["Doesn't match", '#9a5b00', 'Varghese v. China Southern Airlines, 925 F.3d 1339', 'An AI tool made this case up. Lawyers cited it in court.'],
];
const PAGES = [310, 455, 420, 480, 265, 390];

export default function Home() {
  const n = countCases();
  return (
    <div className="flush">
      <Hero
        court={<Side label="The Court said" color="#00796b" quote="Third, the school itself has an interest in protecting a student's unpopular expression, especially when the expression takes place off campus." where="page 190" />}
        other={<Side label="The dissent said" color="#bf3420" quote="it was well settled that they still could discipline students for off-campus speech or conduct that had a proximate tendency to harm the school environment." where="page 212" />}
      >
        <h1 className="text-[2.6rem] font-extrabold sm:text-6xl">Every case has two sides. Know both before class.</h1>
        <p className="mt-5 max-w-[46ch] text-xl">Read real Supreme Court cases, catch fake citations and practice your arguments. Free for pre-law and law students.</p>
        <div className="mt-7 max-w-xl text-ink [&_.btn]:bg-sun [&_.btn]:text-ink"><SearchBox big /></div>
        <p className="mt-3">Try <Link className="font-semibold underline underline-offset-4" href="/cases?q=Tinker">Tinker</Link>, <Link className="font-semibold underline underline-offset-4" href="/cases?q=410+U.S.+113">410 U.S. 113</Link> or <Link className="font-semibold underline underline-offset-4" href="/cases?q=cell+phone+search+warrant">cell phone search warrant</Link></p>
      </Hero>

      <section className="wrap py-14 sm:py-20">
        <h2 className="text-4xl font-extrabold sm:text-5xl">Pick what you need help with</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {TOOLS.map((t, i) => (
            <li key={t.id} className={i < 2 ? 'lg:col-span-3' : `lg:col-span-2 ${i === 4 ? 'sm:col-span-2' : ''}`} style={toolVars(t)}>
              <Link href={t.href} className={`group flex h-full flex-col rounded-3xl p-6 transition-transform hover:-translate-y-1 ${t.id === 'read' ? 'bg-sun text-ink' : 'bg-(--c) text-white'}`}>
                <span className="flex items-center justify-between"><Icon name={t.id} size={44} />{t.sample && <span className="rounded-lg bg-white px-2 text-[15px] font-bold text-(--c)">Sample for now</span>}</span>
                <span className="mt-8 text-2xl font-extrabold">{t.name}</span>
                <span className="mt-1 mb-5 text-lg leading-snug">{t.what}</span>
                <span className="mt-auto inline-flex items-center gap-2 font-bold group-hover:underline underline-offset-4">Open {t.name.replace('?', '')}<Icon name="arrow" size={20} /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-sun">
        <div className="wrap grid items-center gap-10 py-14 lg:grid-cols-[1.2fr_1fr]">
          <div><h2 className="text-4xl font-extrabold sm:text-5xl">AI tools can make up cases that sound real.</h2><p className="mt-4 max-w-[52ch] text-lg">In 2023, a federal judge in New York fined two lawyers and their firm $5,000 after they filed a brief with cases ChatGPT had invented. The case is <a className="font-semibold underline underline-offset-4" href="https://www.reedsmith.com/our-insights/blogs/viewpoints/102ilzz/chatgpt-artificial-intelligence-tool-generates-fake-opinions/">Mata v. Avianca</a>. Check yours before you turn anything in.</p></div>
          <dl className="grid gap-5 sm:grid-cols-3 lg:grid-cols-1">
            {[[n.toLocaleString('en-US'), 'Supreme Court cases to read in full'], [`${(Math.floor(countCites() / 1000) * 1000).toLocaleString('en-US')}+`, 'Supreme Court citations we can look up'], ['0', 'PDFs uploaded. They stay on your device']].map(([a, b]) => <div key={b} className="flex flex-col-reverse justify-end border-t-2 border-ink pt-3 lg:grid lg:grid-cols-[14rem_1fr] lg:items-center"><dt className="font-semibold">{b}</dt><dd className="font-display text-4xl font-extrabold lg:order-first sm:text-5xl">{a}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="wrap grid gap-6 py-14 sm:py-20">
        <div className="mb-4"><h2 className="text-4xl font-extrabold sm:text-5xl">See how each one works</h2><p className="mt-3 max-w-[60ch] text-lg text-soft">A small example of each tool, so you know what to expect.</p></div>
        <Feature id="check" title="Find the fake case before your professor does" cta="Try this example" href="/check?example=1" demo={
          <ul className="grid gap-5">{STAMPS.map(([s, c, name, why]) => <li key={name}><span className="stamp" style={{ color: c }}>{s}</span><p className="mt-2 font-body text-lg leading-snug font-semibold">{name}</p><p className="text-soft">{why}</p></li>)}</ul>} />
        <Feature id="read" title="Know how long tonight's reading will take" cta="Open a PDF" swap demo={
          <div><p className="text-xl font-bold">Your reading, page by page</p><p className="text-soft">Example: {PAGES.reduce((a, b) => a + b).toLocaleString('en-US')} words, about {Math.round(PAGES.reduce((a, b) => a + b) / 238)} minutes</p><ol className="mt-5 grid gap-2.5">{PAGES.map((w, i) => <li key={i} className="grid grid-cols-[4rem_minmax(0,1fr)_5.5rem] items-center gap-3"><span className="font-semibold">Page {i + 1}</span><span className="h-6 rounded-md bg-sun" style={{ width: `${(w / 480) * 100}%` }} /><span className="text-right text-soft">{w} words</span></li>)}</ol></div>} />
        <Feature id="both" title="Argue for the side you disagree with" cta="See the full sample" demo={
          <div><p className="text-xl leading-snug font-bold">{BOTH_SIDES.question}</p><div className="mt-5 grid gap-4 sm:grid-cols-2">{BOTH_SIDES.sides.map((s, i) => <div key={s.title} className={`rounded-xl p-4 ${i ? 'bg-[#ffe3dc]' : 'bg-[#d9f3ee]'}`}><p className={`text-lg font-bold ${i ? 'text-other' : 'text-court'}`}>{s.title}</p><p className="mt-1">{s.lead}</p></div>)}</div></div>} />
        <Feature id="flip" title="Get used to “what if” questions" cta="See the full sample" swap demo={
          <div><p className="text-lg"><strong>Riley v. California.</strong> {FLIP.facts} {FLIP.base.answer}</p><div className="lg:mt-6"><Flips compact items={FLIP.flips.map((f) => ({ label: f.label, verdict: f.verdict, why: f.why, quote: <CheckedQuote q={f.quote} /> }))} /></div></div>} />
      </section>

      <section className="bg-tint py-14 sm:py-20">
        <div className="wrap">
          <h2 className="text-4xl font-extrabold sm:text-5xl">Cases you will probably be assigned</h2>
          <p className="mt-3 text-lg text-soft">Grouped by topic. Open one and start reading.</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {COLLECTIONS.map((c, i) => <div key={c.title} className="overflow-hidden rounded-3xl bg-white"><h3 className="px-6 py-4 text-2xl font-extrabold text-white" style={{ background: COLORS[i][0] }}>{c.title}</h3><ul className="divide-y divide-line px-6 py-2">{getMany(c.ids).map((x) => <li key={x.id}><CaseLine c={x} /></li>)}</ul></div>)}
          </div>
          <p className="mt-8"><Link className="btn" href="/cases">See all {n} cases<Icon name="arrow" size={20} /></Link></p>
        </div>
      </section>

      <section id="questions" className="wrap grid gap-8 py-14 sm:py-20 lg:grid-cols-[1fr_1.6fr]">
        <div><h2 className="text-4xl font-extrabold sm:text-5xl">Common questions</h2><p className="mt-3 text-lg text-soft">More detail on our <Link className="link" href="/about">sources and accuracy</Link> and <Link className="link" href="/privacy">privacy</Link> pages.</p></div>
        <div className="border-t-2 border-ink">{QUESTIONS.map(([q, a]) => <details key={q} className="group border-b border-line"><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 text-xl font-bold [&::-webkit-details-marker]:hidden">{q}<span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-full bg-tint text-2xl text-brand transition-transform group-open:rotate-45">+</span></summary><p className="max-w-[62ch] pb-5 text-lg">{a}</p></details>)}</div>
      </section>

      <section className="bg-coral">
        <div className="wrap flex flex-wrap items-center justify-between gap-6 py-12"><h2 className="max-w-[20ch] text-4xl font-extrabold sm:text-5xl">Start with the case you have due next.</h2><p className="flex flex-wrap gap-3 [&_.btn]:bg-ink"><Link className="btn" href="/cases">Find a case</Link>{AUTH_ON ? <Link prefetch={false} className="btn-quiet border-white!" href="/signup">Sign up free</Link> : <Link className="btn-quiet border-white!" href="/check">Check a citation</Link>}</p></div>
      </section>
    </div>
  );
}
