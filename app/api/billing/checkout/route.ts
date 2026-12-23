import { badForm } from '@/lib/api';
import { origin, viewer } from '@/lib/auth';
import { PRO_ON, billingRow, priceFor, stripe } from '@/lib/billing';
import { usage } from '@/lib/usage';

/** Sends a signed-in person to Stripe's own payment page. We never see a card number. */
export async function POST(req: Request) {
  const home = await origin();
  const to = (path: string) => Response.redirect(path.startsWith('http') ? path : `${home}${path}`, 303);
  if (badForm(req)) return new Response('Not allowed', { status: 403 });
  const { user } = await viewer();
  if (!user) return to('/signup?next=/pricing');
  if (!PRO_ON) return to('/pricing');
  const plan = await usage();
  if (!plan) return to('/pricing?problem=1');
  if (plan.pro) return to('/account');
  const every = (await req.formData()).get('every');
  try {
    const customer = (await billingRow(user.id))?.customer;
    const s = await stripe().checkout.sessions.create({
      mode: 'subscription', line_items: [{ price_data: priceFor(every), quantity: 1 }], client_reference_id: user.id,
      ...(customer ? { customer } : { customer_email: user.email }), subscription_data: { metadata: { user_id: user.id } },
      success_url: `${home}/account?pro=1&session={CHECKOUT_SESSION_ID}`, cancel_url: `${home}/pricing`, allow_promotion_codes: true,
      custom_text: { submit: { message: 'Cancel anytime from your account page. You keep Pro until the end of the time you paid for.' } },
    });
    return to(s.url ?? '/pricing?problem=1');
  } catch (e) { console.error('checkout failed', (e as Error).name); return to('/pricing?problem=1'); }
}
