import Image from 'next/image';
import Link from 'next/link';
import { AskForm } from '@/components/ask-form';
import { Hero } from '@/components/hero';
import { Icon } from '@/components/icons';
import { Showcase, type Show } from '@/components/showcase';
import { PaperCheck } from '@/components/paper-check';
import { SpotFake } from '@/components/spot-fake';
import { CaseLine, SearchBox, toolVars } from '@/components/ui';
import { LastStep, Plans, StartButton } from '@/components/plans';
import { AUTH_ON } from '@/lib/auth-config';
import { PRO_ON, TEST } from '@/lib/billing';
import { ready } from '@/lib/answers';
import { STUDENT_QUOTES, demos } from '@/lib/demo';
import { SAMPLE_GUIDE } from '@/lib/guidance-sample';
import { STARTERS } from '@/lib/guidance-limits';
import { countAll, countCites, countCourts, getInfo, getMany } from '@/lib/db';
import { countWideCourts } from '@/lib/wide';
import { LIMITS, PRICE } from '@/lib/plans';
import { COLLECTIONS } from '@/lib/collections';
import { samplePrecedent } from '@/lib/samples';
import { tool, type ToolId } from '@/lib/tools';
import report from '@/data/check.json';

const total = countAll().toLocaleString('en-US'), own = countCourts(), wide = countWideCourts(), many = (k: 'us' | 'fed' | 'state') => (own[k] + wide[k]).toLocaleString('en-US');
const FAQS = [
  ['How does Find Precedent pick cases?', `It reads your document, works out the legal question and searches our library. It can only pick from that library, and a quote is shown only if those exact words are in the case. It can still misjudge how well a case fits, so open each one.`],
  ['Which courts do you cover?', `The library has ${total} cases: ${many('us')} from the U.S. Supreme Court, ${many('fed')} from other federal courts and ${many('state')} from state courts, covering all 50 states and D.C. Most state and lower federal cases stop at 2020, and no library has everything, so look for newer ones too.`],
  ['Where can I practice with a judge?', <>In Find Precedent. Add your case and find precedent for it, then start a mock trial under your results. The judge knows your facts and asks five questions about them. It is part of Pro. <Link className="link" href="/precedent/judge">See a sample</Link>.</>],
  ['Is it really free?', `Yes. The Free plan costs nothing. It includes ${LIMITS.free.precedent} precedent searches and ${LIMITS.free.ask} questions a month. ${PRO_ON ? `Pro is $${PRICE.month} a month if you need more.` : `Pro will be $${PRICE.month} a month for people who need more. It is not on sale yet.`}`],
  ['Why do I need an account?', AUTH_ON ? 'It keeps your searches, notes and results together, and it lets us keep the free limits fair. We ask for your email and what you study. We do not sell your information.' : 'Accounts are not switched on yet. The tools are open right now.'],
  ['I have never taken a law class. Can I use this?', 'Yes. Open a famous case such as Miranda v. Arizona, read the first few pages, then open the brief to check what you understood. If a word stops you, ask a question. Follow your school’s rules on using outside help.'],
  ['How do you know the cases are right?', `We compared all ${report.cases.toLocaleString('en-US')} Supreme Court cases with the Supreme Court Database, a separate record kept by scholars, and fixed what did not match. We picked ${report.others} more by hand and matched their names, years and citations to Harvard's files. The rest come straight from Harvard and nobody has checked them one by one, so those say to look for later changes. Our scans can still have small typing errors, so check a quote against the original before you use it.`],
  ['Can I trust a case marked Found?', 'Found means a case with that name starts at that page. It does not mean the case supports your point, so open it and read. It also does not mean the case is still good law.'],
  ['What happens to my PDF or paper?', 'We never save it. In Is it real?, your paper stays on your device and only case names and citations are sent. In Find Precedent and Legal Guidance, the text is sent out to be read. The privacy page says who handles it.'],
  ['What is Legal Guidance?', <>A Pro tool for real situations, such as being sued or getting a letter you do not understand. You describe it, and we explain how that kind of situation usually works in your state, which deadlines apply and where the rules come from. It is general information, not a lawyer. <a className="link" href="https://www.usa.gov/legal-aid">USA.gov lists free and low-cost legal help</a>.</>],
] as const;
const COLORS = [['#2b35a8', '#e8eafc'], ['#1f6b4a', '#e0f0e7'], ['#8f1d2c', '#f7e4e4'], ['#8a5a00', '#fbf0d5'], ['#5f3a86', '#ece4f5'], ['#0e5a66', '#dceef0']];

