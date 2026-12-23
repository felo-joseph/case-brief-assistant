import { expect, it } from 'vitest';
import { billingMail, longDay, money, type MailKind } from '@/lib/billing-mail';

const KINDS: MailKind[] = ['started', 'receipt', 'renewed', 'changed', 'failed', 'canceled', 'resumed', 'ended', 'refunded'];
const facts = { site: 'https://x.test', test: false, plan: 'Pro, monthly', amount: '$12.00', date: 'January 23, 2027', period: 'January 23, 2027 to February 23, 2027', receipt: 'https://pay.test/i?a=1&b=2' };
it('every money email has the amount, date, plan, period and a way to manage it', () => {
  for (const kind of KINDS) {
    const m = billingMail({ ...facts, kind, until: 'February 23, 2027' });
    for (const t of ['$12.00', facts.date, facts.plan, facts.period, 'https://x.test/account/billing']) { expect(m.text, kind).toContain(t); expect(m.html, kind).toContain(t); }
    expect(m.subject + m.html + m.text).not.toMatch(/undefined|null|\[Practice\]/); expect(m.html).toContain('a=1&amp;b=2');
  }
});
it('says so when it was only practice, and escapes what it prints', () => {
  const m = billingMail({ ...facts, kind: 'started', test: true, plan: '<b>x</b>' });
  expect(m.subject).toMatch(/^\[Practice\]/); expect(m.text).toContain('No real money moved'); expect(m.html).not.toContain('<b>x</b>');
});
it('writes money and dates the same way everywhere', () => { expect(money(12000)).toBe('$120.00'); expect(longDay(1800662400)).toBe('January 23, 2027'); });
