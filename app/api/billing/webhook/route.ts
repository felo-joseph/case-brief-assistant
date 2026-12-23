import type Stripe from 'stripe';
import { origin } from '@/lib/auth';
import { PRO_ON, readEvent } from '@/lib/billing';
import { handleEvent } from '@/lib/billing-events';

/** Stripe calls this when something changes. The signature proves it is Stripe. */
export async function POST(req: Request) {
  if (!PRO_ON) return new Response('Off', { status: 503 });
  let event: Stripe.Event;
  try { event = readEvent(await req.text(), req.headers.get('stripe-signature') ?? ''); } catch { return new Response('Bad signature', { status: 400 }); }
  // A failure here returns an error, so Stripe tries again later.
  try { await handleEvent(event, await origin()); } catch (e) { console.error(`billing event ${event.type} failed`, (e as Error).message); return new Response('Try again', { status: 500 }); }
  return new Response('ok');
}