const P = 'part rounded-[20px] bg-white p-4 shadow-[0_10px_24px_-18px_#1b1f6b66] lg:px-5 lg:py-3';
function Example({ title, children, cta, href, two = false }: { title: string; two?: boolean; children: React.ReactNode; cta: string; href: string }) {
  return <div className="flex h-full flex-col"><h3 className="text-3xl font-extrabold">{title}</h3><div className={`mt-4 grid gap-3 lg:gap-2.5 ${two ? 'sm:grid-cols-2' : ''}`}>{children}</div><p className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3 pt-4"><Link className="btn" href={href}>{cta}<Icon name="arrow" size={20} /></Link><span className="text-[15px]">This is a sample.</span></p></div>;
}
function shows(): Show[] {
  const issue = samplePrecedent().issues[0], G = SAMPLE_GUIDE;
  const one = (id: ToolId, name: string, line: string, panel: () => React.ReactNode, more: Partial<Show> = {}): Show => { const t = tool(id); return { id, icon: id, name, line, color: t.color, tint: t.tint, panel: panel(), ...more }; };
  return [
    one('precedent', 'Find Precedent', 'Cases for you, and against you', () => <Example title="Know your best cases, and theirs" cta="See the full sample" href="/precedent">
      <p className={`${P} text-lg font-bold`}>{issue.question}</p>
      {([['Helps you', issue.for[0], 'text-court'], ['Could be used against you', issue.against[0], 'text-other']] as const).map(([h, x, fg]) => x && <div key={h} className={P}><p className={`font-bold ${fg}`}>{h}</p><p className="mt-1 font-body text-lg font-semibold">{x.name}</p><p>{x.why}</p></div>)}</Example>),
    one('cases', 'Read and mark up cases', 'Highlights, notes and a brief', () => <Example title="Read the real opinion, your way" cta="Find your case" href="/cases" two>
      {[['Highlight and comment', 'On the words themselves, with the page saved for you'], ['Notes beside the text', 'They stay next to the opinion as you read'], ['Dissents clearly labeled', 'So you never cite one as the law'], ['A brief, if you want it', 'The facts, the decision and the reasons, each with a quote']].map(([x, y]) => <div key={x} className={P}><p className="text-lg font-bold">{x}</p><p className="text-soft">{y}</p></div>)}</Example>),
    one('check', 'Is it real?', 'Catch citations that do not exist', () => <Example title="Check a whole paper in one go" cta="Check your citations" href="/check">
      {[['Found', '#0b7a43', 'Tinker v. Des Moines, 393 U.S. 503', 'A real case starts on that page.'], ["Doesn't match", '#9a5b00', 'Smith v. Jones, 347 U.S. 483', 'That page is Brown v. Board of Education.']].map(([st, c, name, why]) => <div key={name} className={P}><span className="stamp" style={{ color: c }}>{st}</span><p className="mt-2 font-body text-lg leading-snug font-semibold">{name}</p><p className="text-soft">{why}</p></div>)}</Example>),
    one('ask', 'Ask a question', 'Short answers with sources', () => { const r = ready('hearsay')!; return <Example title="Stuck on a word? Ask." cta="Ask a question" href="/ask">
      <p className={`${P} text-lg font-bold`}>{r.q}</p><p className={`${P} text-lg`}>{r.paras[0].text}</p><div className={P}><p className="font-bold text-(--c)">Source</p><p>{r.sources[0].title}</p></div></Example>; }),
    one('practice', 'Practice with a judge', 'A mock trial on your own case', () => <Example title="Hear the hard questions first" cta="See how it works" href="/precedent/judge">
      <div className={P}><p className="font-bold text-(--c)">The judge asks</p><p className="mt-1 font-body text-xl leading-snug font-semibold">Counsel, your client made this post at home. Would your answer change if she had made it in the school parking lot?</p></div>
      <div className={P}><p className="font-bold text-(--c)">You answer</p><p className="mt-1">In your own words, typed out, the way you would say it standing up.</p></div>
      <div className={P}><p className="font-bold text-(--c)">Then you see</p><p className="mt-1">What worked, what the judge would press, and how to make it stronger.</p></div></Example>, { pro: true }),
    one('guidance', 'Legal Guidance', 'For a real situation', () => <Example title="Got a legal letter? Start here." cta="See the full sample" href="/guidance">
      <p className={`${P} text-lg font-bold`}>{G.topic}</p>
      <div className={P}><p className="font-bold text-(--c)">Deadline</p><p className="mt-1 text-lg">{G.deadlines[0].text}</p></div>
      <div className={P}><p className="font-bold text-(--c)">What usually comes next</p><p className="mt-1">{G.steps[1].text}</p></div>
      <p className={P}>General information with its sources. It does not replace a lawyer.</p></Example>, { pro: true }),
  ];
}
const REAL = [['nh-84-114', 'A doctor promised a perfect hand. The patient got a hairy one.'], ['us-317-111', 'A farmer got in trouble for growing wheat to feed his own farm.']] as const;

