import Image from 'next/image';
import Link from 'next/link';
import { AskForm } from '@/components/ask-form';
import { Hero } from '@/components/hero';
import { Icon } from '@/components/icons';
import { CaseLine, SearchBox, Steps, toolVars } from '@/components/ui';
import { LastStep, Plans } from '@/components/plans';
import { AUTH_ON } from '@/lib/auth-config';
import { PRO_ON, TEST } from '@/lib/billing';
import { countCases, countCites, countCourts, getMany } from '@/lib/db';
import { LIMITS, PRICE } from '@/lib/plans';
import { COLLECTIONS } from '@/lib/collections';
import { samplePrecedent } from '@/lib/samples';
import { TOOLS, tool, type ToolId } from '@/lib/tools';
import report from '@/data/check.json';

const total = countCases().toLocaleString('en-US'), many = countCourts();
const FAQS = [
  ['How does Find Precedent pick cases?', `AI reads your document, works out the legal question and searches our library. It can only pick from that library, and a quote is shown only if those exact words are in the case. It can still misjudge how well a case fits, so open each one.`],
  ['Which courts do you cover?', `The library has ${total} cases: ${many.us.toLocaleString('en-US')} from the U.S. Supreme Court, plus ${many.fed} well-known cases from other federal courts and ${many.state} from state courts, such as the ones assigned in contracts, torts and property. It does not have everything, so look for cases from your own state and circuit too.`],
  ['Is it really free?', `Yes. The Free plan costs nothing and never asks for a card. It includes ${LIMITS.free.precedent} precedent searches and ${LIMITS.free.ask} questions a month. ${PRO_ON ? `Pro is $${PRICE.month} a month if you need more.` : `Pro will be $${PRICE.month} a month for people who need more. It is not on sale yet.`}`],
  ['Why do I need an account?', AUTH_ON ? 'It keeps your searches, notes and results together, and it lets us keep the free limits fair. We ask for your email and what you study. We do not sell your information.' : 'Accounts are not switched on yet. The tools are open right now.'],
  ['I have never taken a law class. Can I use this?', 'Yes. Open a famous case such as Miranda v. Arizona, read the first few pages, then get the brief to check what you understood. If a word stops you, ask a question. AI can help you study, but follow your school’s rules on using it.'],
  ['How do you know the cases are right?', `We compared all ${report.cases.toLocaleString('en-US')} Supreme Court cases with the Supreme Court Database, a separate record kept by scholars, and fixed what did not match. The other ${report.others} have no record like that, so we only matched our own list of names, years and citations to Harvard's files. Our scans can still have small typing errors, so check a quote against the original before you use it.`],
  ['Can I trust a case marked Found?', 'Found means a case with that name starts at that page. It does not mean the case supports your point, so open it and read. It also does not mean the case is still good law.'],
  ['What happens to my PDF or paper?', 'We never save it. In Is it real?, your paper stays on your device and only case names and citations are sent. In Find Precedent, and Legal Guidance, the text is sent to Claude, an AI model, to do the work.'],
  ['What is Legal Guidance?', <>A Pro tool for real situations, such as being sued or getting a letter you do not understand. You describe it, and we explain how that kind of situation usually works in your state, which deadlines apply and where the rules come from. It is general information, not a lawyer. <a className="link" href="https://www.usa.gov/legal-aid">USA.gov lists free and low-cost legal help</a>.</>],
] as const;
const COLORS = [['#1c3768', '#e6ecf7'], ['#1f6b4a', '#e0f0e7'], ['#8f1d2c', '#f7e4e4'], ['#8a5a00', '#fbf0d5'], ['#5f3a86', '#ece4f5'], ['#0e5a66', '#dceef0']];

