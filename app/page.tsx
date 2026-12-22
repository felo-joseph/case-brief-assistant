import Link from 'next/link';
import { CaseLine, SearchBox } from '@/components/ui';
import { countCases, getMany } from '@/lib/db';
import { COLLECTIONS } from '@/lib/collections';

const TOOLS = [
  { href: '/check', title: 'Is this case real?', text: 'Paste a paragraph or a list of citations. See which ones match a real case.', live: true },
  { href: '/read', title: 'Read with me', text: 'Open a PDF reading, see how long each page is, and check the cases it cites.', live: true },
  { href: '/both-sides', title: 'Both sides', text: 'The best argument for each side, built only from quotes we can find in the case.', live: false },
  { href: '/flip', title: 'Flip the facts', text: 'Change one fact and see whether the rule still leads to the same answer.', live: false },
];

export default function Home() {
  return (
    <>
      <section className="bg-navy text-white">
        <div className="wrap grid items-center gap-10 pt-8 pb-14 md:grid-cols-[1.25fr_1fr] md:pt-14 md:pb-20">
          <div>
            <h1 className="text-4xl font-semibold sm:text-6xl">Read the case. Then read the other side.</h1>
            <p className="mt-4 max-w-[48ch] text-lg text-white/85">{countCases()} Supreme Court cases in full, with every dissent clearly marked. Free for pre-law and law students.</p>
            <div className="mt-7 text-ink [&_.btn]:bg-[#e2c48b] [&_.btn]:text-navy"><SearchBox big /></div>
            <p className="mt-3 text-[15px] text-white/85">Try <Link className="underline underline-offset-4" href="/cases?q=Tinker">Tinker</Link>, <Link className="underline underline-offset-4" href="/cases?q=410+U.S.+113">410 U.S. 113</Link> or <Link className="underline underline-offset-4" href="/cases?q=cell+phone+search+warrant">cell phone search warrant</Link></p>
          </div>
          <div className="grid gap-3 font-body text-[17px] leading-relaxed" aria-label="Two sides of one case">
            <figure className="rounded-lg bg-white p-5 text-ink sm:mr-10">
              <blockquote>“Third, the school itself has an interest in protecting a student&apos;s unpopular expression, especially when the expression takes place off campus.”</blockquote>
              <figcaption className="mt-2 font-ui text-sm font-semibold text-court">The Court, Mahanoy, page 190</figcaption>
            </figure>
            <figure className="rounded-lg bg-[#f6e3df] p-5 text-ink sm:ml-10">
              <blockquote>“it was well settled that they still could discipline students for off-campus speech or conduct that had a proximate tendency to harm the school environment.”</blockquote>
              <figcaption className="mt-2 font-ui text-sm font-semibold text-oxblood">The dissent, Mahanoy, page 212</figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="wrap py-14">
        <h2 className="text-3xl font-semibold">What you can do here</h2>
        <ul className="mt-6 grid gap-x-10 sm:grid-cols-2">
          {TOOLS.map((t) => (
            <li key={t.href} className="border-t border-line">
              <Link href={t.href} className="group block py-5">
                <span className="flex flex-wrap items-baseline gap-3"><span className="font-display text-2xl font-semibold group-hover:underline">{t.title}</span>{!t.live && <span className="text-sm font-semibold text-brass">Sample for now</span>}</span>
                <span className="mt-1 block max-w-[46ch] text-soft">{t.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-tint py-14">
        <div className="wrap">
          <h2 className="text-3xl font-semibold">Cases you will probably be assigned</h2>
          <div className="mt-6 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {COLLECTIONS.map((c) => <div key={c.title}><h3 className="border-b-2 border-navy pb-2 text-xl font-semibold">{c.title}</h3><ul className="divide-y divide-line">{getMany(c.ids).map((x) => <li key={x.id}><CaseLine c={x} /></li>)}</ul></div>)}
          </div>
          <p className="mt-8"><Link className="btn-quiet" href="/cases">See all {countCases()} cases</Link></p>
        </div>
      </section>
    </>
  );
}
