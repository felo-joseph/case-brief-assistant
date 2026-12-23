import 'server-only';
import { CONTACT } from './auth-config';
import type { Mail } from './billing-mail';

const KEY = process.env.RESEND_API_KEY ?? '', FROM = process.env.BILLING_EMAIL_FROM ?? '';
/** Needs a mail service and an address on a domain we own. Until then nothing is sent, and no page says it is. */
export const MAIL_ON = Boolean(KEY && FROM);
/** `once` stops the same email going out twice if we have to try again. */
export async function sendMail(to: string, m: Mail, once: string) {
  const r = await fetch(`${process.env.RESEND_TEST_URL ?? 'https://api.resend.com'}/emails`, {
    method: 'POST', signal: AbortSignal.timeout(10_000), headers: { Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': once },
    body: JSON.stringify({ from: FROM, to: [to], subject: m.subject, html: m.html, text: m.text, ...(CONTACT ? { reply_to: CONTACT } : {}) }),
  });
  if (!r.ok) throw new Error(`mail service said ${r.status}`);
}
