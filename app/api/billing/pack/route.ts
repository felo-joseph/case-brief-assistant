import { badForm } from '@/lib/api';
import { origin, viewer } from '@/lib/auth';
import { PRO_ON, billingRow, packPrice, stripe } from '@/lib/billing';
import { canAdd, ranOut, usage } from '@/lib/usage';

/** One extra pack, paid once on Stripe's page. Only for paying Pro members who have run out of something. */
export async function POST(req: Request) {
  const home = await origin(), to = (path: string) => Response.redirect(path.startsWith('http') ? path : `${home}${path}`, 303);
  if (badForm(req)) return new Response('Not allowed', { status: 403 });
  const { user } = await viewer();
  if (!user) return to('/login?next=/account');
  const u = PRO_ON ? await usage() : null;
  if (!u || !canAdd(u) || !ranOut(u)) return to('/account');
  try {
    const customer = (await billingRow(user.id))?.customer;
    if (!customer) return to('/account');
    const s = await stripe().checkout.sessions.create({
      mode: 'payment', line_items: [{ price_data: packPrice(), quantity: 1 }], client_reference_id: user.id, customer, metadata: { pack: '1' },
      invoice_creation: { enabled: true, invoice_data: { metadata: { pack: '1' } } }, // so the receipt shows on the billing page
      success_url: `${home}/account?pack=1&session={CHECKOUT_SESSION_ID}`, cancel_url: `${home}/account`,
      custom_text: { submit: { message: 'You pay once. This does not renew.' } },
    });
    return to(s.url ?? '/account?problem=1');
  } catch (e) { console.error('pack checkout failed', (e as Error).name); return to('/account?problem=1'); }
}
