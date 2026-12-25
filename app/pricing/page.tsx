import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { applyCode } from '@/app/auth/actions';
import { CodeForm } from '@/components/auth-forms';
import { Plans } from '@/components/plans';
import { viewer } from '@/lib/auth';
import { PRO_ON, TEST } from '@/lib/billing';
import { countAll } from '@/lib/db';
import { PACK_PRICE } from '@/lib/plans';
import { usage } from '@/lib/usage';
export const metadata: Metadata = { title: 'Pricing' };
const QUESTIONS = [
  ['When do my numbers start over?', 'On the 1st of every month, for both plans. Unused monthly ones do not carry over.'],
  ['What counts as one?', 'One precedent search, one new question, one brief you open, one round with the judge or one Legal Guidance lookup. Opening something again from My History costs nothing, and neither do prepared answers.'],
  ['Why does Free have limits?', 'Searches, briefs and answers use AI, and each one costs us money. Reading cases, checking citations and taking notes do not, so those have no monthly limit.'],
  ['What if I run out on Pro?', `Most people will not. If you do, you can add one pack for $${PACK_PRICE} from your account page. It is about half a month of Pro. You pay once, and the extras stay until you use them, as long as you have Pro.`],
  ['What is Practice with a judge?', 'A Pro tool in Find Precedent. After you find cases for the case you added, an AI judge who knows your facts asks you five hard questions about it. You get notes after each answer.'],
  ['What is Legal Guidance?', 'A Pro tool for real situations, such as being sued or getting a legal notice. It explains how that kind of situation usually works in your state, with deadlines and sources. It is general information and does not replace a lawyer.'],
  ['How do codes work?', 'A code gives you Pro for a set time without a card. Your account page shows the day it ends. Then you go back to Free, and nothing is charged.'],
  ['How do I cancel Pro?', 'Cancel anytime in a few clicks from your account page. If you paid, you keep Pro until the end of what you paid for, and we show you the exact date. If you had it from a code, it ends right away. Then you are on Free, and you can get Pro again whenever you want. Your notes, highlights and history stay. My Courses is hidden, but your courses are saved and come back if you do.'],
  ['Who sees my card?', 'Stripe, the company that will handle payments. Your card number never reaches this site.'],
];
export default async function Page({ searchParams }: { searchParams: Promise<{ problem?: string }> }) {
  const { user } = await viewer();
  const now = user ? await usage() : null;
  const { problem } = await searchParams;
  return (
    <div className="flush">
      <section className="relative isolate overflow-clip bg-[#0e1040] text-white">
        <Image src="/photos/columns.jpg" alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-25" />
        <div className="wrap py-14 sm:py-20">
          <h1 className="max-w-[18ch] text-5xl sm:text-6xl">Start free. Go Pro when it counts.</h1>
          <p className="mt-4 mb-10 max-w-[50ch] text-xl">Free covers a class or two. Pro is for moot court season, big papers and weeks with a case due every day.</p>
          {problem && <p role="alert" className="mb-8 max-w-3xl rounded-xl bg-white p-4 text-ink">That did not go through, and nothing was charged. Try again in a moment.</p>}
          <Plans onSale={PRO_ON} test={TEST} cases={countAll()} now={now} />
          {!now?.pro && <div className="mt-8 max-w-lg rounded-3xl bg-white p-6 text-ink">{user ? <CodeForm action={applyCode} /> : <p><strong>Have a code for Pro?</strong> <Link className="link" href="/signup?next=/pricing">Sign up free</Link> first, then come back to this page and type it in.</p>}</div>}
        </div>
      </section>
      <section className="wrap max-w-4xl! py-14 sm:py-20"><h2 className="text-4xl">Questions about the plans</h2><dl className="mt-6 grid gap-7 text-lg">{QUESTIONS.map(([q, a]) => <div key={q}><dt className="text-xl font-bold">{q}</dt><dd className="mt-1 max-w-[62ch]">{a}</dd></div>)}</dl><p className="mt-8">See <Link className="link" href="/privacy">what we save and why</Link> and our <Link className="link" href="/terms">Terms of Service</Link>.</p></section>
    </div>
  );
}
