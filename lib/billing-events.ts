import 'server-only';
import type Stripe from 'stripe';
import { CONTACT } from './auth-config';
import { TEST, admin, givePack, idOf, stripe, syncSubscription, takePack } from './billing';
import { billingMail, longDay, money, planName, type MailFacts } from './billing-mail';
import { MAIL_ON, sendMail } from './mail';

type Note = { once?: string; customer: string | null; facts: Omit<MailFacts, 'site' | 'test' | 'contact'> };
const every = (s: Stripe.Subscription | null | undefined) => planName(s?.items.data[0]?.price?.recurring?.interval);
const subOf = (i: Stripe.Invoice) => idOf(i.parent?.subscription_details?.subscription);
const ends = (s: Stripe.Subscription) => longDay(s.cancel_at ?? s.items.data[0].current_period_end);
/** The dates this invoice pays for. A change of plan has several lines, so the latest one wins. */
function period(i: Stripe.Invoice) {
  const p = i.lines.data.map((l) => l.period).sort((a, b) => b.end - a.end)[0];
  return p ? `${longDay(p.start)} to ${longDay(p.end)}` : undefined;
}
/** Works out which email an event calls for. Most events call for none. */
async function noteFor(event: Stripe.Event, sub: Stripe.Subscription | null): Promise<Note | null> {
  const plan = every(sub);
  if (event.type === 'invoice.paid' || event.type === 'invoice.payment_failed') {
    const i = await stripe().invoices.retrieve(event.data.object.id!), first = i.billing_reason === 'subscription_create';
    if (i.metadata?.pack === '1') return event.type === 'invoice.paid' ? { customer: idOf(i.customer), facts: { kind: 'extra', amount: money(i.amount_paid, i.currency), date: longDay(i.status_transitions.paid_at ?? event.created), receipt: i.hosted_invoice_url } } : null;
    const base = { plan, period: period(i), receipt: i.hosted_invoice_url }, customer = idOf(i.customer);
    // A card refused on the payment page is shown there and then, and no plan has started.
    if (event.type === 'invoice.payment_failed') return first ? null : { customer, facts: { ...base, kind: 'failed', amount: money(i.amount_due, i.currency), date: longDay(event.created), retry: i.next_payment_attempt ? longDay(i.next_payment_attempt) : undefined } };
    if (!i.amount_paid && !first) return null;
    return { customer, facts: { ...base, kind: first ? 'started' : i.billing_reason === 'subscription_cycle' ? 'renewed' : 'receipt', amount: money(i.amount_paid, i.currency), date: longDay(i.status_transitions.paid_at ?? event.created) } };
  }
  // Stripe sends this ahead of every renewal. How many days ahead is a setting in Stripe, and it should be 30.
  if (event.type === 'invoice.upcoming') {
    const i = event.data.object, item = sub?.items.data[0];
    if (!sub || item?.price.recurring?.interval !== 'year' || sub.status !== 'active' || sub.cancel_at_period_end || sub.cancel_at) return null;
    const end = item.current_period_end, days = Math.round((end - event.created) / 86_400);
    if (days < 15 || days > 45) console.warn(`yearly reminder went out ${days} days ahead, not 15 to 45: check Stripe's upcoming renewal setting`);
    // Stripe can send this more than once for the same renewal. One email is enough.
    return { once: `renewing_${sub.id}_${end}`, customer: idOf(i.customer), facts: { kind: 'renewing', plan, amount: money(i.amount_due, i.currency), date: longDay(end), period: period(i) } };
  }
  if (event.type === 'refund.created') {
    const r = event.data.object, id = idOf(r.charge); if (!id) return null;
    const c = await stripe().charges.retrieve(id), payment = idOf(c.payment_intent);
    if (c.refunded && payment) await takePack(payment);
    return { customer: idOf(c.customer), facts: { kind: 'refunded', amount: money(r.amount, r.currency), date: longDay(r.created), receipt: c.receipt_url } };
  }
  if (event.type === 'customer.subscription.deleted') return { customer: idOf(event.data.object.customer), facts: { kind: 'ended', plan, date: longDay(event.created) } };
  if (event.type === 'customer.subscription.updated') {
    const now = event.data.object, old = event.data.previous_attributes as Partial<Stripe.Subscription> | undefined, customer = idOf(now.customer), date = longDay(event.created);
    if (!old) return null;
    const is = now.cancel_at_period_end || Boolean(now.cancel_at), was = (old.cancel_at_period_end ?? now.cancel_at_period_end) || Boolean('cancel_at' in old ? old.cancel_at : now.cancel_at);
    if (is !== was) return { customer, facts: { kind: is ? 'canceled' : 'resumed', plan: every(now), date, until: ends(now) } };
    const a = old.items?.data?.[0]?.price, b = now.items.data[0]?.price;
    if (a && b && (a.unit_amount !== b.unit_amount || a.recurring?.interval !== b.recurring?.interval)) return { customer, facts: { kind: 'changed', plan: every(now), date, amount: b.unit_amount === null ? undefined : `${money(b.unit_amount, b.currency)} a ${b.recurring?.interval}`, period: `${longDay(now.items.data[0].current_period_start)} to ${longDay(now.items.data[0].current_period_end)}` } };
  }
  return null;
}
/** Brings the plan up to date, then sends the email. Anything that throws is tried again by Stripe. */
export async function handleEvent(event: Stripe.Event, site: string) {
  const o = event.data.object;
  const id = o.object === 'subscription' ? o.id : o.object === 'checkout.session' ? idOf(o.subscription) : o.object === 'invoice' ? subOf(o) : null;
  const sub = id ? await syncSubscription(id) : null;
  if (o.object === 'checkout.session' && o.mode === 'payment') await givePack(o.id);
  const note = await noteFor(event, sub);
  if (!note?.customer) return;
  if (!MAIL_ON) { console.warn(`billing email not sent, no mail service: ${note.facts.kind}`); return; }
  const once = note.once ?? event.id;
  const done = await admin().from('billing_emails').select('event').eq('event', once).maybeSingle();
  if (done.error) throw new Error('could not read the email record');
  if (done.data) return;
  const c = await stripe().customers.retrieve(note.customer);
  if (c.deleted || !c.email) return;
  const mail = billingMail({ ...note.facts, site, test: TEST, contact: CONTACT });
  await sendMail(c.email, mail, once);
  const row = { event: once, kind: note.facts.kind, subject: mail.subject, customer: note.customer, test: TEST };
  const { error } = await admin().from('billing_emails').insert(row);
  if (error && error.code !== '23505') throw new Error('could not save the email record');
}
