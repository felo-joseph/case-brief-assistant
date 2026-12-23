import type { Metadata } from 'next';
import { PageHead } from '@/components/ui';
import { PaperWaiting } from '@/components/paper-check';
import { SignUpWall } from '@/components/sign-up-wall';
import { viewer } from '@/lib/auth';
import { usage } from '@/lib/usage';
import { Checker } from './checker';
export const metadata: Metadata = { title: 'Is this case real?' };
export default async function Page({ searchParams }: { searchParams: Promise<{ example?: string }> }) {
  const { example } = await searchParams;
  const { full, user } = await viewer(), pro = Boolean(user && (await usage())?.pro);
  return (
    <>
      <PageHead id="check" title="Is this case real?">AI tools sometimes invent cases that sound right. Drop in your paper, or paste what you have, and we will look up each citation.</PageHead>
      <div className="wrap grid items-start gap-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">{full ? <Checker example={example === '1'} pro={pro} /> : <SignUpWall title="Check your citations free" next="/check"><PaperWaiting />An account lets you check up to 80 citations at a time, as often as you like. Your paper stays on your device.</SignUpWall>}
        <section className="rounded-3xl bg-(--t) p-6 sm:p-8"><h2 className="text-2xl font-extrabold">What the answers mean</h2>
          <dl className="mt-4 grid gap-3 [&_dt]:text-lg [&_dt]:font-bold">
            <div><dt>Found</dt><dd>A case with that name starts at that page. It does not mean the case says what someone claims it says. Open it and read.</dd></div>
            <div><dt>Doesn&apos;t match</dt><dd>The citation is real but belongs to another case, or the page is wrong.</dd></div>
            <div><dt>Not found</dt><dd>We have that book and no case starts there. Treat it as a serious warning, not as proof.</dd></div>
            <div><dt>Could not check</dt><dd>Our free sources do not cover that book or page. Look it up in Westlaw, Lexis or your library.</dd></div>
          </dl></section>
      </div>
    </>
  );
}