function Side({ label, color, quote, where }: { label: string; color: string; quote: string; where: string }) {
  return <figure className="flex flex-1 flex-col"><p className="self-start rounded-lg px-3 py-1 font-bold text-white" style={{ background: color }}>{label}</p><blockquote className="my-4 font-body text-lg leading-relaxed sm:text-xl">“{quote}”</blockquote><figcaption className="mt-auto text-[15px] text-soft"><Link className="link" href="/cases/us-594-180">Mahanoy v. B. L.</Link>, {where}</figcaption></figure>;
}
function Feature({ id, name, icon, title, what, when, demo, cta, href, swap, steps = true }: { id: ToolId; name?: string; icon?: 'gavel'; title: string; what?: string; when?: string; demo: React.ReactNode; cta: string; href?: string; swap?: boolean; steps?: boolean }) {
  const t = tool(id);
  return (
    <section className="rounded-3xl bg-(--t) p-6 sm:p-10" style={toolVars(t)} aria-label={name ?? t.name}>
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-14">
        <div className={swap ? 'lg:order-2' : ''}>
          <p className="flex flex-wrap items-center gap-3 text-lg font-bold text-(--c)"><span className="grid size-12 place-items-center rounded-xl bg-(--c) text-white"><Icon name={icon ?? id} size={28} /></span>{name ?? t.name}</p>
          <h3 className="mt-5 text-3xl font-extrabold sm:text-4xl">{title}</h3>
          <p className="mt-3 max-w-[50ch] text-lg">{what ?? t.what}</p>
          <p className="mt-3 max-w-[50ch]"><strong>Good for when:</strong> {(when ?? t.when)[0].toLowerCase() + (when ?? t.when).slice(1)}</p>
          <p className="mt-6"><Link className="btn" href={href ?? t.href}>{cta}<Icon name="arrow" size={20} /></Link></p>
        </div>
        <div className="rounded-2xl bg-white p-5 sm:p-7">{demo}</div>
      </div>
      {steps && <div className="mt-8 border-t border-ink/15 pt-6"><Steps id={id} /></div>}
    </section>
  );
}

const STAMPS = [
  ['Found', '#0b7a43', 'Tinker v. Des Moines, 393 U.S. 503', 'A real case starts on that page.'],
  ["Doesn't match", '#9a5b00', 'Smith v. Jones, 347 U.S. 483', 'That page is Brown v. Board of Education.'],
  ["Doesn't match", '#9a5b00', 'Varghese v. China Southern Airlines, 925 F.3d 1339', 'An AI tool made this case up. Lawyers cited it in court.'],
];

