// Keeps the finished site open on this computer with a pretend student, so a person can look at it. Run test:sign-in's build first. Everyone is Pro, unless started with the word free. The word slow makes the AI take its time.
import { spawn } from 'node:child_process';
import { start } from './fake-supabase.mjs';
import { realRules } from './real-rules.mjs';
import { pace, startClaude } from './fake-claude.mjs';
import { invoices, startStripe, subs } from './fake-stripe.mjs';
const db = await realRules(); start(54399, db); startClaude(54398); startStripe(54397);
if (process.argv.includes('slow')) pace.ms = 6000; // to see what a long wait looks like
const now = Math.floor(Date.now() / 1000), end = now + 30 * 86_400;
if (!process.argv.includes('free')) db.exec("create function public.pretend_buyer() returns trigger language plpgsql security definer as $$ begin insert into public.subscriptions (user_id, status, until, customer, subscription, test) values (new.id, 'active', now() + interval '30 days', 'cus_1', 'sub_1', true) on conflict do nothing; return new; end $$; create trigger pretend after insert on public.profiles for each row execute function public.pretend_buyer();");
subs.set('sub_1', { id: 'sub_1', object: 'subscription', status: 'active', customer: 'cus_1', cancel_at_period_end: false, cancel_at: null, metadata: {}, items: { object: 'list', data: [{ price: { unit_amount: 1200, currency: 'usd', recurring: { interval: 'month' } }, current_period_start: now, current_period_end: end }] } });
invoices.set('in_1', { id: 'in_1', object: 'invoice', status: 'paid', amount_paid: 1200, currency: 'usd', created: now, status_transitions: { paid_at: now }, hosted_invoice_url: 'https://invoice.stripe.test/1', invoice_pdf: 'https://invoice.stripe.test/1/pdf', lines: { data: [{ description: '1 × Future Jurist Pro (at $12.00 / month)' }] } });
spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', '3100'], { env: { ...process.env, GOOGLE_TEST_HOME: 'http://localhost:3100', GOOGLE_TEST_URL: 'http://127.0.0.1:54399/google', ANTHROPIC_API_KEY: 'test', ANTHROPIC_BASE_URL: 'http://127.0.0.1:54398', STRIPE_SECRET_KEY: 'sk_test_x', SUPABASE_SECRET_KEY: 'secret-db', STRIPE_TEST_URL: 'http://127.0.0.1:54397' }, stdio: 'inherit' });
