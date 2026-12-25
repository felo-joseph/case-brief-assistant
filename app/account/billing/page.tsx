import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ADMIN_KEY } from '@/lib/supabase/admin';
import { PageHead } from '@/components/ui';
import { viewer } from '@/lib/auth';
import { CONTACT } from '@/lib/auth-config';
import { PRO_ON, TEST, catchUp, moneyFor, type Payment } from '@/lib/billing';
import { longDay, money } from '@/lib/billing-mail';
import { MAIL_ON } from '@/lib/mail';
import { usage } from '@/lib/usage';

export const metadata: Metadata = { title: 'Billing' };
const STATUS: Record<Payment['status'], string> = { paid: 'Paid', open: 'Not paid yet', other: 'Not paid' };
const out = { target: '_blank', rel: 'noreferrer', className: 'link inline-flex min-h-11 items-center font-semibold' };
export default async function Page({ searchParams }: { searchParams: Promise<{ canceled?: string; left?: string; kept?: string; problem?: string; back?: string; cancel?: string }> }) {
  const { user } = await viewer();
  if (!user) redirect('/login?next=/account/billing');
  const q = await searchParams;
  if (q.back) await catchUp(user.id); // they may have changed something on Stripe's page
  const [u, m] = await Promise.all([usage(), PRO_ON ? moneyFor(user.id) : null]);
  const paying = u?.pro && !u.gift && u.until;
  return (
    <>
      <PageHead title="Billing">Your plan, your payments and your receipts.</PageHead>
      <div className="wrap"><div className="grid max-w-3xl gap-12">
        <section aria-label="Your plan">
          <p><Link className="link" href="/account">Back to your account</Link></p>
          {q.problem && <p role="alert" className="mt-4 rounded-lg border-2 border-other bg-[#fbe9e9] p-4">That did not work, and nothing was changed. Try again in a moment.</p>}
          {q.canceled && <p role="status" className="mt-4 rounded-lg bg-[#e0f0e7] p-4"><strong>Pro is canceled.</strong> You will not be charged again.{MAIL_ON && ' We are emailing you a confirmation.'}</p>}
          {q.left && u && !u.pro && <p role="status" className="mt-4 rounded-lg bg-[#e0f0e7] p-4"><strong>Pro is canceled. You are on Free now.</strong> You will not be charged.{MAIL_ON && ' We are emailing you a confirmation.'}</p>}
          {q.kept && u?.pro && !u.ending && <p role="status" className="mt-4 rounded-lg bg-[#e0f0e7] p-4"><strong>You are keeping Pro.</strong> Your plan will renew as before.</p>}
          {TEST && PRO_ON && <p role="note" className="mt-4 rounded-lg bg-[#fbf0d5] p-4"><strong>Test mode.</strong> Payments listed here are practice ones. No real money moved.</p>}
          <h2 className="mt-6 text-2xl font-semibold">{u ? `Your plan: ${u.pro ? 'Pro' : 'Free'}` : 'Your plan'}</h2>
          {!u ? <p role="alert" className="mt-2">We could not load your plan. Reload the page in a moment.</p>
            : paying ? <>
              <p className="mt-2 text-lg">{m?.now?.cents != null && <>{money(m.now.cents)} a {m.now.every}. </>}{u.ending ? <>Canceled. You keep Pro until <strong>{longDay(u.until!)}</strong>, then your account goes back to Free.</> : m?.now?.late ? <span className="text-other">Your last payment did not go through. Change your card by <strong>{longDay(u.until!)}</strong> to keep Pro.</span> : <>Renews on <strong>{longDay(u.until!)}</strong>. Cancel anytime.</>}</p>
              <div className="mt-5 flex flex-wrap items-start gap-3">
                <form action="/api/billing/portal" method="post"><button className="btn-quiet px-5">Change card</button></form>
                {u.ending ? <form action="/api/billing/cancel" method="post"><input type="hidden" name="keep" value="1" /><button className="btn">Keep Pro</button></form>
                  : <details open={Boolean(q.cancel)} className="max-w-md"><summary className="btn-quiet cursor-pointer px-5">Cancel Pro</summary><form action="/api/billing/cancel" method="post" className="mt-3 rounded-xl border-2 border-line p-5"><p>{m?.now?.late ? 'Your last payment did not go through, so Pro ends right away and we stop trying your card. Your account' : <>You keep Pro until <strong>{longDay(u.until!)}</strong>, and you will not be charged again. After that your account</>} goes back to Free. Your notes, briefs and history stay, and you can get Pro again anytime.</p><button className="btn mt-4 bg-other!">Yes, cancel Pro</button></form></details>}
              </div></>
            : u.pro ? <><p className="mt-2 text-lg">Given to you by the site{u.until && <> until <strong>{longDay(u.until)}</strong></>}. There is nothing to pay.</p>
              {ADMIN_KEY && <details open={Boolean(q.cancel)} className="mt-5 max-w-md"><summary className="btn-quiet cursor-pointer px-5">Cancel Pro</summary><form action="/api/billing/cancel" method="post" className="mt-3 rounded-xl border-2 border-line p-5"><p>Your account goes back to Free <strong>right away</strong>. Your notes, briefs and history stay. If you used a code, it will not work a second time, so to get Pro again you would pay for it.</p><button className="btn mt-4 bg-other!">Yes, cancel Pro</button></form></details>}</>
            : <><p className="mt-2 text-lg">You are not paying for anything.</p><p className="mt-4"><Link prefetch={false} className="btn" href="/pricing">{q.left || u.billing ? 'Get Pro again' : 'See what Pro includes'}</Link></p></>}
        </section>
        <section><h2 className="text-2xl font-semibold">Payment history</h2>
          {!PRO_ON ? <p className="mt-2 text-soft">Pro is not on sale yet, so there are no payments.</p> : !m ? <p role="alert" className="mt-2 rounded-lg border-2 border-other bg-[#fbe9e9] p-4">We could not load your payments. Reload the page in a moment.</p>
            : m.payments.length ? <ul className="mt-3 divide-y divide-line border-y border-line">{m.payments.map((p) => (
              <li key={p.id} className="grid gap-x-6 py-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><p className="text-lg"><strong>{money(p.cents, p.currency)}</strong> <span className={p.status === 'paid' ? 'text-[#0b7a43]' : 'font-semibold text-other'}>{STATUS[p.status]}</span></p><p className="text-soft">{longDay(p.when)}. {p.what}</p></div><p className="flex flex-wrap gap-x-5">{p.page && <a {...out} href={p.page}>{p.status === 'open' ? 'Pay it' : 'Receipt'}<span className="sr-only"> for {longDay(p.when)}, opens in a new tab</span></a>}{p.pdf && <a {...out} href={p.pdf}>Invoice PDF<span className="sr-only"> for {longDay(p.when)}</span></a>}</p></li>))}</ul>
            : <p className="mt-2 text-soft">No payments yet. When you pay, the invoice and receipt will be here to download.</p>}
          {m && m.refunds.length > 0 && <><h3 className="mt-8 text-xl font-semibold">Refunds</h3><ul className="mt-3 divide-y divide-line border-y border-line">{m.refunds.map((r) => <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-6 py-3"><p><strong>{money(r.cents, r.currency)}</strong> back from your payment on {longDay(r.when)}</p>{r.page && <a {...out} href={r.page}>Receipt<span className="sr-only"> for the refund, opens in a new tab</span></a>}</li>)}</ul></>}
          {MAIL_ON && <p className="mt-4 text-soft">We also email {user.email} after every payment, renewal, change, cancellation and refund, and about a month before a yearly plan renews.</p>}
          {CONTACT && <p className="mt-2 text-soft">Something wrong with a payment? Write to <a className="link" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>}
        </section>
      </div></div>
    </>
  );
}
