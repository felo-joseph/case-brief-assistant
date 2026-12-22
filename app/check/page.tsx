import type { Metadata } from 'next';
import { PageHead } from '@/components/ui';
import { Checker } from './checker';
export const metadata: Metadata = { title: 'Is this case real?' };
export default function Page() {
  return (
    <>
      <PageHead title="Is this case real?">AI tools sometimes invent cases that sound right. Paste what you have and we will look up each citation.</PageHead>
      <div className="wrap"><Checker />
        <section className="mt-14 max-w-3xl border-t border-line pt-6"><h2 className="text-2xl font-semibold">What the answers mean</h2>
          <dl className="mt-4 grid gap-3 [&_dt]:font-semibold [&_dd]:text-soft">
            <div><dt>Found</dt><dd>A case with that name starts at that page. It does not mean the case says what someone claims it says. Open it and read.</dd></div>
            <div><dt>Doesn&apos;t match</dt><dd>The citation is real but belongs to another case, or the page is wrong.</dd></div>
            <div><dt>Not found</dt><dd>We have that book and no case starts there. Treat it as a serious warning, not as proof.</dd></div>
            <div><dt>Could not check</dt><dd>Our free sources do not cover that book or page. Look it up in Westlaw, Lexis or your library.</dd></div>
          </dl></section>
      </div>
    </>
  );
}
