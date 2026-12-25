import { OneButton } from '@/components/one-button';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { applyCode, deleteAccount, logOut, saveProfile } from '@/app/auth/actions';
import { CodeForm, DeleteForm, ProfileForm } from '@/components/auth-forms';
import { PageHead } from '@/components/ui';
import { profile, viewer } from '@/lib/auth';
import { EMAIL_ON } from '@/lib/auth-config';
import { ExtraPack } from '@/components/extra-pack';
import { Meters } from '@/components/meters';
import { PRO_ON, TEST, catchUp } from '@/lib/billing';
import { canAdd, ranOut, usage } from '@/lib/usage';

export const metadata: Metadata = { title: 'Your account' };
const day = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export default async function Page({ searchParams }: { searchParams: Promise<{ pro?: string; problem?: string; session?: string | string[]; back?: string; pack?: string; code?: string }> }) {
  const { user } = await viewer();
  if (!user) redirect('/login?next=/account');
  const q = await searchParams;
  if (typeof q.session === 'string' && /^cs_\w{1,200}$/.test(q.session)) await catchUp(user.id, q.session, q.pack === '1'); else if (q.back) await catchUp(user.id);
  const [p, u] = await Promise.all([profile(user.id), usage()]);
  return (
    <>
      <PageHead title="Your account">Signed in as {user.email}.</PageHead>
      <div className="wrap"><div className="grid max-w-xl gap-12">
        <section aria-label="Your plan"><h2 className="text-2xl font-semibold">{u ? (u.pro ? 'Your plan: Pro' : 'Your plan: Free') : 'Your plan'}</h2>
          {q.problem && <p role="alert" className="mt-3 rounded-lg border-2 border-other bg-[#fbe9e9] p-4">That page did not open. Try again in a moment.</p>}
          {q.pro && <p role="status" className="mt-3 rounded-lg bg-[#e0f0e7] p-4">{u?.pro ? <strong>Welcome to Pro. Your new limits are ready.</strong> : <><strong>Thank you.</strong> Your payment is being confirmed. Reload this page in a minute.</>}</p>}
          {q.code && u?.pro && <p role="status" className="mt-3 rounded-lg bg-[#e0f0e7] p-4"><strong>Your code worked. You have Pro.</strong></p>}
          {q.pack && <p role="status" className="mt-3 rounded-lg bg-[#e0f0e7] p-4"><strong>Thank you.</strong> Your extras show below. If you do not see them yet, reload this page in a minute.</p>}
          {u ? <><p className="mt-2">{u.gift && u.pro ? `Given to you by the site${u.until ? ` until ${day(u.until)}` : ''}. There is nothing to pay${u.until ? ', and it does not turn into a paid plan' : ''}.` : u.pro && u.until ? `${u.ending ? 'Ends' : 'Renews'} on ${day(u.until)}.` : 'Your numbers start over on the 1st of each month.'}</p><Meters u={u} />
            {PRO_ON && canAdd(u) && ranOut(u) && !q.pack && <ExtraPack test={TEST} />}
            <div className="mt-6 flex flex-wrap gap-3">{!u.pro && <Link prefetch={false} className="btn" href="/pricing">See what Pro includes</Link>}{(u.pro || (u.billing && PRO_ON)) && <Link prefetch={false} className="btn-quiet px-5" href="/account/billing">Billing and receipts</Link>}{u.pro && !u.ending && <Link prefetch={false} className="btn-quiet px-5" href="/account/billing?cancel=1">Cancel Pro</Link>}{u.pro && u.ending && <Link prefetch={false} className="btn-quiet px-5" href="/account/billing">Keep Pro</Link>}</div>{u.pro && <p className="mt-3 text-[15px] text-soft">{u.ending ? 'You canceled Pro. After that day you are on Free, and everything you saved stays.' : 'If you cancel, you go back to Free and keep your account and everything in it.'}</p>}{!u.pro && <div className="mt-8 max-w-md"><CodeForm action={applyCode} /></div>}</>
            : <p role="alert" className="mt-2">We could not load your plan. Reload the page in a moment.</p>}</section>
        {p ? <ProfileForm action={saveProfile} email={user.email} value={p} /> : <p role="alert" className="rounded-lg border-2 border-other bg-[#fbe9e9] p-4">We could not load your details. Reload the page in a moment.</p>}
        <div className="flex flex-wrap gap-3 border-t border-line pt-8"><Link className="btn-quiet px-5" prefetch={false} href="/history">My History and notes</Link><OneButton action={logOut}><button className="btn-quiet px-5">Log out</button></OneButton>{EMAIL_ON && <Link className="btn-quiet px-5" href="/account/password">Change password</Link>}</div>
        <section className="border-t border-line pt-8"><h2 className="text-2xl font-semibold">Delete your account</h2><p className="mt-2">This removes your profile, email, history, notes and any mistake reports you sent. It cannot be undone.{u?.billing && ' If you pay for Pro, the payments stop too.'}</p>{u?.pro && !u.ending && <p className="mt-2">Only want to stop Pro? <Link className="link" prefetch={false} href="/account/billing?cancel=1">Cancel Pro</Link> and keep your account.</p>}<DeleteForm action={deleteAccount} /></section>
      </div></div>
    </>
  );
}