export default function Home() {
  const n = countCases(), PRE = samplePrecedent();
  return (
    <div className="flush">
      <Hero
        court={<Side label="The Court said" color="#1c3768" quote="Third, the school itself has an interest in protecting a student's unpopular expression, especially when the expression takes place off campus." where="page 190" />}
        other={<Side label="The dissent said" color="#8f1d2c" quote="it was well settled that they still could discipline students for off-campus speech or conduct that had a proximate tendency to harm the school environment." where="page 212" />}
      >
        <h1 className="text-[2.6rem] font-extrabold sm:text-6xl">Find the cases on your side. And the ones that aren&apos;t.</h1>
        <p className="mt-5 max-w-[46ch] text-xl">Add the case you are arguing. Get real precedent for you and against you, with the exact words from each decision. Made for pre-law and law students.</p>
        <p className="mt-7"><Link className="btn-sun min-h-14 px-7 text-lg" href="/precedent">Find Precedent<Icon name="arrow" size={22} /></Link></p>
        <p className="mt-9 mb-3 font-semibold">Or look up a case you were assigned</p>
        <div className="max-w-xl text-ink [&_.btn]:bg-white [&_.btn]:text-ink"><SearchBox big /></div>
        <p className="mt-3">Try <Link className="font-semibold underline underline-offset-4" href="/cases?q=Tinker">Tinker</Link>, <Link className="font-semibold underline underline-offset-4" href="/cases?q=410+U.S.+113">410 U.S. 113</Link> or <Link className="font-semibold underline underline-offset-4" href="/cases?q=cell+phone+search+warrant">cell phone search warrant</Link></p>
      </Hero>

      <section className="wrap py-14 sm:py-20">
        <h2 className="text-4xl font-extrabold sm:text-5xl">Pick what you need help with</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((t) => (
            <li key={t.id} style={toolVars(t)} className="first:sm:col-span-2 last:sm:col-span-2 first:lg:col-span-3 last:lg:col-span-1">
              <Link href={t.href} className={`group flex h-full flex-col rounded-3xl p-6 transition-transform hover:-translate-y-1 bg-(--c) text-white`}>
                <span className="flex items-center justify-between"><Icon name={t.id} size={44} /></span>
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
            {[[n.toLocaleString('en-US'), 'cases to read in full'], [`${(Math.floor(countCites() / 1000) * 1000).toLocaleString('en-US')}+`, 'Supreme Court citations we can look up'], ['0', 'PDFs we keep. Your documents are never saved']].map(([a, b]) => <div key={b} className="flex flex-col-reverse justify-end border-t-2 border-ink pt-3 lg:grid lg:grid-cols-[14rem_1fr] lg:items-center"><dt className="font-semibold">{b}</dt><dd className="font-display text-4xl font-extrabold lg:order-first sm:text-5xl">{a}</dd></div>)}
          </dl>
        </div>
      </section>

      <section className="wrap grid gap-6 py-14 sm:py-20">
        <div className="mb-4"><h2 className="text-4xl font-extrabold sm:text-5xl">See how each one works</h2><p className="mt-3 max-w-[60ch] text-lg text-soft">A small example of each one, so you know what to expect.</p></div>
        <Feature id="precedent" title="Know your best cases, and theirs" cta="See the full sample" swap demo={
          <div><p className="text-xl leading-snug font-bold">{PRE.question}</p><div className="mt-5 grid gap-4 sm:grid-cols-2">{([['Helps you', PRE.issues[0].for, 'bg-[#e6ecf7]', 'text-court'], ['Could be used against you', PRE.issues[0].against, 'bg-[#f7e4e4]', 'text-other']] as const).map(([h, list, bg, fg]) => <div key={h} className={`rounded-xl p-4 ${bg}`}><p className={`text-lg font-bold ${fg}`}>{h}</p><ul className="mt-2 grid gap-3">{list.slice(0, 2).map((x) => <li key={x.quote}><span className="font-body font-semibold">{x.name}</span><span className="block text-[15px]">{x.why}</span></li>)}</ul></div>)}</div></div>} />
        <Feature id="precedent" steps={false} name="Practice with a judge" icon="gavel" title="Hear the hard questions before the real bench does" what="After a search, an AI judge asks you five questions about your own case and the cases against you. You answer, and it tells you what worked and what a judge would press." when="You have a moot court round coming up and nobody to practice with." cta="Find Precedent first" href="/precedent" demo={
          <div><p className="font-bold text-soft">Example question</p><p className="mt-2 font-body text-2xl leading-snug font-semibold">Counsel, your client made this post at home. Would your answer change if she had made it in the school parking lot?</p><p className="mt-5 border-t border-line pt-4"><strong>You answer in your own words.</strong> Then you see what worked, what the judge would push back on, and how to make it stronger.</p></div>} />
        <Feature id="cases" title="Read it, then check what you understood" cta="Find your case" swap demo={
          <div><p className="text-xl font-bold">What is in a case brief</p><dl className="mt-4 grid gap-3">{[['What happened', 'The facts and how the case got to court'], ['The question', 'What the court had to decide'], ['What the court decided, and why', 'Each reason with the exact words behind it'], ['What the dissent said', 'Labeled, so you never cite it as the law'], ['What your professor might ask', 'Questions to answer out loud']].map(([a, b]) => <div key={a} className="border-t border-line pt-3"><dt className="font-bold">{a}</dt><dd className="text-soft">{b}</dd></div>)}</dl></div>} />
        <Feature id="check" title="Find the fake case before your professor does" cta="Check your citations" demo={
          <ul className="grid gap-5">{STAMPS.map(([s, c, name, why]) => <li key={name}><span className="stamp" style={{ color: c }}>{s}</span><p className="mt-2 font-body text-lg leading-snug font-semibold">{name}</p><p className="text-soft">{why}</p></li>)}</ul>} />
      </section>

      <section className="bg-tint py-14 sm:py-20">
        <div className="wrap">
          <h2 className="text-4xl font-extrabold sm:text-5xl">Cases you will probably be assigned</h2>
          <p className="mt-3 text-lg text-soft">Grouped by topic. Open one and start reading.</p>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {COLLECTIONS.map((c, i) => <div key={c.title} className="overflow-hidden rounded-3xl bg-white"><h3 className="px-6 py-4 text-2xl font-extrabold text-white" style={{ background: COLORS[i % COLORS.length][0] }}>{c.title}</h3><ul className="divide-y divide-line px-6 py-2">{getMany(c.ids).map((x) => <li key={x.id}><CaseLine c={x} /></li>)}</ul></div>)}
          </div>
          <p className="mt-8"><Link className="btn" href="/cases">See all {total} cases<Icon name="arrow" size={20} /></Link></p>
        </div>
      </section>

      <section aria-labelledby="ask-title" className="relative isolate overflow-clip bg-[#3b0a10]">
        <Image src="/photos/curtains.jpg" alt="Red velvet curtains open onto the Supreme Court courtroom, with its bench and marble columns" fill sizes="100vw" className="-z-10 object-cover object-[50%_35%]" />
        <div className="wrap grid min-h-[44rem] items-end justify-center pt-72 pb-14 sm:pt-80">
          <div className="w-full max-w-3xl rounded-3xl bg-white p-6 shadow-2xl sm:p-10" style={toolVars(tool('ask'))}>
            <h2 id="ask-title" className="text-4xl sm:text-5xl">Still stuck on something? Ask.</h2>
            <p className="mt-3 mb-6 text-lg">Every answer comes with sources you can open, so you can check it yourself.</p>
            <AskForm />
            <p className="mt-5 flex flex-wrap gap-2">{['What is a jury?', 'How does a bill become a law?', 'What is judicial review?'].map((q) => <Link key={q} className="inline-flex min-h-11 items-center rounded-xl bg-(--t) px-4 font-semibold hover:underline" href={`/ask?q=${encodeURIComponent(q)}`}>{q}</Link>)}</p>
          </div>
        </div>
      </section>

      <section id="pricing" className="relative isolate overflow-clip bg-[#0b1733] text-white">
        <Image src="/photos/columns.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover opacity-25" />
        <div className="wrap py-16 sm:py-24"><h2 className="max-w-[18ch] text-5xl sm:text-6xl">Start free. Go Pro when it counts.</h2><p className="mt-4 mb-10 max-w-[50ch] text-xl">Free covers a class or two. Pro is for moot court season, big papers and weeks with a case due every day.</p><Plans onSale={PRO_ON} test={TEST} cases={n} /></div>
      </section>

      <section id="faqs" className="wrap grid gap-8 py-14 sm:py-20 lg:grid-cols-[1fr_1.6fr]">
        <div><h2 className="text-4xl font-extrabold sm:text-5xl">FAQs</h2><p className="mt-3 text-lg text-soft">More detail on our <Link className="link" href="/about">sources and accuracy</Link> and <Link className="link" href="/privacy">privacy</Link> pages.</p></div>
        <div className="border-t-2 border-ink">{FAQS.map(([q, a]) => <details key={q} className="group border-b border-line"><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 text-xl font-bold [&::-webkit-details-marker]:hidden">{q}<span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-full bg-tint text-2xl text-brand transition-transform group-open:rotate-45">+</span></summary><p className="max-w-[62ch] pb-5 text-lg">{a}</p></details>)}</div>
      </section>

      <section className="relative isolate overflow-clip bg-[#0b1733] text-white">
        <Image src="/photos/courtroom.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover opacity-35" />
        <div className="wrap flex flex-wrap items-center justify-between gap-6 py-24"><h2 className="max-w-[20ch] text-4xl font-extrabold sm:text-5xl">Start with the case you have due next.</h2><p className="flex flex-wrap gap-3 [&_.btn]:bg-sun [&_.btn]:text-ink"><LastStep /></p></div>
      </section>
    </div>
  );
}
