// Runs the finished site against the stand-in above. See npm run test:sign-in.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { start, state } from './fake-supabase.mjs';
import { calls, pace, startClaude } from './fake-claude.mjs';
import { charges, invoices, mail, mailbox, startStripe, stripeCalls, subs } from './fake-stripe.mjs';
import Stripe from 'stripe';
fs.rmSync('.next/cache/fetch-cache', { recursive: true, force: true }); // briefs kept from an earlier run
const PORT = 3100, SITE = `http://localhost:${PORT}`;
const fake = start(54399), claude = startClaude(54398), pay = startStripe(54397);
const next = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', PORT], { env: { ...process.env, ANTHROPIC_API_KEY: 'test', RATE_LIMIT_PER_MINUTE: '600', ANTHROPIC_BASE_URL: 'http://127.0.0.1:54398', CASE_LAW_URL: 'http://127.0.0.1:54398/harvard', STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_test', SUPABASE_SECRET_KEY: 'secret-db', STRIPE_TEST_URL: 'http://127.0.0.1:54397', RESEND_TEST_URL: 'http://127.0.0.1:54397', RESEND_API_KEY: 'test', BILLING_EMAIL_FROM: 'Future Jurist <billing@site.test>' }, stdio: ['ignore', 'pipe', 'inherit'] });
const jar = new Map();
const cookie = () => [...jar].map(([k, v]) => `${k}=${v}`).join('; ');
async function go(path, init = {}) {
  const r = await fetch(new URL(path, SITE), { redirect: 'manual', ...init, headers: { cookie: cookie(), ...init.headers } });
  for (const c of r.headers.getSetCookie()) { const [kv] = c.split(';'); const i = kv.indexOf('='); if (/max-age=0|expires=thu, 01 jan 1970/i.test(c)) jar.delete(kv.slice(0, i)); else jar.set(kv.slice(0, i), kv.slice(i + 1)); }
  return r;
}
const html = async (p) => (await go(p)).text();
// Fills in a form the way a browser with JavaScript off would.
async function submit(page, marker, fields) {
  const h = await html(page);
  const form = [...h.matchAll(/<form[\s\S]*?<\/form>/g)].map((m) => m[0]).find((f) => f.includes(marker));
  assert(form, `no form with ${marker} on ${page}`);
  const f = new FormData();
  for (const m of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) f.set(m[0].match(/name="([^"]*)"/)[1], (m[0].match(/value="([^"]*)"/)?.[1] ?? '').replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return go(page, { method: 'POST', body: f, headers: { origin: SITE } });
}
const check = async (n) => (await go('/api/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cites: Array.from({ length: n }, () => ({ vol: 393, page: 503, reporter: 'U.S.', name: 'Tinker', year: 1969 })) }) })).json();
const to = (r) => { const l = r.headers.get('location'); return l && l.replace(SITE, ''); };
const step = async (name, fn) => { await fn(); console.log(`ok  ${name}`); };
let failed = false;
try {
  for (let i = 0; ; i++) { try { await fetch(SITE); break; } catch { if (i > 60) throw new Error('site did not start'); await new Promise((r) => setTimeout(r, 250)); } }
  const ask = async (question, headers = {}) => { const r = await go('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ question }) }); return { status: r.status, ...(await r.json()) }; };
  const jpost = async (path, body, headers = {}) => { const r = await go(path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }); return { status: r.status, ...(await r.json()) }; };
  await step('visitors see what each tool does, and nothing behind it', async () => {
    const h = await html('/cases/us-410-113');
    assert.match(h, /Read this case free/); assert.match(h, /Overruled/); assert.doesNotMatch(h, /I find myself still in fundamental disagreement|This Texas federal appeal/); assert(h.length < 90_000, `page is ${h.length}`);
    assert.match(await html('/cases/us-393-503'), /Read this case free/);
    const list = await html('/cases?q=schoolhouse'); assert.match(list, /Sign up free/); assert.doesNotMatch(list, /shed their constitutional rights/); assert.match(list, /next=%2Fcases%3Fq%3Dschoolhouse/);
    for (const p of ['/check', '/ask', '/precedent', '/guidance']) assert.match(await html(p), /Sign up free/, p);
    assert.match(await html('/precedent'), /Sample\./); assert.match(await html('/ask?q=Can%20police%20search%20my%20car'), /Sign up free to get an answer to/); assert.match(await html('/ask'), /Ask your own question/);
    for (const p of ['/api/ask', '/api/precedent', '/api/brief', '/api/practice', '/api/check', '/api/history', '/api/guidance']) assert.equal((await go(p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"cites":[],"id":"us-393-503"}' })).status, 401, p);
    assert.equal(calls.length, 0);
  });
  await step('the home page opens with a case to try, and puts the plans near the end', async () => {
    const h = await html('/'); const at = (t) => { const i = h.indexOf(t); assert(i > 0, t); return i; };
    assert(at('You be the judge') < at('Pick what you need help with')); assert(at('Three Iowa students wore black armbands') < at('Pick what you need help with')); assert(h.indexOf('Find Precedent', h.indexOf('id="tab-')) < h.indexOf('id="tab-ask"')); assert.doesNotMatch(h, /From students who use it/); assert(h.length < 200_000, `home is ${h.length}`); assert(at('id="ask-title"') < at('id="pricing"')); assert(at('id="pricing"') < at('Start with the case you have due next'));
    assert.match(h, /not on sale yet/); assert.doesNotMatch(h, /Find precedent/); assert.match(h, /href="\/signup"/);
    for (const [from, want] of [['/both-sides', '/precedent'], ['/flip', '/precedent'], ['/read', '/check']]) assert.equal(to(await go(from)), want);
  });
  await step('every page and tool carries the safety headers', async () => {
    for (const p of ['/', '/guidance', '/login', '/api/ask']) { const h = (await go(p)).headers; assert.match(h.get('content-security-policy'), /frame-ancestors 'none'/, p); assert.equal(h.get('x-content-type-options'), 'nosniff'); assert.equal(h.get('x-frame-options'), 'DENY'); assert.equal(h.get('x-powered-by'), null); }
    assert.equal((await go('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: 'x'.repeat(1_000_001) })).status, 413);
  });
  await step('a made-up session cookie does not unlock anything', async () => {
    const forged = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub: 'x', email: 'x@x.test', exp: 9e9 })).toString('base64url')}.`;
    jar.set('sb-127-auth-token', `base64-${Buffer.from(JSON.stringify({ access_token: forged, refresh_token: 'x', expires_at: 9e9, user: { id: 'x' } })).toString('base64url')}`);
    assert.match(await html('/cases/us-410-113'), /Read this case free/); assert.match((await check(8)).error, /Log in/); jar.clear();
  });
  await step('Google sign-up returns to the page they were on', async () => {
    let r = await submit('/signup?next=/cases/us-410-113', 'Continue with Google', {});
    assert.match(to(r), /^http:\/\/127\.0\.0\.1:54399\/auth\/v1\/authorize\?.*provider=google/);
    r = await fetch(to(r), { redirect: 'manual' }); r = await go(r.headers.get('location'));
    assert.equal(to(r), '/welcome?next=%2Fcases%2Fus-410-113');
    const h = await html(to(r)); assert.match(h, /google\.user@school\.test/); assert.doesNotMatch(h, /name="wants_email"[^>]*checked/);
    r = await submit(to(r), 'wants_email', { role: 'undergrad', name: 'Sam' });
    assert.equal(to(r), '/cases/us-410-113');
    const p = [...state.profiles.values()][0]; assert.equal(p.role, 'undergrad'); assert.equal(p.wants_email, false);
  });
  await step('members get everything', async () => {
    const h = await html('/cases/us-410-113'); assert.doesNotMatch(h, /Read this case free/); assert.match(h, /Report a mistake/);
    const r = await check(8); assert.equal(r.results.length, 8); const s = await html('/cases?q=248+N.Y.+339&from=state'); assert.match(s, /Palsgraf/); assert.match(s, /New York Court of Appeals/); assert.match(await html('/cases/ny-248-339'), /New York state court decision/);
  });
  await step('members can report a mistake and change their answers', async () => {
    const r = await submit('/cases/us-410-113', 'name="message"', { message: 'Page 115 has a scanning error.' }); assert.match(await r.text(), /Thank you/); assert.equal(state.reports[0].case_id, 'us-410-113');
    await submit('/account', 'wants_email', { role: 'law', wants_email: 'on' }); assert.equal([...state.profiles.values()][0].wants_email, true);
  });
  const keep = (body, headers = {}) => go('/api/history', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  await step('the sign-up button still leads somewhere when you are signed in', async () => {
    const h = await html('/signup'); assert.match(h, /You already have an account/); assert.match(h, /href="\/precedent"/); assert.equal(to(await go('/signup?next=/check')), '/check');
  });
  await step('history saves cases and checks, without extra text', async () => {
    assert.deepEqual(await (await keep({ kind: 'case', id: 'us-410-113' })).json(), { saved: true }); await keep({ kind: 'case', id: 'us-410-113' });
    const cites = [{ cite: '393 U.S. 503', name: 'Tinker', status: 'found', actual: 'Tinker v. Des Moines, 393 U.S. 503 (1969)', caseId: 'us-393-503', text: 'SECRET' }];
    assert.equal((await keep({ kind: 'check', cites })).status, 200);
    assert.equal((await keep({ kind: 'reading', name: 'essay.pdf' })).status, 400); assert.equal(state.history.length, 2); assert.doesNotMatch(JSON.stringify(state.history), /SECRET/);
    const h = await html('/history'); assert.match(h, /href="\/cases\/us-410-113"/); assert.match(h, />Overruled</); assert.match(h, /href="\/cases\/us-393-503"/);
    const seen = await fetch(`${SITE}/account`, { redirect: 'manual', headers: { cookie: cookie().replace('fj-in=1', 'x=1') } }); assert.match(seen.headers.getSetCookie().join(), /fj-in=1/); assert.equal(jar.get('fj-in'), '1');
    assert.equal((await keep({ kind: 'case', id: 'nope' })).status, 400); assert.equal((await keep({ kind: 'case', id: 'us-410-113' }, { 'sec-fetch-site': 'cross-site' })).status, 403);
  });
  await step('members look up new questions, and only sourced answers come back', async () => {
    const a = await ask('How are jurors paid?'); assert.equal(a.status, 200); assert.deepEqual(a.answer.paras, [{ text: 'Jurors are picked at random.', refs: [0] }, { text: 'Rules differ by state.', refs: [] }]); assert.equal(a.answer.sources[0].url, 'https://www.uscourts.gov/jury'); assert.equal(a.saved, true);
    const h = await html('/history'); assert.match(h, /How are jurors paid\?/); assert.match(h, /Jury service &lt;b&gt;/);
    assert.equal((await ask('a paused question')).status, 200);
    assert.deepEqual((({ paras, more }) => ({ paras, more }))((await ask('a long answer')).answer), { paras: [{ text: 'Short part.', refs: [0] }], more: [{ text: 'Longer part.', refs: [0] }] }); assert.match(await html('/history'), /Show more detail/);
    for (const q of ['a recipe question', 'a refused question']) assert.equal((await ask(q)).status, 422, q);
    for (const q of ['an unsourced question', 'a badsite question']) { const r = await ask(q); assert.equal(r.status, 200, q); assert.deepEqual(r.answer, { paras: [{ text: 'GENERAL answer.', refs: [] }], sources: [], live: true }); assert.match(r.left, /questions left this month/); } assert.match(await html('/history'), /No source for this one/);
    assert.equal((await ask('Can we add more justices to the supreme court')).status, 200); assert.equal((await ask(`${'Tell me about juries. '.repeat(40)}`)).status, 200);
    assert.equal((await ask('a broken question')).status, 502);
    assert.doesNotMatch(JSON.stringify(calls), /school\.test|Sam/);
  });
  await step('lookups stop at the limits, before anything is spent', async () => {
    const n = calls.length, used = state.uses.length; state.limit = 'mine'; const over = await ask('one more question'); assert.match(over.error, /all 8 questions in your free plan/); assert.equal(over.upgrade, true); state.limit = 'site'; const full = await ask('one more question'); assert.match(full.error, /The site has used up/); assert.equal(full.upgrade, false); state.limit = 'ok';
    assert.equal((await ask('x'.repeat(1001))).status, 400); assert.equal((await ask('from another site', { 'sec-fetch-site': 'cross-site' })).status, 403);
    assert.equal(calls.length, n); assert.equal(state.uses.length, used); state.history = state.history.filter((x) => x.kind !== 'ask');
  });
  const essay = 'A public school suspended a student for a post made at home on a Saturday. The student sued and cites Tinker, 393 U.S. 503 (1969) and Roe v. Wade, 410 U.S. 113 (1973). SECRETDOC. '.repeat(3);
  const find = async (body, headers = {}) => { const r = await go('/api/precedent', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ text: essay, side: 'started', focus: '', ok: true, ...body }) }); return { status: r.status, ...(await r.json()) }; };
  await step('precedent shows only real cases and exact quotes, and keeps no document', async () => {
    const n = calls.length, r = await find({}); assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(r.saved, true); assert.equal(calls.length, n + 5);
    assert.equal(r.precedent.issues.length, 1); assert.deepEqual(r.precedent.missed, [{ question: 'A slowissue here?', why: 'busy' }]); const p = { ...r.precedent, ...r.precedent.issues[0] }; assert.deepEqual(p.for.map((x) => x.id), ['us-393-503']); assert.equal(p.for[0].type, 'majority'); assert.equal(p.for[0].page, '506'); assert.equal(p.for[0].cited, true); assert.equal(p.for[0].tip, ''); assert.equal(p.turns, '');
    assert.equal(p.against.length, 1); assert.equal(p.against[0].type, 'dissent'); assert.deepEqual(p.warn.map((x) => x.id), ['us-410-113']);
    assert.doesNotMatch(calls[n].system, /Plessy|Roe v\. Wade/); assert.doesNotMatch(calls.slice(n + 1).map((c) => c.messages[0].content).join(), /Plessy|SECRETDOC/); assert.doesNotMatch(JSON.stringify(calls.slice(n)), /school\.test|Sam\b/);
    assert.doesNotMatch(JSON.stringify(state.history), /SECRETDOC/); const h = await html('/history'); assert.match(h, /This is from a dissent/); assert.match(h, /This looks like a state law case/); assert.match(h, /href="\/cases\/us-393-503#p506"/);
    state.history.push({ ...state.history.find((x) => x.kind === 'precedent'), id: 9999, title: 'An older layout', data: { precedent: { for: [] } } }); assert.match(await html('/history'), /An older layout/);
    const f = await html('/precedent'); assert.match(f, /Or paste\/type it\.\.\./); assert.match(f, /Avoid including sensitive personal information/); assert.doesNotMatch(f, /real client/); assert.match(await html('/terms'), /confidential client information/);
  });
  await step('a finished result can be picked up again, but only by its owner', async () => {
    const run = `run-${'a1'.repeat(12)}`, r = await find({ run }), get = async (id) => { const x = await go(`/api/run?id=${id}`); return { status: x.status, ...(await x.json()) }; };
    assert.equal(r.status, 200); assert.match(r.left, /searches left this month/); assert.deepEqual((await get(run)).data.precedent, r.precedent);
    assert.equal((await get(`run-${'b2'.repeat(12)}`)).data, null); assert.equal((await get('1')).status, 400); assert.equal((await fetch(`${SITE}/api/run?id=${run}`)).status, 401);
    pace.ms = 5000; const slow = await go('/api/precedent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: `${essay} nothingfits`, side: 'started', focus: '', ok: true }) }), body = await slow.text(); pace.ms = 0;
    assert.equal(slow.status, 200); assert.match(body, /^ /); assert.match(JSON.parse(body).error, /did not find a case that truly fits/); // a long search holds the line open, then says what went wrong
  });
  const me = () => [...state.profiles.keys()][0], pro = () => state.subs.set(me(), { user_id: me(), status: 'active', until: new Date(Date.now() + 9 * 86_400_000).toISOString() });
  await step('the judge is a tab in Find Precedent, for Pro only', async () => {
    let h = await html('/precedent/judge'); assert.match(h, /Practice with a judge is part of Pro/); assert.match(h, /<strong>Sample\.<\/strong>/); assert.doesNotMatch(h, /The one dollar laptop/);
    let r = await go('/practice', { redirect: 'manual' }); assert.equal(r.headers.get('location'), '/precedent/judge'); const n = calls.length, no = await jpost('/api/practice', { precedent: {} }); assert.equal(no.status, 403); assert.equal(no.upgrade, true); assert.equal(calls.length, n);
    assert.doesNotMatch(h.match(/<nav aria-label="Study tools"[\s\S]*?<\/nav>/)[0], /Practice with a judge/); assert.match(h.match(/<nav aria-label="Find Precedent"[\s\S]*?<\/nav>/)[0], /aria-current="page"[^>]*>Practice with a judge<span[^>]*>Pro</);
    pro();
    h = await html('/precedent/judge'); for (const t of [/The one dollar laptop/, /The phone that told on its owner/, /The post from home/, /From your precedent searches/]) assert.match(h, t); assert(h.indexOf('Argue your own case') < h.indexOf('Or try a ready-made one')); state.subs.delete(me());
  });
  await step('an issue that fails once is tried again, and one that cannot finish is named', async () => {
    assert.match(await html('/history'), /Not covered above[\s\S]*A slowissue here\?/);
    const n = calls.length, r = await find({ text: `${essay} flaky` }); assert.equal(calls.length, n + 4); assert.deepEqual(r.precedent.issues.map((i) => i.question), ['Is the post protected speech?', 'Did the flakyissue matter?']); assert.deepEqual(r.precedent.missed, []);
  });
  await step('a judge asks about the search result, and answers get notes', async () => {
    pro(); const { precedent } = await find({}); assert.equal(precedent.facts.length, 2); let r = await jpost('/api/practice', { precedent, doc: `${essay} THEDOCUMENT` }); assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(r.questions.length, 3); assert.doesNotMatch(JSON.stringify(r), /Madeup/); const seen = calls.at(-1).messages[0].content; assert.match(seen, /9 p\.m\. on a Saturday/); assert.match(seen, /<document>[\s\S]*THEDOCUMENT/); assert(!JSON.stringify(state.history).includes('THEDOCUMENT'));
    const q = r.questions[0].q; r = await jpost('/api/practice', { precedent, question: q, answer: 'Because Tinker protects what students say.' }); assert.equal(r.feedback.mark, 'close'); assert.equal((await jpost('/api/practice', { precedent, question: q, answer: 'A tryagain answer that needs a second look.' })).feedback.push, 'What is your rule?'); state.uses.pop(); assert.deepEqual(state.uses.slice(-2).map((x) => x.kind), ['practice', 'feedback']);
    const n = calls.length; for (const b of [{ precedent, question: q, answer: 'no' }, { precedent, question: q, answer: 'x'.repeat(1501) }, { precedent, question: 'What about Madeup v. Invented, counsel?', answer: 'It does not matter at all here.' }, { precedent: { question: 'x' } }, {}]) assert.equal((await jpost('/api/practice', b)).status, 400); assert.equal(calls.length, n);
    assert.equal((await keep({ kind: 'practice', question: precedent.question, turns: [{ q, answer: 'Because Tinker.', feedback: r.feedback }] })).status, 200); const h = await html('/history'); assert.match(h, /Because Tinker\./); assert.match(h, /Almost there/); state.history = state.history.filter((x) => !['precedent', 'practice'].includes(x.kind)); state.subs.delete(me());
  });
  await step('a brief is made once, keeps only real quotes, and is free to reopen', async () => {
    const n = calls.length; let r = await jpost('/api/brief', { id: 'us-393-503' }); assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(r.brief.reasoning.length, 1); assert.equal(r.brief.reasoning[0].page, '506'); assert.doesNotMatch(JSON.stringify(r), /FAKEREASON/);
    await jpost('/api/brief', { id: 'us-393-503' }); assert.equal(calls.length, n + 1); assert.deepEqual(state.uses.filter((x) => x.kind === 'brief'), [{ kind: 'brief', fresh: true }], 'opening your own brief again uses nothing');
    const mine = state.history; state.history = []; await jpost('/api/brief', { id: 'us-393-503' }); assert.equal(calls.length, n + 1); assert.deepEqual(state.uses.at(-1), { kind: 'brief', fresh: false }); state.history = mine;
    assert.match(await html('/cases/us-393-503'), /Students wore armbands to school/); assert.match(await html('/history'), /Brief(<!-- -->)?\. /);
    assert.equal((await jpost('/api/brief', { id: 'us-573-373' })).status, 502); assert.equal((await jpost('/api/brief', { id: 'us-573-373' })).status, 502); assert.equal(calls.length, n + 3); assert.equal((await jpost('/api/brief', { id: 'nope' })).status, 400);
    state.history = state.history.filter((x) => x.kind !== 'brief');
  });
  const form = (path, f = {}, headers = {}) => go(path, { method: 'POST', body: new URLSearchParams(f), headers: { origin: SITE, ...headers } });
  let events = 0;
  const tell = async (type, object, more = {}, secret = 'whsec_test') => { const payload = JSON.stringify({ id: `evt_${++events}`, object: 'event', type, created: 1_800_662_400, data: { object, ...more.data }, ...more.top }); return fetch(`${SITE}/api/billing/webhook`, { method: 'POST', body: payload, headers: { 'stripe-signature': Stripe.webhooks.generateTestHeaderString({ payload, secret }) } }); };
  const event = (id, secret) => tell('customer.subscription.updated', { id, object: 'subscription' }, {}, secret);
  const month = () => Math.floor(Date.now() / 1000) + 30 * 86_400;
  const sold = (id, o = {}) => subs.set(id, { id, object: 'subscription', status: 'active', customer: 'cus_1', cancel_at_period_end: false, cancel_at: null, metadata: { user_id: me() }, items: { object: 'list', data: [{ price: { unit_amount: 1200, currency: 'usd', recurring: { interval: 'month' } }, current_period_start: Math.floor(Date.now() / 1000), current_period_end: month() }] }, ...o });
  await step('checkout goes to Stripe, and only for the person signed in', async () => {
    assert.equal((await form('/api/billing/checkout', { every: 'year' }, { origin: 'https://evil.test' })).status, 403); assert.equal((await form('/api/billing/checkout', {}, { 'sec-fetch-site': 'cross-site' })).status, 403); assert.equal(stripeCalls.length, 0);
    assert.equal(to(await form('/api/billing/checkout', { every: 'month' })), 'https://checkout.stripe.test/pay'); assert.equal(stripeCalls.at(-1).body['line_items[0][price_data][unit_amount]'], '1500'); assert.match(await html('/pricing'), /\$(<!-- -->)?15</);
    assert.equal(to(await form('/api/billing/checkout', { every: 'year' })), 'https://checkout.stripe.test/pay'); const b = stripeCalls.at(-1).body; assert.equal(b['line_items[0][price_data][unit_amount]'], '12500'); assert.equal(b['line_items[0][price_data][recurring][interval]'], 'year'); assert.equal(b['subscription_data[metadata][user_id]'], me()); assert.equal(b.client_reference_id, me()); assert.match(b['custom_text[submit][message]'], /Cancel anytime/);
    assert.match(await html('/pricing'), /action="\/api\/billing\/checkout"|Sign up, then get Pro/); assert.match(await html('/pricing'), /Test mode\. No real money moves/);
  });
  await step('Pro starts and stops only when Stripe says so', async () => {
    const back = (who, id) => html(`/account?pro=1&session=cs__${who.replaceAll('-', '_')}__${id}`);
    sold('sub1'); assert.match(await back('someone-else', 'sub1'), /Your plan: Free/); assert.match(await back(me(), 'sub1'), /Your plan: Pro/); assert.equal(state.subs.get(me()).test, true);
    sold('sub1', { status: 'canceled' }); assert.match(await html('/account?back=1'), /Your plan: Free/);
    sold('sub_1'); assert.equal((await event('sub_1', 'whsec_wrong')).status, 400); assert.match(await html('/account'), /Your plan: Free/);
    assert.equal((await event('sub_1')).status, 200); let h = await html('/account?pro=1'); assert.match(h, /Your plan: Pro/); assert.match(h, /Welcome to Pro/); assert.match(h, /of (<!-- -->)?60(<!-- -->)? used/); assert.match(await html('/pricing'), /You have Pro/);
    assert.equal(to(await form('/api/billing/checkout')), '/account'); assert.equal(to(await form('/api/billing/portal')), 'https://billing.stripe.test/me');
    sold('sub_1', { cancel_at_period_end: true }); await event('sub_1'); assert.match(await html('/account'), /Ends(<!-- -->)? on/);
    sold('sub_0', { status: 'canceled' }); await event('sub_0'); assert.match(await html('/account'), /Your plan: Pro/);
    sold('sub_1', { status: 'canceled' }); await event('sub_1'); assert.match(await html('/account'), /Your plan: Free/); assert.equal((await event('sub_gone')).status, 500);
    sold('sub_1'); await event('sub_1');
  });
  await step('Legal Guidance is Pro only, gives sourced general rules, and keeps no story', async () => {
    const story = 'I got a summons in Georgia from a collector over an old card. SECRETSTORY about Pat Doe.', body = { story, place: 'Georgia' };
    state.subs.delete(me()); let n = calls.length, r = await jpost('/api/guidance', body); assert.equal(r.status, 403); assert.equal(r.upgrade, true); assert.equal(calls.length, n); assert.match(await html('/guidance'), /Legal Guidance is part of Pro/);
    sold('subg'); await html(`/account?pro=1&session=cs__${me().replaceAll('-', '_')}__subg`); assert.match(await html('/guidance'), /Say what is going on/);
    assert.equal((await jpost('/api/guidance', body, { 'sec-fetch-site': 'cross-site' })).status, 403);
    for (const b of [{ story, place: 'Atlantis' }, { story: 'help', place: 'Georgia' }, { topic: 'x', place: 'Georgia' }]) assert.equal((await jpost('/api/guidance', b)).status, 400); assert.equal(calls.length, n);
    assert.match((await jpost('/api/guidance', { story: `${story} banana`, place: 'Georgia' })).error, /could not find a legal question/); assert.match((await jpost('/api/guidance', { story: `${story} hide my money`, place: 'Georgia' })).error, /cannot help with that one/);
    assert.deepEqual((await jpost('/api/guidance', { ...body, story: `${story} unclear` })).questions, ['What kind of paper did you get?']);
    r = await jpost('/api/guidance', body); assert.equal(r.status, 200, JSON.stringify(r)); assert.doesNotMatch(r.topic, /4,200/); assert.deepEqual(r.questions, []);
    n = calls.length; const g = await jpost('/api/guidance', { topic: r.topic, place: 'Georgia', help: ['criminal', 'nonsense'] }); assert.equal(g.status, 200, JSON.stringify(g)); assert.equal(g.saved, true); assert.deepEqual(g.guide.help, ['criminal']);
    assert.deepEqual(g.guide.deadlines.map((x) => x.text), ['An answer is due within 30 days of service.']); assert.equal(g.guide.laws.length, 1); assert.doesNotMatch(JSON.stringify(g), /UNSOURCEDDATE|BADSTATE|Madeup|FAKELAW/);
    assert.doesNotMatch(JSON.stringify(calls.slice(n)), /SECRETSTORY|Pat Doe/); assert.doesNotMatch(JSON.stringify(state.history), /SECRETSTORY/); const h = await html('/history'); assert.match(h, /See the guidance/); assert.match(h, /within 30 days of service/);
    state.history = state.history.filter((x) => x.kind !== 'guidance'); state.subs.delete(me());
  });
  await step('every money event sends one email, and the billing page lists it', async () => {
    const bill = (id, o = {}) => { const i = { id, object: 'invoice', customer: 'cus_1', status: 'paid', billing_reason: 'subscription_create', amount_paid: 1200, amount_due: 1200, currency: 'usd', created: 1_800_662_400, status_transitions: { paid_at: 1_800_662_400 }, next_payment_attempt: null, hosted_invoice_url: `https://invoice.stripe.test/${id}`, invoice_pdf: `https://invoice.stripe.test/${id}/pdf`, parent: { subscription_details: { subscription: 'sub_1' } }, lines: { object: 'list', data: [{ description: '1 x Future Jurist Pro', period: { start: 1_800_662_400, end: 1_803_340_800 } }] }, ...o }; invoices.set(id, i); return i; };
    const sent = async (want, ...a) => { const n = mail.length; assert.equal((await tell(...a)).status, 200); assert.equal(mail.length, n + (want ? 1 : 0), JSON.stringify(mail.slice(n).map((x) => x.subject))); if (want) assert.match(mail.at(-1).subject, want); return mail.at(-1); };
    const first = await sent(/Welcome to Pro/, 'invoice.paid', bill('in_1')); assert.deepEqual(first.to, ['buyer@school.test']); assert.match(first.subject, /^\[Practice\]/);
    for (const t of ['$12.00', 'Pro, monthly', 'January 23, 2027 to February 23, 2027', 'invoice.stripe.test/in_1', `${SITE}/account/billing`]) assert(first.text.includes(t), t);
    await sent(/renewed/, 'invoice.paid', bill('in_2', { billing_reason: 'subscription_cycle' })); await sent(/Your receipt/, 'invoice.paid', bill('in_3', { billing_reason: 'subscription_update' })); await sent(null, 'invoice.paid', bill('in_4', { billing_reason: 'subscription_update', amount_paid: 0 })); invoices.delete('in_4');
    assert.match((await sent(/did not go through/, 'invoice.payment_failed', bill('in_5', { status: 'open', billing_reason: 'subscription_cycle', next_payment_attempt: 1_800_921_600 }))).text, /try again on January 26, 2027/); await sent(null, 'invoice.payment_failed', { ...bill('in_6'), id: 'in_6' }); invoices.delete('in_6');
    const now = (o = {}) => ({ ...subs.get('sub_1'), ...o }), was = (previous_attributes) => ({ data: { previous_attributes } });
    assert.match((await sent(/You canceled Pro/, 'customer.subscription.updated', now({ cancel_at_period_end: true, cancel_at: 1_803_340_800 }), was({ cancel_at_period_end: false, cancel_at: null }))).text, /until February 23, 2027/);
    await sent(/keep going/, 'customer.subscription.updated', now(), was({ cancel_at_period_end: true, cancel_at: 1_803_340_800 }));
    await sent(/plan has changed/, 'customer.subscription.updated', now(), was({ items: { data: [{ price: { unit_amount: 12000, recurring: { interval: 'year' } } }] } })); await sent(null, 'customer.subscription.updated', now(), was({ items: { data: [{ price: now().items.data[0].price, current_period_end: 1 }] } }));
    const y = subs.get('sub_1'), item = y.items.data[0], END = 1_832_198_400, soon = { ...bill('up'), id: undefined, billing_reason: 'upcoming', amount_due: 12500, lines: { object: 'list', data: [{ period: { start: END, end: END + 31_536_000 } }] } }, on = { top: { created: END - 30 * 86_400 } }; invoices.delete('up');
    await sent(null, 'invoice.upcoming', soon, on); // monthly plans get none
    subs.set('sub_1', { ...y, items: { data: [{ ...item, current_period_end: END, price: { ...item.price, unit_amount: 12500, recurring: { interval: 'year' } } }] } });
    const r1 = await sent(/renews soon/, 'invoice.upcoming', soon, on); for (const t of ['$125.00', 'January 23, 2028', 'Pro, yearly', `${SITE}/account/billing`]) assert(r1.text.includes(t), t);
    await sent(null, 'invoice.upcoming', soon, on); // the same renewal, told twice
    subs.get('sub_1').cancel_at_period_end = true; subs.get('sub_1').items.data[0].current_period_end = END + 86_400; await sent(null, 'invoice.upcoming', soon, on); subs.set('sub_1', y);
    await sent(/has ended/, 'customer.subscription.deleted', now());
    charges.set('ch_1', { id: 'ch_1', object: 'charge', customer: 'cus_1', amount_refunded: 500, currency: 'usd', created: 1_800_662_400, receipt_url: 'https://pay.stripe.test/ch_1' }); assert.match((await sent(/refund/, 'refund.created', { id: 're_1', object: 'refund', charge: 'ch_1', amount: 500, currency: 'usd', created: 1_800_662_400 })).text, /\$5\.00/);
    const extra = await sent(/extra pack is ready/, 'invoice.paid', bill('in_pack', { metadata: { pack: '1' }, parent: null, amount_paid: 800, billing_reason: 'manual' })); assert.match(extra.text, /\$8\.00/); assert.match(extra.text, /will not repeat/); assert.doesNotMatch(extra.text, /Pro, monthly/); invoices.delete('in_pack');
    const n = mail.length, again = { top: { id: 'evt_same' } }; await tell('invoice.paid', invoices.get('in_1'), again); await tell('invoice.paid', invoices.get('in_1'), again); assert.equal(mail.length, n + 1);
    mailbox.down = true; assert.equal((await tell('invoice.paid', invoices.get('in_1'), { top: { id: 'evt_retry' } })).status, 500); mailbox.down = false; assert.equal((await tell('invoice.paid', invoices.get('in_1'), { top: { id: 'evt_retry' } })).status, 200); assert.equal(mail.at(-1).once, 'evt_retry');
    assert.equal((await tell('invoice.paid', invoices.get('in_1'), {}, 'whsec_wrong')).status, 400);
    const h = await html('/account/billing'); for (const t of ['$12.00', 'https://invoice.stripe.test/in_1/pdf', 'Not paid yet', 'Refunds', '$5.00', 'https://pay.stripe.test/ch_1', 'Test mode.']) assert(h.includes(t), t);
  });
  await step('a member cancels in two clicks, sees the date, and can change their mind', async () => {
    assert.match(await html('/account'), /Cancel Pro/); assert.match(await html('/account/billing?cancel=1'), /Yes, cancel Pro/);
    assert.equal((await form('/api/billing/cancel', {}, { origin: 'https://evil.test' })).status, 403); assert.equal(subs.get('sub_1').cancel_at_period_end, false);
    assert.equal(to(await form('/api/billing/cancel')), '/account/billing?canceled=1'); assert.equal(subs.get('sub_1').cancel_at_period_end, true);
    const h = await html('/account/billing?canceled=1'), when = new Date(month() * 1000).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }); assert(h.includes(when)); assert.match(h, /Keep Pro/); assert.match(await html('/account'), /Your plan: Pro/);
    assert.equal(to(await form('/api/billing/cancel', { keep: '1' })), '/account/billing?kept=1'); assert.equal(subs.get('sub_1').cancel_at_period_end, false); assert.match(await html('/account/billing'), /Renews on/);
    subs.get('sub_1').status = 'past_due'; await event('sub_1'); assert.match(await html('/account/billing'), /last payment did not go through/); await form('/api/billing/cancel'); assert.equal(subs.get('sub_1').status, 'canceled'); assert.match(await html('/account'), /Your plan: Free/); sold('sub_1'); await event('sub_1');
  });
  await step('precedent says no when nothing fits, and stops at its limits', async () => {
    for (const [text, status] of [['A recipe for banana bread with walnuts. '.repeat(9), 422], [`${essay} nothingfits`, 422], [`${essay} cutoff`, 502]]) assert.equal((await find({ text })).status, status, text.slice(-20));
    const n = calls.length, used = state.uses.length; state.limit = 'mine'; assert.match((await find({})).error, /all 60 precedent searches in your Pro plan/); state.limit = 'site'; assert.match((await find({})).error, /The site has used up/); state.limit = 'ok';
    for (const [b, status] of [[{ side: 'x' }, 400], [{ text: 'short' }, 400], [{ text: 'x'.repeat(1_100_000) }, 413]]) assert.equal((await find(b)).status, status);
    assert.equal((await find({}, { 'sec-fetch-site': 'cross-site' })).status, 403); assert.equal(calls.length, n); assert.equal(state.uses.length, used); state.history = state.history.filter((x) => x.kind !== 'precedent');
  });
  await step('notes are saved, shown again and removed', async () => {
    assert.match(await (await submit('/cases/us-410-113', 'name="note"', { note: 'Ask about viability\r\nin class' })).text(), /Saved\./); assert.equal(state.notes[0].body, 'Ask about viability\nin class');
    assert.match(await html('/cases/us-410-113'), /Ask about viability/); assert.match(await html('/history'), /Ask about viability/);
    await submit('/history', 'Yes, remove it', {}); assert.equal(state.notes.length, 0);
  });
  await step('history can be paused, trimmed and cleared', async () => {
    await submit('/history', 'Pause history', {}); assert.deepEqual(await (await keep({ kind: 'case', id: 'us-393-503' })).json(), { saved: false }); assert.match(await html('/history'), /History is paused/);
    await submit('/history', 'Turn history back on', {}); await submit('/history', 'aria-label="Remove Tinker"', {}); assert.equal(state.history.length, 1);
    await submit('/history', 'Yes, clear it', {}); assert.equal(state.history.length, 0);
  });
  await step('cases still open if history is not working', async () => {
    state.broken = true; const h = await html('/cases/us-410-113'); assert.match(h, /could not load your notes/); assert.match(h, /Report a mistake/); assert.match(await html('/history'), /could not load your history/); assert.equal((await keep({ kind: 'case', id: 'us-410-113' })).status, 502); state.broken = false;
  });
  await step('an old session is renewed on its own', async () => {
    const k = [...jar.keys()].find((x) => x.endsWith('auth-token')); const s = JSON.parse(Buffer.from(jar.get(k).slice(7), 'base64url')); s.expires_at = 1; jar.set(k, `base64-${Buffer.from(JSON.stringify(s)).toString('base64url')}`);
    const r = await go('/cases/us-410-113'); assert.doesNotMatch(await r.text(), /Read this case free/); assert(r.headers.getSetCookie().length); assert.match(r.headers.get('cache-control') ?? '', /no-store|private/);
  });
  await step('logging out locks things again', async () => { const r = await submit('/account', 'Log out', {}); assert.equal(to(r), '/'); assert.match(await html('/cases/us-410-113'), /Read this case free/); assert.equal(to(await go('/account')), '/login?next=/account'); assert.equal(to(await go('/history')), '/login?next=/history'); assert.equal((await go('/api/history', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 401); });
  await step('email sign-up, confirmation and log-in', async () => {
    assert.match(await (await submit('/signup', 'type="email"', { email: 'pat@school.test', password: 'short' })).text(), /at least 10/i);
    assert.match(await (await submit('/signup', 'type="email"', { email: 'pat@school.test', password: 'a long password' })).text(), /Check .*pat@school\.test/);
    assert.match(await (await submit('/login', 'type="email"', { email: 'pat@school.test', password: 'a long password' })).text(), /Open the link/);
    assert.equal(to(await go('/auth/confirm?type=email&token_hash=pat@school.test')), '/welcome'); await submit('/account', 'Log out', {});
    assert.match(await (await submit('/login', 'type="email"', { email: 'pat@school.test', password: 'wrong password' })).text(), /do not match/);
    assert.equal(to(await submit('/login?next=/check', 'type="email"', { email: 'pat@school.test', password: 'a long password' })), '/check');
  });
  await step('password reset', async () => { assert.equal(to(await go('/auth/confirm?type=recovery&token_hash=pat@school.test')), '/account/password'); assert.match(await (await submit('/account/password', 'new-password', { password: 'another long one' })).text(), /is saved/); assert.equal(state.users.size && [...state.users.values()].at(-1).password, 'another long one'); });
  await step('bad and stolen links fail safely', async () => { for (const p of ['/auth/callback', '/auth/callback?code=nope', '/auth/confirm?type=email&token_hash=nope', '/auth/confirm?type=magiclink&token_hash=pat@school.test']) assert.equal(to(await go(p)), '/auth/problem', p); });
  await step('a flood from one place is slowed down', async () => {
    const seen = new Set(); for (let i = 0; i < 26; i++) for (const r of await Promise.all(Array.from({ length: 25 }, () => fetch(`${SITE}/api/ask`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.9' }, body: '{}' })))) seen.add(r.status);
    assert.deepEqual([...seen].sort(), [401, 429]); assert.equal((await fetch(`${SITE}/api/ask`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.10' }, body: '{}' })).status, 401);
  });
  await step('deleting an account', async () => {
    const n = state.users.size, id = [...state.users.keys()].at(-1); sold('sub_9', { metadata: { user_id: id } }); await event('sub_9'); assert.match(await (await submit('/account', 'name="confirm"', { confirm: 'no' })).text(), /Type the word delete/); assert.equal(state.users.size, n);
    assert.equal(to(await submit('/account', 'name="confirm"', { confirm: 'delete' })), '/signup?deleted=1'); assert.equal(state.users.size, n - 1); assert.equal(subs.get('sub_9').status, 'canceled'); assert.match(await html('/signup?deleted=1'), /have been deleted/);
  });
} catch (e) { failed = true; console.error('FAILED', String(e.stack).replace(/[\s\S]{0,}?(?=\n    at file)/, (m) => m.slice(0, 700))); }
next.kill(); fake.close(); fake.closeAllConnections(); claude.close(); claude.closeAllConnections(); pay.close(); pay.closeAllConnections();
process.exit(failed ? 1 : 0);