export default function Home() {
  const n = countAll(), [hand, wheat] = REAL.map(([id, about]) => { const c = getInfo(id)!; return { name: c.name, cite: `${c.cite} (${c.year})`, about, href: `/cases/${id}` }; });
  return (
    <div className="flush">
      <Hero demos={demos()}>
        <h1 className="text-[2.4rem] font-extrabold sm:text-6xl lg:text-[3.45rem]"><span className="block">Know the case. </span><span className="block">Own the argument.</span></h1>
        <p className="mt-5 max-w-[44ch] text-xl">Read and mark up real court cases, find precedent for your side, and argue it in front of a practice judge. Check your citations and get your legal questions answered. Made for pre-law and law students.</p>
        <p className="mt-7 flex flex-wrap items-center gap-3"><StartButton /><a className="btn min-h-14 border-2 border-white/40 px-6 text-lg lg:hidden" href="#try">Try a case first</a></p>
        <p className="mt-4 text-white/85">Free to start. No card needed.</p>
      </Hero>

      <section aria-label="The library" className="flow-root bg-[#dfe2ff]"><div className="wrap facts-fit relative z-10"><dl className="card grid gap-x-8 gap-y-4 px-6 py-5 text-ink sm:grid-cols-3 sm:px-8">
        {[[n.toLocaleString('en-US'), 'real cases, free to read in full'], [`${(Math.floor(countCites() / 1000) * 1000).toLocaleString('en-US')}+`, 'Supreme Court citations we can check'], ['0', 'PDFs we keep. We never save your documents']].map(([x, y]) => <div key={y} className="flex items-center gap-4"><dd className="order-first font-display text-4xl font-extrabold text-court">{x}</dd><dt className="leading-snug font-semibold">{y}</dt></div>)}</dl></div></section>

      <section className="flow" aria-labelledby="tools-title"><div className="wrap py-14 lg:py-10">
        <h2 id="tools-title" className="text-4xl font-extrabold sm:text-5xl">Pick what you need help with</h2>
        <Showcase items={shows()} />
      </div></section>

      <section className="aura"><div className="wrap py-14 lg:py-10">
        <h2 className="max-w-[22ch] text-4xl font-extrabold sm:text-5xl">One of these cases is fake. Which one?</h2>
        <div className="mt-8 lg:mt-6"><SpotFake list={[hand, { name: 'Varghese v. China Southern Airlines', cite: '925 F.3d 1339 (2019)', about: 'There is no such case. ChatGPT invented it.' }, wheat]}>In 2023, a federal judge in New York fined two lawyers and their firm $5,000 for filing a brief with invented cases like this one. It is called <a className="font-semibold underline underline-offset-4" href="https://www.reedsmith.com/our-insights/blogs/viewpoints/102ilzz/chatgpt-artificial-intelligence-tool-generates-fake-opinions/">Mata v. Avianca</a>.</SpotFake></div>
        <div className="mt-8 lg:mt-6" style={toolVars({ ...tool('check'), tint: '#fff' })}><PaperCheck /></div>
      </div></section>

      <section aria-labelledby="letter-title" className="bg-[#2a1652] text-white"><div className="wrap grid items-center gap-10 py-14 lg:min-h-[calc(100svh-3.6rem)] lg:grid-cols-[1.1fr_1fr] lg:py-10">
        <div><h2 id="letter-title" className="max-w-[18ch] text-4xl sm:text-5xl">Got a legal letter? See how it usually goes.</h2>
          <p className="mt-4 max-w-[48ch] text-xl">Legal Guidance explains the rules in your state in plain words, and shows the official page behind each deadline. Part of Pro.</p>
          <p className="mt-7 flex flex-wrap gap-2.5">{STARTERS.map((s) => <Link key={s.id} prefetch={false} href={`/guidance?start=${s.id}`} className="inline-flex min-h-12 items-center rounded-full bg-white px-5 font-bold text-ink hover:bg-sun">{s.name}</Link>)}</p></div>
        <div className="rounded-3xl bg-white p-6 text-ink sm:p-8"><p className="font-bold text-[#6a2bab]">From the sample</p><p className="mt-1 text-xl font-bold">{SAMPLE_GUIDE.topic}</p>
          <p className="mt-4 rounded-2xl bg-[#fbf0d5] p-4"><strong className="block">Deadline</strong>{SAMPLE_GUIDE.deadlines[0].text}</p>
          <p className="mt-4 text-soft">General information, not legal advice. It does not replace a lawyer.</p><p className="mt-4"><Link className="link font-bold" href="/guidance">Read the full sample</Link></p></div>
      </div></section>

      {STUDENT_QUOTES.length > 0 && <section className="wrap py-14 sm:py-20"><h2 className="text-4xl font-extrabold sm:text-5xl">From students who use it</h2><ul className="mt-8 grid gap-5 md:grid-cols-3">{STUDENT_QUOTES.map((x) => <li key={x.quote} className="rounded-3xl bg-tint p-6"><blockquote className="font-body text-xl leading-snug">“{x.quote}”</blockquote><p className="mt-4 font-bold">{x.name}</p><p className="text-soft">{x.school}</p></li>)}</ul></section>}

      <section className="flow py-14 sm:py-20">
        <div className="wrap">
          <h2 className="text-4xl font-extrabold sm:text-5xl">Cases you will probably be assigned</h2>
          <p className="mt-3 mb-5 text-lg text-soft">Look one up by name, citation or topic, or open one below.</p><div className="max-w-xl"><SearchBox big /></div>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {COLLECTIONS.slice(0, 6).map((c, i) => <div key={c.title} className={`card overflow-hidden ${i > 2 ? 'max-sm:hidden' : ''}`}><h3 className="px-6 py-4 text-2xl font-extrabold text-white" style={{ background: COLORS[i % COLORS.length][0] }}>{c.title}</h3><ul className="divide-y divide-line px-6 py-2">{getMany(c.top ?? c.ids.slice(0, 5)).map((x) => <li key={x.id}><CaseLine c={x} /></li>)}</ul></div>)}
          </div>
          <p className="mt-8"><Link className="btn" href="/cases">See all {total} cases<Icon name="arrow" size={20} /></Link></p>
        </div>
      </section>

      <section aria-labelledby="ask-title" className="relative isolate overflow-clip bg-[#3b0a10]">
        <Image src="/photos/curtains.jpg" alt="Red velvet curtains open onto the Supreme Court courtroom, with its bench and marble columns" fill sizes="100vw" className="-z-10 object-cover object-[50%_35%]" />
        <div className="wrap grid min-h-[44rem] items-end justify-center pt-72 pb-14 lg:min-h-[calc(100svh-3.6rem)] lg:pt-32 lg:pb-10">
          <div className="w-full max-w-3xl rounded-3xl bg-white p-6 shadow-2xl sm:p-10" style={toolVars(tool('ask'))}>
            <h2 id="ask-title" className="text-4xl sm:text-5xl">Still stuck on something? Ask.</h2>
            <p className="mt-3 mb-6 text-lg">Ask it the way you would ask a friend. We look for an official source and show it to you, so you can check it yourself.</p>
            <AskForm />
            <p className="mt-5 flex flex-wrap gap-2">{['What is a jury?', 'How does a bill become a law?', 'What is judicial review?'].map((q) => <Link key={q} className="inline-flex min-h-11 items-center rounded-full bg-(--t) px-4 font-semibold hover:underline" href={`/ask?q=${encodeURIComponent(q)}`}>{q}</Link>)}</p>
          </div>
        </div>
      </section>

      <section id="pricing" className="relative isolate overflow-clip bg-[#0e1040] text-white">
        <Image src="/photos/columns.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover opacity-25" />
        <div className="wrap py-16 lg:py-14"><h2 className="text-5xl">Start free. Go Pro when it counts.</h2><p className="mt-3 mb-7 max-w-[80ch] text-xl">Free covers a class or two. Pro is for moot court season, big papers and weeks with a case due every day.</p><Plans onSale={PRO_ON} test={TEST} cases={n} /></div>
      </section>

      <section id="faqs" className="wrap grid gap-8 py-14 sm:py-20 lg:grid-cols-[1fr_1.6fr]">
        <div><h2 className="text-4xl font-extrabold sm:text-5xl">FAQs</h2><p className="mt-3 text-lg text-soft">More detail on our <Link className="link" href="/about">sources and accuracy</Link> and <Link className="link" href="/privacy">privacy</Link> pages.</p></div>
        <div className="border-t-2 border-ink">{FAQS.map(([q, a]) => <details key={q} className="group border-b border-line"><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-3 text-xl font-bold [&::-webkit-details-marker]:hidden">{q}<span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-full bg-tint text-2xl text-brand transition-transform group-open:rotate-45">+</span></summary><p className="max-w-[62ch] pb-5 text-lg">{a}</p></details>)}</div>
      </section>

      <section className="relative isolate overflow-clip aura-deep text-white">
        <Image src="/photos/courtroom.jpg" alt="" fill sizes="100vw" className="-z-10 object-cover opacity-20 mix-blend-luminosity" />
        <div className="wrap flex flex-wrap items-center justify-between gap-6 py-24"><h2 className="max-w-[20ch] text-4xl font-extrabold sm:text-5xl">Start with the case you have due next.</h2><p className="flex flex-wrap gap-3 [&_.btn]:bg-sun [&_.btn]:text-ink"><LastStep /></p></div>
      </section>
    </div>
  );
}
