import type Stripe from 'stripe';
import { PRO_ON, readEvent, syncSubscription } from '@/lib/billing';

/** Stripe calls this when something changes. The signature proves it is Stripe. */
export async function POST(req: Request) {
  if (!PRO_ON) return new Response('Off', { status: 503 });
  let event: Stripe.Event;
  try { event = readEvent(await req.text(), req.headers.get('stripe-signature') ?? ''); } catch { return new Response('Bad signature', { status: 400 }); }
  const o = event.data.object;
  const id = o.object === 'subscription' ? o.id : o.object === 'checkout.session' ? (typeof o.subscription === 'string' ? o.subscription : o.subscription?.id) : null;
  // A failure here returns an error, so Stripe tries again later.
  if (id) try { await syncSubscription(id); } catch (e) { console.error('billing sync failed', (e as Error).message); return new Response('Try again', { status: 500 }); }
  return new Response('ok');
}
