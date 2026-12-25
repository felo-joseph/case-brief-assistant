// Starts the finished site with stand-ins for sign-in, AI and payments, and gives tests a pretend student. Nothing reaches the internet.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { start, state } from './fake-supabase.mjs';
export { mail, state };
import { realRules } from './real-rules.mjs';
import { pace, startClaude } from './fake-claude.mjs';
import { mail, startStripe, subs } from './fake-stripe.mjs';
fs.rmSync('.next/cache/fetch-cache', { recursive: true, force: true });
export const PORT = 3100, SITE = `http://localhost:${PORT}`, DB = 'http://127.0.0.1:54399';
export const db = await realRules();
const servers = [start(54399, db), startClaude(54398), startStripe(54397)];
pace.ms = 150; // the real AI is not instant
export const next = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', PORT], { env: { ...process.env, ANTHROPIC_API_KEY: 'test', GOOGLE_TEST_HOME: SITE, GOOGLE_TEST_URL: `${DB}/google`, RATE_LIMIT_PER_MINUTE: process.env.RATE ?? '600', STRIPE_WEBHOOK_SECRET: 'whsec_test', ANTHROPIC_BASE_URL: 'http://127.0.0.1:54398', CASE_LAW_URL: 'http://127.0.0.1:54398/harvard', STRIPE_SECRET_KEY: 'sk_test_x', SUPABASE_SECRET_KEY: 'secret-db', RESEND_TEST_URL: 'http://127.0.0.1:54397', RESEND_API_KEY: 'test', BILLING_EMAIL_FROM: 'Future Jurist <billing@site.test>', STRIPE_TEST_URL: 'http://127.0.0.1:54397' }, stdio: ['ignore', 'pipe', 'pipe'] });
export const server = { errors: '' }; // the stand-in AI fails one issue on purpose, so that one line is expected
 next.stderr.on('data', (d) => { server.errors += String(d).replace(/^<claude-code-hint.*\n?/gm, '').replace(/^ai stopped early: max_tokens.*\n?/gm, ''); });
export const times = [];
export class Student {
  constructor(i) { Object.assign(this, { i, jar: new Map(), email: `student${i}@school.test`, mark: `Zebra${String.fromCharCode(65 + (i % 26))}${i}x`, role: ['undergrad', 'law', 'teacher', 'other'][i % 4] }); }
  async go(path, init = {}) {
    const t = performance.now();
    const r = await fetch(new URL(path, SITE), { redirect: 'manual', ...init, headers: { cookie: [...this.jar].map(([k, v]) => `${k}=${v}`).join('; '), ...init.headers } });
    for (const c of r.headers.getSetCookie()) { const kv = c.split(';')[0], i = kv.indexOf('='); if (/max-age=0|expires=thu, 01 jan 1970/i.test(c)) this.jar.delete(kv.slice(0, i)); else this.jar.set(kv.slice(0, i), kv.slice(i + 1)); }
    times.push(performance.now() - t); assert(r.status < 500, `${this.email} got ${r.status} from ${path}`); return r;
  }
  async page(p) { const r = await this.go(p); assert.equal(r.status, 200, `${p} gave ${r.status}`); return r.text(); }
  async post(path, body) { const r = await this.go(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; }
  async form(page, marker, fields) {
    const form = [...(await this.page(page)).matchAll(/<form[\s\S]*?<\/form>/g)].map((m) => m[0]).find((f) => f.includes(marker)); assert(form, `no form with ${marker} on ${page}`);
    const f = new FormData();
    for (const m of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) f.set(m[0].match(/name="([^"]*)"/)[1], (m[0].match(/value="([^"]*)"/)?.[1] ?? '').replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
    for (const [k, v] of Object.entries(fields)) f.set(k, v);
    return this.go(page, { method: 'POST', body: f, headers: { origin: SITE } });
  }
  async google(page) {
    const to = (await this.form(page, 'Continue with Google', {})).headers.get('location'); assert(to.startsWith(`${DB}/google?`), to); assert.equal(new URL(to).searchParams.get('redirect_uri'), `${SITE}/auth/google`);
    return (await this.back(await this.pass(to))).headers.get('location').replace(SITE, '');
  }
  /** What Google would post back for this person. */
  async pass(to) { const h = await (await fetch(`${to}&as=${this.email}`)).text(); return Object.fromEntries([...h.matchAll(/name="(\w+)" value="([^"]*)"/g)].map((m) => [m[1], m[2]])); }
  back(fields) { return this.go('/auth/google', { method: 'POST', body: new URLSearchParams(fields), headers: { origin: 'https://accounts.google.com' } }); }
  token() { const all = [...this.jar].filter(([k]) => /auth-token(\.\d+)?$/.test(k)).sort().map(([, v]) => v).join(''); return JSON.parse(Buffer.from(all.replace('base64-', ''), 'base64url')).access_token; }
}
/** Waits until the site answers. */
export async function up() { for (let i = 0; ; i++) { try { await fetch(SITE); return; } catch { if (i > 60) throw new Error('site did not start'); await new Promise((r) => setTimeout(r, 250)); } } }
export function stop(failed) { next.kill(); for (const s of servers) { s.close(); s.closeAllConnections(); } process.exit(failed ? 1 : 0); }
export const idOf = async (s) => (await db.query('select id from public.profiles where email = $1', [s.email])).rows[0]?.id;
/** Pays with the Stripe stand-in, the way a real buyer comes back from the payment page. */
export async function buyPro(s, sub = `sub_${s.i}`) {
  const id = await idOf(s), now = Math.floor(Date.now() / 1000);
  subs.set(sub, { id: sub, object: 'subscription', status: 'active', customer: `cus_${s.i}`, cancel_at_period_end: false, cancel_at: null, metadata: { user_id: id }, items: { object: 'list', data: [{ current_period_start: now, current_period_end: now + 30 * 86_400 }] } });
  const link = `/account?pro=1&session=cs__${id.replaceAll('-', '_')}__${sub}`; return { link, html: await s.page(link) };
}
