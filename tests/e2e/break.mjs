// Ten pretend students, 5 free and 5 Pro, try hard to break the finished site. Every problem is listed, not only the first. See npm run test:sign-in.
import http from 'node:http';
import { calls, pace } from './fake-claude.mjs';
import { DB, SITE, Student, buyPro, db, idOf, server, stop, times, up } from './students.mjs';
const all = Array.from({ length: 10 }, (_, i) => new Student(i)), free = all.slice(0, 5), pro = all.slice(5);
const each = (fn, who = all) => Promise.all(who.map(fn)), many = (n, fn) => Promise.all(Array.from({ length: n }, (_, i) => fn(i)));
const tally = (rs) => JSON.stringify(rs.reduce((o, r) => ({ ...o, [r.status]: (o[r.status] ?? 0) + 1 }), {}));
const count = async (sql, args) => Number((await db.query(sql, args)).rows[0].n);
let broke = 0, tried = 0;
const ok = (good, what) => { tried++; if (!good) { broke++; console.log(`BROKE  ${what}`); } };
const step = async (name, fn) => { const t = performance.now(); try { await fn(); } catch (e) { ok(false, `${name}: ${String(e.stack).slice(0, 500)}`); } console.log(`ok  ${name} (${Math.round(performance.now() - t)} ms)`); };
/** Sends anything at all and reports what came back, even an error page. */
const raw = async (s, path, init = {}) => { const t = performance.now(); try { const r = await fetch(new URL(path, SITE), { redirect: 'manual', ...init, headers: { cookie: s ? [...s.jar].map(([k, v]) => `${k}=${v}`).join('; ') : '', ...init.headers } }); return { status: r.status, text: await r.text(), to: r.headers.get('location'), ms: performance.now() - t }; } catch (e) { return { status: 0, text: String(e), ms: performance.now() - t }; } };
const J = { 'content-type': 'application/json' };
const send = (s, path, body, headers = {}) => raw(s, path, { method: 'POST', headers: { ...J, ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const API = ['ask', 'precedent', 'brief', 'practice', 'check', 'history', 'marks', 'guidance'].map((x) => `/api/${x}`);
const essay = 'A public school suspended a student for a post made at home on a Saturday. The student sued and cites Tinker, 393 U.S. 503 (1969). '.repeat(3);
const NUL = '\u0000', HALF = '\ud83d'; // characters a database cannot store
try {
  await up();
  await step('10 students sign up, 5 buy Pro at the same moment', async () => {
    await each(async (s) => { await s.form(await s.google('/signup'), 'wants_email', { role: s.role, name: s.mark, school: 'Test College' }); });
    const got = await each((s) => buyPro(s), pro); got.forEach((g, i) => ok(/Your plan: Pro/.test(g.html), `${pro[i].email} paid and did not get Pro`));
    ok(/Your plan: Free/.test(await free[0].page(got[0].link)), 'a free student got Pro with someone else’s payment link');
    ok(await count('select count(*) n from public.subscriptions') === 5, 'wrong number of Pro plans');
    await free[1].page('/account?pro=1&session=cs__made__up'); ok(!/Your plan: Pro/.test(await free[1].page('/account')), 'a made-up payment gave Pro');
  });
  await step('a Google sign-in cannot be faked, reused or handed to someone else', async () => {
    const start = async (s) => (await s.form('/login', 'Continue with Google', {})).headers.get('location'), lost = (r) => r.status === 303 && r.headers.get('location') === `${SITE}/auth/problem` && !r.headers.getSetCookie().some((c) => /auth-token/.test(c));
    const a = new Student(4), b = new Student(5), mine = await a.pass(await start(a)), theirs = await b.pass(await start(b));
    ok(lost(await new Student(6).back(mine)), 'a browser that never started got in'); ok(lost(await a.back(theirs)), 'someone else’s pass worked'); ok(lost(await a.back(mine)), 'a failed try could be repeated');
    const again = await a.pass(await start(a)); ok(lost(await b.back({ ...again, id_token: 'x' })), 'a made-up pass worked');
    const mix = await start(a); ok(lost(await a.back({ ...(await a.pass(mix)), id_token: theirs.id_token })), 'an old pass worked with a new trip');
    ok(lost(await a.back({ error: 'access_denied', state: 'x' })), 'closing Google was not handled'); ok(lost(await a.go('/auth/google', { method: 'POST', body: '{', headers: { 'content-type': 'application/json' } })), 'junk was not handled');
    const good = await a.pass(await start(a)); ok(!lost(await a.back(good)), 'a real sign-in failed'); a.jar.clear(); ok(lost(await a.back(good)), 'a used pass worked again');
  });
  await step('nonsense sent to every tool', async () => {
    const junk = ['', '{', 'null', '[]', '0', '"hi"', '{"question":{"a":1}}', '{"id":["us-393-503"]}', '{"cites":[null,1,"x",{}]}', '{"cites":[{"vol":1e99,"page":-1,"reporter":"U.S."}]}', '{"kind":"check","cites":[null,{"cite":{}}]}', '{"kind":"practice","question":"x","turns":[null,{"q":1}]}', '{"precedent":{"issues":[null]},"answer":null}', '{"precedent":{"question":"Can a school do this?","issues":[null,{"for":[null]}]}}', '{"story":[],"place":"Georgia"}', '{"topic":{"x":1},"place":"Georgia"}', '{"remove":-1}', '{"case":"us-393-503","id":"x"}', '{"__proto__":{"x":1},"kind":"__proto__"}', `{"question":"${'('.repeat(3900)}"}`];
    await each(async (s) => { for (const p of API) for (const j of junk) { const r = await send(s, p, j); ok(r.status < 500 && r.status > 0, `${p} gave ${r.status} for ${j.slice(0, 60)}`); } }, [free[0], pro[0]]);
    for (const p of API) { ok((await send(null, p, '{}')).status === 401, `${p} let a stranger in`); ok((await raw(free[0], p)).status === 405, `${p} answered a plain visit`); }
  });
  await step('requests from another site, and requests that are too big', async () => {
    for (const p of API) ok((await send(free[0], p, '{"cites":[{"vol":393,"page":503,"reporter":"U.S."}]}', { 'sec-fetch-site': 'cross-site' })).status === 403, `${p} took a request from another site`);
    for (const p of API) ok((await send(free[0], p, '{"cites":[{"vol":393,"page":503,"reporter":"U.S."}]}', { 'content-type': 'text/plain' })).status === 403, `${p} took a plain form post`);
    // Says nothing about its size, so only reading it can tell.
    const flood = (s, path) => new Promise((done) => { let sent = 0; const t = performance.now(), r = http.request(`${SITE}${path}`, { method: 'POST', headers: { ...J, cookie: [...s.jar].map(([k, v]) => `${k}=${v}`).join('; '), 'transfer-encoding': 'chunked' } }, (x) => { x.resume(); r.destroy(); done({ status: x.statusCode, sent, ms: performance.now() - t }); }); r.on('error', () => done({ status: 0, sent, ms: performance.now() - t })); const block = 'x'.repeat(64_000); const go = () => { while (sent < 9e6) { sent += block.length; if (!r.write(block)) return r.once('drain', go); } r.end(); }; go(); });
    for (const p of API) { const f = await flood(free[0], p); ok(f.status >= 400 && f.status < 500, `${p} gave ${f.status} to 9 MB with no stated size`); ok(f.ms < 1500, `${p} took ${Math.round(f.ms)} ms to refuse 9 MB`); }
  });
  await step('double clicks do not make doubles', async () => {
    const s = pro[3]; s.id = await idOf(s); const n = await many(6, () => send(s, '/api/brief', { id: 'us-393-503' })); ok(n.every((r) => r.status === 200), `six clicks on one brief: ${tally(n)}`);
    const klass = await each((x) => send(x, '/api/brief', { id: 'us-393-503' })); ok(klass.every((r) => r.status === 200), `ten students opening one brief: ${tally(klass)}`);
    ok(await count("select count(*) n from public.history where user_id = $1 and ref = 'brief-us-393-503'", [s.id]) === 1, 'one brief was saved more than once');
    const made = calls.filter((c) => JSON.stringify(c.messages).includes('Tinker v. Des Moines') && JSON.stringify(c.messages).includes('<case ')).length; ok(made === 1, `six clicks on one brief paid the AI ${made} times`);
    ok(await count("select count(*) n from public.ask_log where user_id = $1 and kind = 'brief'", [s.id]) <= 1, `six clicks on one brief used ${await count("select count(*) n from public.ask_log where user_id = $1 and kind = 'brief'", [s.id])} briefs from the plan`);
  });
  await step('odd characters are saved, not lost', async () => {
    const s = free[1], p = pro[1];
    const q = await send(s, '/api/ask', { question: `How are jurors paid ${NUL} in ${HALF} county?` }); ok(q.status === 200 && JSON.parse(q.text).saved, `a question with odd characters was not saved (${q.status})`);
    const emoji = await send(s, '/api/precedent', { text: `${essay}${NUL}${HALF}`, side: 'started', focus: '😀'.repeat(150) + 'x', ok: true }); ok(emoji.status === 200 && JSON.parse(emoji.text).saved, `a search with odd characters failed (${emoji.status})`);
    const chk = await send(s, '/api/history', { kind: 'check', cites: [{ cite: '1 U.S. 1', status: 'found', name: `a${'😀'.repeat(120)}` }] }); ok(chk.status === 200, `a check with a long emoji name was not saved (${chk.status})`);
    ok(/Saved\./.test(await (await s.form('/cases/us-410-113', 'name="note"', { note: `Note ${NUL} here 😀` })).text()), 'a note with an odd character was refused');
    ok(/Thank you/.test(await (await s.form('/cases/us-410-113', 'name="message"', { message: `Page 115 is ${NUL} wrong here` })).text()), 'a report with an odd character was refused');
    await send(p, '/api/brief', { id: 'us-393-503' }); const m = await send(p, '/api/marks', { case: 'us-393-503', id: null, style: 'note', quote: `the ${HALF}student`, start: 3, note: `hm ${NUL} ok` }); ok(m.status === 200, `a comment with an odd character was refused (${m.status})`);
    const course = `${'x'.repeat(59)}😀`; await p.form('/cases/us-393-503', 'name="course"', { course }); ok((await p.page('/history')).includes('x'.repeat(59)), 'a course with an emoji at the end was lost');
    ok((await send(p, '/api/guidance', { story: `I got a summons ${NUL} in Georgia from a debt collector ${HALF}.`, place: 'Georgia' })).status === 200, 'guidance failed on an odd character');
    await s.form('/account', 'name="school"', { name: `${'y'.repeat(79)}😀`, role: 'law', school: `A${NUL}B` }); ok((await s.page('/account')).includes('y'.repeat(79)), 'a name with an emoji at the end was refused');
  });
  await step('strange web addresses', async () => {
    const urls = ['/cases/%00', '/cases/%E0%A4%A', '/cases/..%2f..%2fetc%2fpasswd', '/cases/us-393-503%27%20OR%201=1', '/cases?q=%00', '/cases?q=%22%22%22', '/cases?q=*', '/cases?q=NEAR(a%20b)', '/cases?q=%22%20OR%20%22', '/cases?q=a&q=b&letter=a&letter=b&from=x&own[]=1', `/cases?q=${'a%20'.repeat(300)}`, '/cases?q=%F0%9F%98%80', `/cases?q=${encodeURIComponent('v. "" -x AND OR NOT ^ :')}`, '/history?q=%00', '/history?q=%25_%25', '/history?course=%00&course=2', '/cases/courses?name=%00', '/cases/courses?name=a&name=b', '/cases/courses?name=a&q=%00', '/cases/courses?q=%22', '/ask?q=%00', '/ask?q=a&q=b', `/ask?q=${'z'.repeat(5000)}`, '/check?example=1&example=2', '/welcome?next=//evil.test', '/welcome?next=a&next=b', '/login?next=a&next=b', '/signup?next=%00', '/account?pro=1&session=a&session=b', '/account/billing?canceled=1&canceled=2', '/account?pro=1&session=..%2f..%2fcustomers', '/guidance?x=1', '/precedent?x[]=1', '/pricing?problem=1&problem=2', '/nowhere', '/api/nowhere', '/auth/callback?code=x&code=y', '/auth/confirm?type=x&token_hash=y'];
    for (const s of [free[2], pro[2], null]) for (const u of urls) { const r = await raw(s, u); ok(r.status < 500 && r.status > 0, `${u} gave ${r.status} to ${s ? s.email : 'a visitor'}`); }
    for (const next of ['//evil.test', '/\\evil.test', 'https://evil.test', '/%09/evil.test', '/\t/evil.test', '/./\\evil.test', '/login?next=/login', '/..//evil.test']) { const s = new Student(3); const to = await s.google(`/login?next=${encodeURIComponent(next)}`); ok(!new URL(to, SITE).host.includes('evil'), `signing in with next=${JSON.stringify(next)} led to ${to}`); }
  });
  await step('script typed everywhere stays plain text', async () => {
    const s = pro[3], bad = '</script><script>alert(1)</script><img src=x onerror=alert(1)>', own = 'onerror=alert(1)>';
    await s.form('/account', 'name="school"', { name: bad, role: 'law', school: bad }); await s.form('/cases/us-410-113', 'name="note"', { note: bad }); await s.form('/cases/us-410-113', 'name="course"', { course: bad.slice(0, 60) });
    await send(s, '/api/history', { kind: 'check', cites: [{ cite: bad, status: 'found', name: bad, actual: bad }] }); await send(s, '/api/ask', { question: `What is ${bad}` });
    for (const p of ['/account', '/history', '/cases/courses', '/cases/us-410-113', `/cases?q=${encodeURIComponent(bad)}`, `/history?q=${encodeURIComponent(bad)}`, `/ask?q=${encodeURIComponent(bad)}`, `/cases/courses?name=${encodeURIComponent(bad)}`]) { const h = (await raw(s, p)).text; ok(!h.includes(`<img src=x ${own}`) && !h.includes('<script>alert(1)'), `script came back alive on ${p}`); }
  });
  await step('limits hold when everyone clicks at once', async () => {
    const used = (s, k) => count('select count(*) n from public.ask_log where user_id = $1 and kind = $2', [s.id, k]); await each(async (s) => { s.id = await idOf(s); });
    await each(async (s) => { const b = await used(s, 'precedent'), rs = await many(12, () => send(s, '/api/precedent', { text: essay, side: 'started', focus: '' })); ok(rs.filter((r) => r.status === 200).length === 5 - b, `${s.email} got ${tally(rs)} precedent searches after ${b}`); }, free);
    const g = await each((s) => many(8, () => send(s, '/api/guidance', { topic: 'Being sued by a debt collector in a county court', place: 'Georgia', help: [] })), pro); const flat = g.flat(); ok(flat.filter((r) => r.status === 200).length <= 15 && flat.every((r) => [200, 429].includes(r.status)), `guidance went past the site budget: ${tally(flat)}`);
    ok(await count("select count(*) n from public.ask_log where kind = 'guidance'") <= 15, 'more than 15 guidance lookups counted');
    for (const s of free) { ok((await send(s, '/api/guidance', { story: essay, place: 'Georgia', pro: true, plan: 'pro' })).status === 403, 'a free student got guidance'); }
  });
  await step('one student cannot touch another, even by guessing numbers', async () => {
    const [a, b] = [free[1], free[2]], row = (await db.query('select id from public.history where user_id = $1 limit 1', [a.id])).rows[0].id;
    const before = await count('select count(*) n from public.history where user_id = $1', [a.id]);
    const mark = (await db.query('select id from public.marks limit 1')).rows[0]?.id; if (mark) { await send(b, '/api/marks', { remove: Number(mark) }); const r = await send(b, '/api/marks', { case: 'us-393-503', id: Number(mark), style: 'pink', quote: 'x', start: 0, note: '' }); ok(r.status !== 200, 'changed another student’s highlight'); ok(await count('select count(*) n from public.marks where id = $1', [mark]) === 1, 'removed another student’s highlight'); }
    const rest = (t, init) => fetch(`${DB}/rest/v1/${t}`, { ...init, headers: { authorization: `Bearer ${b.token()}`, apikey: 'test', ...J } });
    await rest(`history?id=eq.${row}`, { method: 'DELETE' }); await rest(`history?user_id=eq.${a.id}`, { method: 'DELETE' }); await rest(`profiles?id=eq.${a.id}`, { method: 'PATCH', body: '{"name":"hacked"}' });
    ok(await count('select count(*) n from public.history where user_id = $1', [a.id]) === before, 'deleted another student’s history'); ok(await count("select count(*) n from public.profiles where name = 'hacked'") === 0, 'renamed another student');
    for (const [t, body] of [['subscriptions', { user_id: b.id, status: 'active' }], ['ask_log', { user_id: b.id, kind: 'ask' }], ['billing_emails', { event: 'x' }]]) ok((await rest(t, { method: 'POST', body: JSON.stringify(body) })).status >= 400, `a student wrote straight into ${t}`);
    ok((await rest(`profiles?id=eq.${b.id}`, { method: 'PATCH', body: '{"email":"boss@school.test"}' })).status >= 400, 'a student changed their stored email');
  });
  await step('forms from another site do nothing', async () => {
    const s = pro[4]; for (const p of ['checkout', 'cancel', 'portal']) ok((await raw(s, `/api/billing/${p}`, { method: 'POST', headers: { origin: 'https://evil.test', 'content-type': 'application/x-www-form-urlencoded' }, body: 'every=month' })).status === 403, `billing ${p} took a form from another site`);
    ok((await raw(null, '/api/billing/webhook', { method: 'POST', body: '{"type":"customer.subscription.updated"}' })).status === 400, 'a fake payment notice was accepted');
    for (const p of ['checkout', 'cancel', 'portal']) { const r = await raw(s, `/api/billing/${p}`, { method: 'POST', headers: { origin: SITE, ...J }, body: '{' }); ok(r.status < 500, `billing ${p} gave ${r.status} for a broken form`); }
    ok(/Your plan: Pro/.test(await s.page('/account')), 'Pro was lost');
  });
  await step('a busy account stays fast', async () => {
    const s = pro[0], big = (await db.query("select data from public.history where kind = 'precedent' limit 1")).rows[0].data;
    await db.query("insert into public.history (user_id, kind, title, data) select $1, 'precedent', 'Search ' || n, $2::jsonb from generate_series(1, 200) n", [s.id, JSON.stringify(big)]);
    const h = await raw(s, '/history'); ok(h.status === 200, `history gave ${h.status}`); console.log(`    history with 200 searches: ${Math.round(h.text.length / 1000)} KB in ${Math.round(h.ms)} ms`); ok(h.text.length < 1_500_000, `history with 200 searches is ${Math.round(h.text.length / 1000)} KB`);
    const more = await raw(s, '/history?show=precedent&page=2'); ok(more.status === 200 && more.text.includes('Older') && more.text.length < 1_500_000, `page 2 of a long history: ${more.status}, ${Math.round(more.text.length / 1000)} KB`); for (const u of ['show=x', 'show=precedent&page=-1', 'show=precedent&page=1e9', 'show=__proto__', 'show=ask&page=x']) ok((await raw(s, `/history?${u}`)).status === 200, `/history?${u} broke`);
    const slow = []; for (const q of ['the right to a fair trial and due process of law in state courts with equal protection', 'constitution government right state federal court act congress power person process speech', 'negligence', '"clear and present danger"', 'who can sue the president of the united states for damages']) { const r = await raw(s, `/cases?q=${encodeURIComponent(q)}`); slow.push(Math.round(r.ms)); } console.log(`    searches took ${slow.join(', ')} ms`); ok(Math.max(...slow) < 800, `a search took ${Math.max(...slow)} ms`);
    const t = performance.now(); await many(40, (i) => raw(all[i % 10], `/cases?q=${encodeURIComponent('constitution government right state federal court act congress power')}&from=${['us', 'fed', 'state', ''][i % 4]}`)); const took = performance.now() - t; console.log(`    40 heavy searches at once: ${Math.round(took)} ms`);
    const c = await raw(s, '/cases/us-410-113'); console.log(`    a long case: ${Math.round(c.text.length / 1000)} KB in ${Math.round(c.ms)} ms`);
  });
  await step('checks with 200 citations, many at once', async () => {
    const cites = Array.from({ length: 40 }, (_, i) => ({ vol: 300 + i, page: 1 + i * 7, reporter: 'U.S.', name: 'Smith v. Jones', year: 1950 }));
    const rs = await each((s) => many(5, () => send(s, '/api/check', { cites })), pro); ok(rs.flat().every((r) => r.status === 200 && JSON.parse(r.text).results.length === 40), `five Pro students checking 200 citations: ${tally(rs.flat())}`);
  });
  await step('an account deleted in one tab while another tab keeps working', async () => {
    const s = free[4], other = new Student(4); other.jar = new Map(s.jar);
    await s.form('/account', 'name="confirm"', { confirm: 'delete' });
    for (const p of ['/', '/history', '/cases/courses', '/account', '/precedent', '/ask', '/cases/us-393-503', '/welcome', '/pricing', '/account/billing', '/guidance', '/check']) { const r = await raw(other, p); ok(r.status < 500 && r.status > 0, `${p} gave ${r.status} after the account was deleted`); }
    for (const [p, b] of [['/api/ask', { question: 'How are jurors paid here?' }], ['/api/history', { kind: 'case', id: 'us-393-503' }], ['/api/brief', { id: 'us-393-503' }]]) { const r = await send(other, p, b); ok(p !== '/api/history' ? r.status === 401 : r.status < 500 && !/"saved":true/.test(r.text), `${p} gave ${r.status} after the account was deleted`); }
    ok(await count('select count(*) n from public.history where user_id = $1', [s.id]) === 0, 'something was kept after deletion');
  });
  await step('the AI goes slow, then fails', async () => {
    const s = pro[2], before = await count("select count(*) n from public.ask_log where user_id = $1", [s.id]); pace.fail = 500; const r = await send(s, '/api/ask', { question: 'How are grand juries picked in Ohio?' }); pace.fail = 0; ok(r.status === 502 && /Wait a moment/.test(r.text), `a failed AI call gave ${r.status}`);
    const after = await count("select count(*) n from public.ask_log where user_id = $1", [s.id]); console.log(`    a failed answer used ${after - before} from the plan`);
    pace.junk = true; for (const [p, b] of [['/api/ask', { question: 'How are grand juries picked in Iowa?' }], ['/api/precedent', { text: essay, side: 'started', focus: '' }], ['/api/brief', { id: 'us-384-436' }]]) { const x = await send(s, p, b); ok([422, 502].includes(x.status), `${p} gave ${x.status} when the AI sent nonsense`); } pace.junk = false;
  });
  const t = [...times].sort((a, b) => a - b); console.log(`${times.length} ordinary requests, half within ${Math.round(t[t.length >> 1])} ms`);
  const noise = server.errors.split('\n').filter((l) => l.trim() && !/^ai stopped early: end_turn/.test(l) && !/^(ask|brief|precedent|guidance|practice|billing).{0,40}failed/.test(l)); ok(!noise.length, `the server printed errors: ${noise.join('\n').slice(0, 1200)}`);
} catch (e) { ok(false, String(e.stack).slice(0, 1200)); }
console.log(`${tried} attempts, ${broke} broke something`);
stop(broke > 0);
