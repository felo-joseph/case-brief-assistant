import { badForm } from '@/lib/api';
import { origin, viewer } from '@/lib/auth';
import { PRO_ON, billingRow, stripe } from '@/lib/billing';

/** Stripe's own page for changing a card, seeing receipts or canceling. */
export async function POST(req: Request) {
  const home = await origin();
  if (badForm(req)) return new Response('Not allowed', { status: 403 });
  const { user } = await viewer();
  if (!user || !PRO_ON) return Response.redirect(`${home}/account`, 303);
  try {
    const customer = (await billingRow(user.id))?.customer;
    if (!customer) return Response.redirect(`${home}/account`, 303);
    return Response.redirect((await stripe().billingPortal.sessions.create({ customer, return_url: `${home}/account/billing?back=1` })).url, 303);
  } catch (e) { console.error('portal failed', (e as Error).name); return Response.redirect(`${home}/account/billing?problem=1`, 303); }
}
