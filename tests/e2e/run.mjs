// Runs the finished site against the stand-in above. See npm run test:sign-in.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { start, state } from './fake-supabase.mjs';
import { calls, startClaude } from './fake-claude.mjs';
const PORT = 3100, SITE = `http://localhost:${PORT}`;
const fake = start(54399), claude = startClaude(54398);
const next = spawn('node', ['node_modules/next/dist/bin/next', 'start', '-p', PORT], { env: { ...process.env, ANTHROPIC_API_KEY: 'test', ANTHROPIC_BASE_URL: 'http://127.0.0.1:54398' }, stdio: ['ignore', 'pipe', 'inherit'] });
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
const check = async (n) => (await go('/api/check', { method: 'POST', body: JSON.stringify({ cites: Array.from({ length: n }, () => ({ vol: 393, page: 503, reporter: 'U.S.', name: 'Tinker', year: 1969 })) }) })).json();
const to = (r) => { const l = r.headers.get('location'); return l && l.replace(SITE, ''); };
const step = async (name, fn) => { await fn(); console.log(`ok  ${name}`); };
let failed = false;
try {
  for (let i = 0; ; i++) { try { await fetch(SITE); break; } catch { if (i > 60) throw new Error('site did not start'); await new Promise((r) => setTimeout(r, 250)); } }
  await step('visitors get a preview, and the rest never leaves the server', async () => {
    const h = await html('/cases/us-410-113');
    assert.match(h, /Read the rest free/); assert.doesNotMatch(h, /I find myself still in fundamental disagreement/); assert(h.length < 90_000, `page is ${h.length}`);
    assert.doesNotMatch(await html('/cases/us-393-503'), /Read the rest free/);
    const r = await check(8); assert.equal(r.results.length, 5); assert.equal(r.preview, true);
  });
  const ask = async (question, headers = {}) => { const r = await go('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ question }) }); return { status: r.status, ...(await r.json()) }; };
  await step('visitors read prepared answers, but cannot spend a lookup', async () => {
    const h = await html('/ask?q=What%20is%20a%20jury%3F'); assert.match(h, /href="https:\/\/www\.uscourts\.gov\/glossary"/); assert.match(h, /render a verdict on matters of fact/);
    assert.match(await html('/ask?q=Can%20police%20search%20my%20car'), /Sign up free/); assert.equal((await ask('Can police search my car?')).status, 401); assert.equal((await go('/api/precedent', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 401); assert.match(await html('/precedent'), /Sign up free/); assert.equal(calls.length, 0);
  });
  await step('a made-up session cookie does not unlock anything', async () => {
    const forged = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${Buffer.from(JSON.stringify({ sub: 'x', email: 'x@x.test', exp: 9e9 })).toString('base64url')}.`;
    jar.set('sb-127-auth-token', `base64-${Buffer.from(JSON.stringify({ access_token: forged, refresh_token: 'x', expires_at: 9e9, user: { id: 'x' } })).toString('base64url')}`);
    assert.match(await html('/cases/us-410-113'), /Read the rest free/); assert.equal((await check(8)).results.length, 5); jar.clear();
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
    const h = await html('/cases/us-410-113'); assert.doesNotMatch(h, /Read the rest free/); assert.match(h, /Report a mistake/);
    const r = await check(8); assert.equal(r.results.length, 8); assert.equal(r.preview, false);
  });
  await step('members can report a mistake and change their answers', async () => {
    const r = await submit('/cases/us-410-113', 'name="message"', { message: 'Page 115 has a scanning error.' }); assert.match(await r.text(), /Thank you/); assert.equal(state.reports[0].case_id, 'us-410-113');
    await submit('/account', 'wants_email', { role: 'law', wants_email: 'on' }); assert.equal([...state.profiles.values()][0].wants_email, true);
  });
  const keep = (body, headers = {}) => go('/api/history', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  await step('history saves cases, checks and readings, without extra text', async () => {
    assert.deepEqual(await (await keep({ kind: 'case', id: 'us-410-113' })).json(), { saved: true }); await keep({ kind: 'case', id: 'us-410-113' });
    const cites = [{ cite: '393 U.S. 503', name: 'Tinker', status: 'found', actual: 'Tinker v. Des Moines, 393 U.S. 503 (1969)', caseId: 'us-393-503', text: 'SECRET' }];
    assert.equal((await keep({ kind: 'check', cites })).status, 200); assert.equal((await keep({ kind: 'reading', name: 'essay.pdf', words: 900, pages: 3, total: 1, cites, text: 'SECRET' })).status, 200);
    assert.equal(state.history.length, 3); assert.doesNotMatch(JSON.stringify(state.history), /SECRET/);
    const h = await html('/history'); assert.match(h, /href="\/cases\/us-410-113"/); assert.match(h, /essay\.pdf/); assert.match(h, />Overruled</); assert.match(h, /href="\/cases\/us-393-503"/);
    assert.equal((await keep({ kind: 'case', id: 'nope' })).status, 400); assert.equal((await keep({ kind: 'case', id: 'us-410-113' }, { 'sec-fetch-site': 'cross-site' })).status, 403);
  });
  await step('members look up new questions, and only sourced answers come back', async () => {
    const a = await ask('How are jurors paid?'); assert.equal(a.status, 200); assert.deepEqual(a.answer.paras, [{ text: 'Jurors are picked at random.', refs: [0] }, { text: 'Rules differ by state.', refs: [] }]); assert.equal(a.answer.sources[0].url, 'https://www.uscourts.gov/jury'); assert.equal(a.saved, true);
    const h = await html('/history'); assert.match(h, /How are jurors paid\?/); assert.match(h, /Jury service &lt;b&gt;/);
    assert.equal((await ask('a paused question')).status, 200);
    for (const q of ['an unsourced question', 'a badsite question', 'a recipe question', 'a refused question']) { const r = await ask(q); assert.equal(r.status, 422, q); assert.doesNotMatch(JSON.stringify(r), /UNSOURCED|BADSITE/); }
    assert.equal((await ask('a broken question')).status, 502);
    assert.doesNotMatch(JSON.stringify(calls), /school\.test|Sam/);
  });
  await step('lookups stop at the limits, before anything is spent', async () => {
    const n = calls.length, used = state.asks; state.limit = 'day'; assert.match((await ask('one more question')).error, /for today/); state.limit = 'month'; assert.match((await ask('one more question')).error, /this month/); state.limit = 'ok';
    assert.equal((await ask('x'.repeat(301))).status, 400); assert.equal((await ask('from another site', { 'sec-fetch-site': 'cross-site' })).status, 403);
    assert.equal(calls.length, n); assert.equal(state.asks, used); state.history = state.history.filter((x) => x.kind !== 'ask');
  });
  const essay = 'A public school suspended a student for a post made at home on a Saturday. The student sued and cites Tinker, 393 U.S. 503 (1969) and Roe v. Wade, 410 U.S. 113 (1973). SECRETDOC. '.repeat(3);
  const find = async (body, headers = {}) => { const r = await go('/api/precedent', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify({ text: essay, side: 'started', focus: '', ok: true, ...body }) }); return { status: r.status, ...(await r.json()) }; };
  await step('precedent shows only real cases and exact quotes, and keeps no document', async () => {
    const n = calls.length, r = await find({}); assert.equal(r.status, 200, JSON.stringify(r)); assert.equal(r.saved, true); assert.equal(calls.length, n + 3);
    assert.equal(r.precedent.issues.length, 1); const p = { ...r.precedent, ...r.precedent.issues[0] }; assert.deepEqual(p.for.map((x) => x.id), ['us-393-503']); assert.equal(p.for[0].type, 'majority'); assert.equal(p.for[0].page, '506'); assert.equal(p.for[0].cited, true); assert.equal(p.for[0].tip, ''); assert.equal(p.turns, '');
    assert.equal(p.against.length, 1); assert.equal(p.against[0].type, 'dissent'); assert.deepEqual(p.warn.map((x) => x.id), ['us-410-113']);
    assert.doesNotMatch(calls[n].system, /Plessy|Roe v\. Wade/); assert.doesNotMatch(calls.slice(n + 1).map((c) => c.messages[0].content).join(), /Plessy|SECRETDOC/); assert.doesNotMatch(JSON.stringify(calls.slice(n)), /school\.test|Sam\b/);
    assert.doesNotMatch(JSON.stringify(state.history), /SECRETDOC/); const h = await html('/history'); assert.match(h, /This is from a dissent/); assert.match(h, /This looks like a state law case/); assert.match(h, /href="\/cases\/us-393-503#p506"/);
    state.history.push({ ...state.history.find((x) => x.kind === 'precedent'), id: 9999, title: 'An older layout', data: { precedent: { for: [] } } }); assert.match(await html('/history'), /An older layout/);
    assert.match(await html('/precedent'), /This is not a real client/);
  });
  await step('precedent says no when nothing fits, and stops at its limits', async () => {
    for (const [text, status] of [['A recipe for banana bread with walnuts. '.repeat(9), 422], [`${essay} nothingfits`, 422], [`${essay} cutoff`, 502]]) assert.equal((await find({ text })).status, status, text.slice(-20));
    const n = calls.length, used = state.finds; state.limit = 'day'; assert.match((await find({})).error, /5 precedent searches for today/); state.limit = 'month'; assert.match((await find({})).error, /this month/); state.limit = 'ok';
    for (const [b, status] of [[{ ok: false }, 400], [{ side: 'x' }, 400], [{ text: 'short' }, 400], [{ text: 'x'.repeat(1_100_000) }, 413]]) assert.equal((await find(b)).status, status);
    assert.equal((await find({}, { 'sec-fetch-site': 'cross-site' })).status, 403); assert.equal(calls.length, n); assert.equal(state.finds, used); state.history = state.history.filter((x) => x.kind !== 'precedent');
  });
  await step('notes are saved, shown again and removed', async () => {
    assert.match(await (await submit('/cases/us-410-113', 'name="note"', { note: 'Ask about viability\r\nin class' })).text(), /Saved\./); assert.equal(state.notes[0].body, 'Ask about viability\nin class');
    assert.match(await html('/cases/us-410-113'), /Ask about viability/); assert.match(await html('/history'), /Ask about viability/);
    await submit('/history', 'name="case"', {}); assert.equal(state.notes.length, 0);
  });
  await step('history can be paused, trimmed and cleared', async () => {
    await submit('/history', 'Pause history', {}); assert.deepEqual(await (await keep({ kind: 'case', id: 'us-393-503' })).json(), { saved: false }); assert.match(await html('/history'), /History is paused/);
    await submit('/history', 'Turn history back on', {}); await submit('/history', 'aria-label="Remove essay.pdf"', {}); assert.equal(state.history.length, 2);
    await submit('/history', 'Yes, clear it', {}); assert.equal(state.history.length, 0);
  });
  await step('cases still open if history is not working', async () => {
    state.broken = true; const h = await html('/cases/us-410-113'); assert.match(h, /could not load your notes/); assert.match(h, /Report a mistake/); assert.match(await html('/history'), /could not load your history/); assert.equal((await keep({ kind: 'case', id: 'us-410-113' })).status, 502); state.broken = false;
  });
  await step('an old session is renewed on its own', async () => {
    const k = [...jar.keys()].find((x) => x.endsWith('auth-token')); const s = JSON.parse(Buffer.from(jar.get(k).slice(7), 'base64url')); s.expires_at = 1; jar.set(k, `base64-${Buffer.from(JSON.stringify(s)).toString('base64url')}`);
    const r = await go('/cases/us-410-113'); assert.doesNotMatch(await r.text(), /Read the rest free/); assert(r.headers.getSetCookie().length); assert.match(r.headers.get('cache-control') ?? '', /no-store|private/);
  });
  await step('logging out locks things again', async () => { const r = await submit('/account', 'Log out', {}); assert.equal(to(r), '/'); assert.match(await html('/cases/us-410-113'), /Read the rest free/); assert.equal(to(await go('/account')), '/login?next=/account'); assert.equal(to(await go('/history')), '/login?next=/history'); assert.equal((await go('/api/history', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status, 401); });
  await step('email sign-up, confirmation and log-in', async () => {
    assert.match(await (await submit('/signup', 'type="email"', { email: 'pat@school.test', password: 'short' })).text(), /at least 10/i);
    assert.match(await (await submit('/signup', 'type="email"', { email: 'pat@school.test', password: 'a long password' })).text(), /Check .*pat@school\.test/);
    assert.match(await (await submit('/login', 'type="email"', { email: 'pat@school.test', password: 'a long password' })).text(), /Open the link/);
    assert.equal(to(await go('/auth/confirm?type=email&token_hash=pat@school.test')), '/welcome'); await submit('/account', 'Log out', {});
    assert.match(await (await submit('/login', 'type="email"', { email: 'pat@school.test', password: 'wrong password' })).text(), /do not match/);
    assert.equal(to(await submit('/login?next=/read', 'type="email"', { email: 'pat@school.test', password: 'a long password' })), '/read');
  });
  await step('password reset', async () => { assert.equal(to(await go('/auth/confirm?type=recovery&token_hash=pat@school.test')), '/account/password'); assert.match(await (await submit('/account/password', 'new-password', { password: 'another long one' })).text(), /is saved/); assert.equal(state.users.size && [...state.users.values()].at(-1).password, 'another long one'); });
  await step('bad and stolen links fail safely', async () => { for (const p of ['/auth/callback', '/auth/callback?code=nope', '/auth/confirm?type=email&token_hash=nope', '/auth/confirm?type=magiclink&token_hash=pat@school.test']) assert.equal(to(await go(p)), '/auth/problem', p); });
  await step('deleting an account', async () => {
    const n = state.users.size; assert.match(await (await submit('/account', 'name="confirm"', { confirm: 'no' })).text(), /Type the word delete/); assert.equal(state.users.size, n);
    assert.equal(to(await submit('/account', 'name="confirm"', { confirm: 'delete' })), '/signup?deleted=1'); assert.equal(state.users.size, n - 1); assert.match(await html('/signup?deleted=1'), /have been deleted/);
  });
} catch (e) { failed = true; console.error('FAILED', e); }
next.kill(); fake.close(); fake.closeAllConnections(); claude.close(); claude.closeAllConnections();
process.exit(failed ? 1 : 0);
