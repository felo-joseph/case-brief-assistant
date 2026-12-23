import 'server-only';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { AUTH_ON, SUPABASE } from './auth-config';
import { PRICE } from './plans';

const env = process.env;
const KEYS = { secret: env.STRIPE_SECRET_KEY ?? '', hook: env.STRIPE_WEBHOOK_SECRET ?? '', db: env.SUPABASE_SECRET_KEY ?? '' };
/** Stripe's test keys only accept made-up cards, so no money can move. */
export const TEST = /^(sk|rk)_test_/.test(KEYS.secret);
// Nobody can pay until the keys are set. Real payments also need the webhook, which is how we hear about renewals.
export const PRO_ON = AUTH_ON && Boolean(KEYS.secret && KEYS.db && (TEST || KEYS.hook));
/** Built from the price we show, so the two can never differ. */
export const priceFor = (every: unknown) => {
  const by = every === 'year' ? 'year' : 'month';
  return { currency: 'usd', unit_amount: PRICE[by] * 100, recurring: { interval: by }, product_data: { name: 'Future Jurist Pro' } } as const;
};
export function stripe() {
  const at = env.STRIPE_TEST_URL ? new URL(env.STRIPE_TEST_URL) : null; // only used by our own tests
  return new Stripe(KEYS.secret, { maxNetworkRetries: 1, timeout: 15_000, ...(at ? { host: at.hostname, port: at.port, protocol: 'http' as const } : {}) });
}
export function readEvent(body: string, signature: string) {
  if (!KEYS.hook) throw new Error('no webhook secret');
  return stripe().webhooks.constructEvent(body, signature, KEYS.hook);
}
/** Can change any row, so it is used only here and never with something a visitor typed. */
export const admin = () => createClient(SUPABASE.url, KEYS.db, { auth: { persistSession: false, autoRefreshToken: false } });

export async function billingRow(userId: string): Promise<{ customer: string | null; subscription: string | null; status: string } | null> {
  const { data, error } = await admin().from('subscriptions').select('customer, subscription, status, test').eq('user_id', userId).maybeSingle();
  if (error) throw new Error('could not read the plan');
  return data && data.test === TEST ? data : null; // test customers do not exist in live mode
}
export const idOf = (x: string | { id: string } | null | undefined) => (typeof x === 'string' ? x : x?.id ?? null);
/** Asks Stripe how the subscription stands now, so events that arrive late or twice do no harm. */
export async function syncSubscription(id: string): Promise<Stripe.Subscription> {
  const s = await stripe().subscriptions.retrieve(id);
  const user = s.metadata.user_id;
  if (!user) return s;
  const item = s.items.data[0];
  const old = await billingRow(user);
  const live = ['active', 'trialing', 'past_due'].includes(s.status);
  // An old subscription ending must not switch off a newer one.
  if (old?.subscription && old.subscription !== s.id && !live) return s;
  // While a payment is failing, Pro stays on for a week from the start of the unpaid month.
  const until = s.status === 'past_due' ? item.current_period_start + 7 * 86_400 : item.current_period_end;
  const { error } = await admin().from('subscriptions').upsert({ user_id: user, status: s.status, until: new Date(until * 1000).toISOString(), ending: s.cancel_at_period_end || Boolean(s.cancel_at), customer: idOf(s.customer), subscription: s.id, test: TEST, updated_at: new Date().toISOString() });
  // 23503 means the account was deleted. There is nothing left to update.
  if (error && error.code !== '23503') throw new Error('could not save the plan');
  return s;
}
/** Checks with Stripe when someone comes back from paying or from Stripe's own pages, so the plan is right at once. */
export async function catchUp(userId: string, session?: string) {
  if (!PRO_ON) return;
  try {
    let id: string | null | undefined;
    if (session) { const s = await stripe().checkout.sessions.retrieve(session); id = s.client_reference_id === userId ? idOf(s.subscription) : null; }
    else id = (await billingRow(userId))?.subscription;
    if (id) await syncSubscription(id);
  } catch (e) { console.error('billing catch-up failed', (e as Error).name); }
}
export type Payment = { id: string; when: number; cents: number; currency: string; status: 'paid' | 'open' | 'other'; what: string; page: string | null; pdf: string | null };
export type Money = { payments: Payment[]; refunds: { id: string; when: number; cents: number; currency: string; page: string | null }[]; now: { cents: number | null; every: string; late: boolean } | null };
/** Everything the billing page shows, straight from Stripe. null when Stripe did not answer. */
export async function moneyFor(userId: string): Promise<Money | null> {
  try {
    const row = await billingRow(userId);
    if (!row?.customer) return { payments: [], refunds: [], now: null };
    const s = stripe(), customer = row.customer, on = row.subscription && row.status !== 'canceled' ? row.subscription : null;
    const [bills, charges, sub] = await Promise.all([s.invoices.list({ customer, limit: 100 }), s.charges.list({ customer, limit: 100 }), on ? s.subscriptions.retrieve(on) : null]);
    const price = sub?.items.data[0]?.price;
    return {
      payments: bills.data.filter((i) => i.status !== 'draft' && i.status !== 'void').map((i) => ({ id: i.id!, when: i.status_transitions.paid_at ?? i.created, cents: i.status === 'paid' ? i.amount_paid : i.amount_due, currency: i.currency, status: i.status === 'paid' ? 'paid' : i.status === 'open' ? 'open' : 'other', what: i.lines.data[0]?.description ?? 'Future Jurist Pro', page: i.hosted_invoice_url ?? null, pdf: i.invoice_pdf ?? null })),
      refunds: charges.data.filter((c) => c.amount_refunded > 0).map((c) => ({ id: c.id, when: c.created, cents: c.amount_refunded, currency: c.currency, page: c.receipt_url })),
      now: price ? { cents: price.unit_amount, every: price.recurring?.interval === 'year' ? 'year' : 'month', late: sub?.status === 'past_due' } : null,
    };
  } catch (e) { console.error('billing page failed', (e as Error).name); return null; }
}
/** Stops at the end of what was paid for. If the last payment failed there is nothing paid left, so it stops now. */
export async function changeEnding(userId: string, end: boolean) {
  const id = (await billingRow(userId))?.subscription;
  if (!id) throw new Error('no plan to change');
  const s = await stripe().subscriptions.retrieve(id);
  if (end && s.status === 'past_due') await stripe().subscriptions.cancel(id);
  else if (end) await stripe().subscriptions.update(id, { cancel_at_period_end: true });
  else await stripe().subscriptions.update(id, s.cancel_at_period_end ? { cancel_at_period_end: false } : { cancel_at: '' });
  await syncSubscription(id);
}
/** Stops the payments before an account is deleted. */
export async function stopPaying(userId: string) {
  const row = await billingRow(userId);
  if (row?.subscription && row.status !== 'canceled') await stripe().subscriptions.cancel(row.subscription);
}
