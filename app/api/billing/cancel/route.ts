import { after } from 'next/server';
import { badForm, field } from '@/lib/api';
import { origin, viewer } from '@/lib/auth';
import { CONTACT } from '@/lib/auth-config';
import { PRO_ON, changeEnding, leaveGift } from '@/lib/billing';
import { billingMail, longDay } from '@/lib/billing-mail';
import { MAIL_ON, sendMail } from '@/lib/mail';
import { ADMIN_KEY } from '@/lib/supabase/admin';
import { usage } from '@/lib/usage';

/** Cancels at the end of the paid time, or undoes that. Pro that nobody paid for ends at once. Stripe's news sends the email for a paid plan. */
export async function POST(req: Request) {
  const home = await origin(), to = (q: string) => Response.redirect(`${home}/account/billing${q}`, 303);
  if (badForm(req)) return new Response('Not allowed', { status: 403 });
  const { user } = await viewer();
  if (!user) return to('');
  const end = (await field(req, 'keep')) !== '1', plan = await usage();
  if (end && plan?.gift && ADMIN_KEY) {
    try { if (!(await leaveGift(user.id))) return to('?left=1'); } catch (e) { console.error('cancel failed', (e as Error).name); return to('?problem=1'); }
    const email = user.email;
    if (MAIL_ON && email) after(() => sendMail(email, billingMail({ kind: 'left', site: home, test: false, date: longDay(Date.now() / 1000), contact: CONTACT }), `left_${crypto.randomUUID()}`).catch((e) => console.error('cancel email failed', (e as Error).name)));
    return to('?left=1');
  }
  if (!PRO_ON) return to('');
  if (end && plan && !plan.pro) return to('?left=1'); // the second half of a double click, after the first already did it
  try { await changeEnding(user.id, end); return to(end ? '?canceled=1' : '?kept=1'); } catch (e) { console.error('cancel failed', (e as Error).name); return to('?problem=1'); }
}
