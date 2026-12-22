import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHead } from '@/components/ui';
import { countCases, getMeta } from '@/lib/db';
import report from '@/data/check.json';
export const metadata: Metadata = { title: 'Sources, accuracy and limits' };
export const dynamic = 'force-static';
export default function Page() {
  return (
    <>
      <PageHead title="Sources, accuracy and limits">Where our cases come from, how we check them, and what can still be wrong.</PageHead>
      <div className="wrap"><div className="grid max-w-[44rem] gap-8 text-lg [&_h2]:text-2xl [&_h2]:font-semibold [&_p]:mt-2">
        <section><h2>Where the cases come from</h2><p>The library has {countCases()} U.S. Supreme Court cases. Cases up to 2012 come from Harvard&apos;s <a className="link" href="https://case.law">Caselaw Access Project</a>. Cases from 2013 on come from the <a className="link" href="https://www.supremecourt.gov/opinions/opinions.aspx">Supreme Court&apos;s own files</a>. It was last built on {getMeta('built')}. Every case page links to the original.</p></section>
        <section><h2>How we check it</h2><p>We compared all {report.cases} cases and {report.opinions.toLocaleString('en-US')} opinions with the <a className="link" href="https://scdb.la.psu.edu">Supreme Court Database</a> (2026 Release 01 and Legacy 07), a separate record kept by scholars at Penn State. We compared case names, dates, who wrote the main opinion, how each writer voted, and whether any separate opinion was missing. The first pass turned up wrong dates, missing opinions and wrong labels in our copies, and we fixed them. {report.explained} differences remain. We looked at each one against the printed text and kept ours, for example where the database gives a different day from the opinion itself.</p><p>We also checked that no pages are skipped without saying so. Where a scan is missing pages, or a page is a chart or map we cannot show, the case page tells you.</p></section>
        <section><h2>What can still be wrong</h2><p>Harvard&apos;s text was read from printed books by a scanner, so some letters and punctuation are wrong. That check did not compare every word. Always check a quote against the original before you use it. If you find a mistake, signed-in readers can report it at the bottom of any case.</p></section>
        <section><h2>What is missing</h2><p>Most Supreme Court cases, and every lower court case, are not in the library. Two well-known gaps are Buckley v. Valeo, 424 U.S. 1, which is not in the Harvard files, and Bivens v. Six Unknown Named Agents, 403 U.S. 388, which we left out because Harvard&apos;s copy is missing its first pages. The citation checker covers far more, including federal and state court books that Harvard has scanned.</p></section>
        <section><h2>Is it still good law?</h2><p>We flag cases listed in <a className="link" href={getMeta('table')}>Congress&apos;s table of overruled decisions</a>, which runs to 2016, and later ones we found ourselves. That table does not say how much of a case is gone, so where only part was overruled we read the later case and say which part. That is not a full check. If there is no warning, it does not mean the case is safe to rely on.</p></section>
        <section><h2>Your documents</h2><p>PDFs and pasted text are read in your browser. The documents are not uploaded or saved. When you check citations, only the case names and citations go to our server. With an account, you can keep those results in your history. Do not put confidential client information anywhere on this site. See <Link className="link" href="/privacy">Privacy</Link> for the rest.</p></section>
        <section><h2>AI</h2><p>Nothing you do here is sent to an AI. The samples in Both sides and Flip the facts were drafted with help from an AI tool and have not been reviewed by a lawyer. Their quotes are matched word for word to our copy of each case. If we add live AI answers, they will be labeled and every quote will be checked first.</p></section>
        <section><h2>Using it for school</h2><p>This is a study tool, not legal advice. Follow your school&apos;s academic integrity policy, and ask your professor if you are not sure what is allowed.</p></section>
      </div></div>
    </>
  );
}
