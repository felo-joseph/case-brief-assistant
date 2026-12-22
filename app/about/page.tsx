import type { Metadata } from 'next';
import { PageHead } from '@/components/ui';
import { countCases, getMeta } from '@/lib/db';
export const metadata: Metadata = { title: 'Sources, privacy and limits' };
export const dynamic = 'force-static';
export default function Page() {
  return (
    <>
      <PageHead title="Sources, privacy and limits">What this site knows, what it does not, and what happens to your work.</PageHead>
      <div className="wrap"><div className="grid max-w-[44rem] gap-8 text-lg [&_h2]:text-2xl [&_h2]:font-semibold [&_p]:mt-2">
        <section><h2>Where the cases come from</h2><p>The library has {countCases()} U.S. Supreme Court cases. Cases up to June 2014 come from Harvard&apos;s <a className="link" href="https://case.law">Caselaw Access Project</a>. Later ones come from the <a className="link" href="https://www.supremecourt.gov/opinions/opinions.aspx">Supreme Court&apos;s own files</a>. It was last built on {getMeta('built')}.</p></section>
        <section><h2>What is missing</h2><p>Most Supreme Court cases, and every lower court case, are not in the library. One well-known gap is Buckley v. Valeo, 424 U.S. 1, which is missing from the Harvard files. The citation checker covers far more, including federal and state court books that Harvard has scanned.</p></section>
        <section><h2>Is it still good law?</h2><p>We flag cases listed in <a className="link" href={getMeta('table')}>Congress&apos;s table of overruled decisions</a>, which runs to 2016, and later ones we checked by hand. That is not a full check. If there is no warning, it does not mean the case is safe to rely on.</p></section>
        <section><h2>Your documents</h2><p>PDFs and pasted text are read in your browser. They are not uploaded and not saved. When you check citations, only the case names and citations go to our server. For lower court cases, the server asks Harvard for the volume, and nothing else.</p><p>Search words are sent to our server so it can answer. Do not put confidential client information anywhere on this site.</p></section>
        <section><h2>AI</h2><p>No part of this site uses AI right now. Both sides and Flip the facts show samples written by hand. When AI is added, its answers will be labeled and every quote will be checked against the case before you see it.</p></section>
        <section><h2>Using it for school</h2><p>This is a study tool, not legal advice. Follow your school&apos;s academic integrity policy, and ask your professor if you are not sure what is allowed.</p></section>
      </div></div>
    </>
  );
}
