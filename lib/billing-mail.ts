import { BRAND } from './brand';
import { PRICE } from './plans';

export type MailKind = 'started' | 'receipt' | 'renewed' | 'changed' | 'failed' | 'canceled' | 'resumed' | 'ended' | 'left' | 'refunded' | 'renewing' | 'extra';
export type MailFacts = { kind: MailKind; site: string; test: boolean; plan?: string; amount?: string; date?: string; period?: string; until?: string; retry?: string; receipt?: string | null; contact?: string };
export type Mail = { subject: string; html: string; text: string };

export const money = (cents: number, currency = 'usd') => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: currency.toUpperCase() });
export const longDay = (when: number | string) => new Date(typeof when === 'number' ? when * 1000 : when).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const planName = (every?: string | null) => (every === 'year' ? 'Pro, yearly' : 'Pro, monthly');
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

const BACK = `Want Pro again later? Get it anytime from the pricing page for $${PRICE.month} a month or $${PRICE.year} a year.`;
const WORDS: Record<MailKind, (f: MailFacts) => [title: string, body: string]> = {
  started: () => ['Welcome to Pro. Here is your receipt.', 'Your payment went through and your new limits are ready. Cancel anytime from your billing page.'],
  receipt: () => ['Your receipt', 'Your payment went through. Keep this email as your proof of payment.'],
  renewed: () => ['Pro renewed. Here is your receipt.', 'Your plan renewed and your payment went through. Cancel anytime from your billing page.'],
  changed: () => ['Your plan has changed', 'This is what you have now. If a payment was needed, its receipt comes in a separate email.'],
  failed: (f) => ['Your payment did not go through', `We could not charge your card, so you have not paid for this period yet. ${f.retry ? `Stripe will try again on ${f.retry}.` : 'Stripe will not try again on its own.'} Update your card on your billing page to keep Pro.`],
  canceled: (f) => ['You canceled Pro', `You will not be charged again. You keep Pro until ${f.until}, and then your account goes back to Free. Your notes, briefs and history stay. Changed your mind? Click Keep Pro on your billing page before that day. ${BACK}`],
  resumed: (f) => ['Your Pro plan will keep going', `Your cancellation was undone. Pro renews on ${f.until}, and you can still cancel anytime.`],
  ended: () => ['Your Pro plan has ended', `You will not be charged again. If you still have an account, it is on Free now and your notes, briefs and history are still there. ${BACK}`],
  // For Pro that came from a code or from us. Nobody paid, so it ends on the spot.
  left: () => ['You canceled Pro', `You are back on Free now. Nothing was charged, and nothing will be. Your account, notes, highlights and history stay. ${BACK}`],
  // California asks for this one 15 to 45 days ahead: that it renews, for how long, what it costs, how to stop it and how to reach us.
  renewing: (f) => ['Your yearly plan renews soon', `Your Pro plan renews on its own on ${f.date} for one more year, and we will charge ${f.amount} to your card. It keeps renewing every year until you cancel. If you want to keep it, there is nothing to do. To stop it, open your billing page and cancel before ${f.date}. You will not be charged, and you keep Pro until then.`],
  extra: () => ['Your extra pack is ready. Here is your receipt.', 'Your payment went through and the extra uses are on your account. This was a one-time payment, so it will not repeat. The extras stay until you use them, as long as you have Pro.'],
  refunded: () => ['Your refund is on its way', 'It goes back to the card you paid with. Banks often take 5 to 10 business days to show it.'],
};
/** One layout for every money email: what happened, the facts, and where to manage it. */
export function billingMail(f: MailFacts): Mail {
  const [title, body] = WORDS[f.kind](f);
  const rows = ([['Amount', f.amount], [f.kind === 'renewing' ? 'Renews on' : 'Date', f.date], ['Plan', f.plan], ['Billing period', f.period], [f.kind === 'resumed' ? 'Renews on' : 'Pro ends on', f.until]] as const).filter((r): r is typeof r & [string, string] => Boolean(r[1]));
  const manage = `${f.site}/account/billing`, over = f.kind === 'ended' || f.kind === 'left', pricing = `${f.site}/pricing`;
  const note = f.test ? 'This was a practice purchase. No real money moved.' : '';
  const why = f.kind === 'renewing' ? `You got this because your ${BRAND} plan renews once a year.` : `You got this because of a change to your ${BRAND} plan.`;
  const text = [title, note, body, rows.map(([k, v]) => `${k}: ${v}`).join('\n'), f.receipt && `Invoice and receipt: ${f.receipt}`, over && `Get Pro again: ${pricing}`, `Manage billing: ${manage}`, f.contact && `Questions? Write to ${f.contact}.`, why].filter(Boolean).join('\n\n');
  const html = `<!doctype html><html lang="en"><body style="margin:0;background:#f0f1fd;padding:24px 12px;font-family:Helvetica,Arial,sans-serif;color:#171a3d"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:#14174f;color:#ffffff;padding:20px 28px;font-family:Georgia,serif;font-size:22px;font-weight:bold">${BRAND}</td></tr>
<tr><td style="padding:28px">${note ? `<p style="margin:0 0 18px;background:#fbf0d5;border-radius:8px;padding:12px 14px;font-size:15px"><strong>${note}</strong></p>` : ''}<h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:26px;line-height:1.2">${title}</h1><p style="margin:0 0 20px;font-size:16px;line-height:1.55">${esc(body)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:16px">${rows.map(([k, v]) => `<tr><td style="padding:10px 0;border-top:1px solid #dbe1ec;color:#4c5870">${k}</td><td align="right" style="padding:10px 0;border-top:1px solid #dbe1ec;font-weight:bold">${esc(v)}</td></tr>`).join('')}</table>
<p style="margin:24px 0 0"><a href="${esc(over ? pricing : manage)}" style="display:inline-block;background:#2b35a8;color:#ffffff;text-decoration:none;font-weight:bold;padding:13px 22px;border-radius:10px">${over ? 'Get Pro again' : 'Manage billing'}</a></p>${over ? `<p style="margin:18px 0 0;font-size:16px"><a href="${esc(manage)}" style="color:#2b35a8">See your billing page</a></p>` : ''}${f.receipt ? `<p style="margin:18px 0 0;font-size:16px"><a href="${esc(f.receipt)}" style="color:#2b35a8">Download the invoice and receipt</a></p>` : ''}</td></tr>
<tr><td style="padding:18px 28px;background:#f6f8fc;color:#4c5870;font-size:14px;line-height:1.5">${f.contact ? `Questions? Write to ${esc(f.contact)}. ` : ''}${why}</td></tr></table></td></tr></table></body></html>`;
  return { subject: `${f.test ? '[Practice] ' : ''}${title}`, html, text };
}
