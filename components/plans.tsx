'use client';
import { useState } from 'react';
import Link from 'next/link';
import { wantPro } from '@/app/auth/actions';
import { Icon } from '@/components/icons';
import { AUTH_ON } from '@/lib/auth-config';
import { LIMITS, PAPERS, PRICE, type Plan } from '@/lib/plans';
import { useSignedIn } from '@/lib/signed-in';

type Now = { pro: boolean; told: boolean } | null;
const ROWS = [['precedent', 'precedent searches'], ['ask', 'questions'], ['brief', 'case briefs'], ['practice', 'rounds with a judge'], ['guidance', 'Legal Guidance lookups']] as const;
function Numbers({ plan }: { plan: Plan }) {
  return <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5">{ROWS.filter(([k]) => LIMITS[plan][k] > 0).map(([k, label]) => <div key={k} className="flex flex-col-reverse justify-end border-t-2 border-ink pt-2"><dt className="leading-snug font-semibold">{plan === 'free' && k === 'practice' ? 'round with a judge' : label}</dt><dd className="font-display text-5xl leading-none font-extrabold sm:text-6xl">{LIMITS[plan][k]}</dd></div>)}</dl>;
}
const Tick = ({ children }: { children: React.ReactNode }) => <li className="flex gap-3"><svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 size-6 flex-none" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.500l4.500 4.500L19 7.500" /></svg><span>{children}</span></li>;

/** The two plans, drawn the same way so the numbers can be compared at a glance. `now` is what this person has, when we know. */
export function Plans({ onSale, test = false, cases, now = null }: { onSale: boolean; test?: boolean; cases: number; now?: Now }) {
  const [year, setYear] = useState(false);
  const member = useSignedIn();
  return (
    <div className="grid items-start gap-6 text-ink lg:grid-cols-[1fr_1.15fr]">
      <section aria-label="Free plan" className="rounded-3xl bg-white p-6 sm:p-9 lg:mt-12">
        <h3 className="text-3xl font-extrabold">Free</h3>
        <p className="mt-3 flex items-baseline gap-2"><span className="font-display text-6xl leading-none font-extrabold">$0</span><span className="text-lg">for good</span></p>
        <p className="mt-6 font-bold">Every month</p>
        <div className="-mt-4"><Numbers plan="free" /></div>
        <ul className="mt-7 grid gap-3"><Tick>Read all {cases.toLocaleString('en-US')} cases in full</Tick><Tick>Check citations with no monthly limit, one PDF at a time</Tick><Tick>Highlight briefs, take notes and sort cases by course</Tick></ul>
        <p className="mt-8">{now ? <span className="font-bold">{now.pro ? 'Included in your Pro plan' : 'This is your plan now'}</span> : member ? <Link prefetch={false} className="btn-quiet w-full" href="/account">See what you have used</Link> : <Link prefetch={false} className="btn min-h-14 w-full text-lg" href="/signup">Sign up free</Link>}</p>
      </section>
      <section aria-label="Pro plan" className="relative overflow-clip rounded-3xl bg-sun p-6 shadow-2xl sm:p-9">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-4xl font-extrabold">Pro</h3>
          <fieldset className="flex rounded-xl bg-white/60 p-1"><legend className="sr-only">Pay by the month or the year</legend>{([[false, 'Monthly'], [true, 'Yearly']] as const).map(([v, label]) => <label key={label} className="cursor-pointer rounded-lg px-4 py-2 font-bold has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-ink"><input type="radio" name="every" className="sr-only" checked={year === v} onChange={() => setYear(v)} />{label}</label>)}</fieldset>
        </div>
        <p className="mt-3 flex flex-wrap items-baseline gap-x-2"><span className="font-display text-7xl leading-none font-extrabold">${year ? PRICE.year : PRICE.month}</span><span className="text-lg">{year ? 'a year' : 'a month'}</span></p>
        <p className="mt-2 min-h-7 font-semibold">{year && `Works out to $${(PRICE.year / 12).toFixed(2)} a month, so you save $${PRICE.month * 12 - PRICE.year} a year. `}Cancel anytime.</p>
        <p className="mt-5 font-bold">Every month</p>
        <div className="-mt-4"><Numbers plan="pro" /></div>
        <ul className="mt-7 grid gap-3"><Tick>Everything in Free</Tick><Tick>Check up to {PAPERS.pro} papers for fake citations at once</Tick><Tick>Legal Guidance: how a legal situation usually works, with deadlines and sources</Tick><Tick>Argue in front of a practice judge up to 30 times a month, with notes on every answer</Tick><Tick>Search with longer documents, up to about 40,000 words</Tick></ul>
        <div className="mt-8">
          {onSale && test && !now?.pro && <p role="note" className="mb-4 rounded-xl bg-white p-4"><strong>Test mode. No real money moves.</strong> Do not use a real card. On the next page, type 4242 4242 4242 4242, any future date and any three digits.</p>}
          {onSale && !now?.pro && <p className="mb-4">You pay ${year ? `${PRICE.year} today and every year` : `${PRICE.month} today and every month`} until you cancel. Cancel in two clicks on your billing page. <Link prefetch={false} className="underline underline-offset-4" href="/terms#paying">Terms</Link></p>}
          {now?.pro ? <Link prefetch={false} className="btn min-h-14 w-full bg-ink! text-lg" href="/account">You have Pro. See your plan</Link>
            : onSale ? (member ? <form action="/api/billing/checkout" method="post"><input type="hidden" name="every" value={year ? 'year' : 'month'} /><button className="btn min-h-14 w-full bg-ink! text-lg">Get Pro</button></form> : <Link prefetch={false} className="btn min-h-14 w-full bg-ink! text-lg" href="/signup?next=/pricing">Sign up, then get Pro</Link>)
            : now?.told ? <form action={wantPro}><input type="hidden" name="on" value="0" /><p role="status" className="text-lg font-bold">You are on the list. We will email you once when Pro opens.</p><button className="mt-2 min-h-11 font-semibold underline underline-offset-4">Take me off the list</button></form>
            : AUTH_ON && <><p className="mb-3 font-bold">Pro is not on sale yet.</p>{member ? <form action={wantPro}><button className="btn min-h-14 w-full bg-ink! text-lg">Email me when it opens</button></form> : <Link prefetch={false} className="btn min-h-14 w-full bg-ink! text-lg" href="/signup?next=/pricing">Sign up to hear when it opens</Link>}</>}
        </div>
      </section>
    </div>
  );
}
/** The last thing on the home page. It has to do something useful for everyone, signed in or not. */
export function LastStep() {
  const member = useSignedIn();
  return member || !AUTH_ON
    ? <><Link className="btn" href="/precedent">Find Precedent</Link><Link className="btn-quiet border-white! text-ink" href="/cases">Read a case</Link></>
    : <><Link prefetch={false} className="btn" href="/signup">Sign up free</Link><Link prefetch={false} className="btn-quiet border-white! text-ink" href="/login">Log in</Link></>;
}
/** The main button at the top. Members go to a tool, not to a sign-up form. */
export function StartButton() {
  const member = useSignedIn();
  return member || !AUTH_ON ? <Link className="btn-sun min-h-14 px-7 text-lg" href="/precedent">Find Precedent<Icon name="arrow" size={22} /></Link> : <Link prefetch={false} className="btn-sun min-h-14 px-7 text-lg" href="/signup">Sign up free<Icon name="arrow" size={22} /></Link>;
}
