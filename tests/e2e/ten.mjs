// Ten pretend students use the finished site at the same time. Nothing here reaches the internet. See npm run test:sign-in.
import assert from 'node:assert/strict';
import { calls } from './fake-claude.mjs';
import { stripeCalls, subs } from './fake-stripe.mjs';
import { SITE, DB, Student, db, mail, server, stop, times, up } from './students.mjs';
const N = 10;
const all = Array.from({ length: N }, (_, i) => new Student(i)), shopper = all[9];
const each = (fn, who = all) => Promise.all(who.map(fn));
const step = async (name, fn) => { const t = performance.now(); await fn(); console.log(`ok  ${name} (${Math.round(performance.now() - t)} ms)`); };
const tally = (rs) => rs.reduce((o, r) => ({ ...o, [r.status]: (o[r.status] ?? 0) + 1 }), {});
const count = async (sql) => Number((await db.query(sql)).rows[0].n);
const essay = 'A public school suspended a student for a post made at home on a Saturday. The student sued and cites Tinker, 393 U.S. 503 (1969). '.repeat(3);
let failed = false;
try {
  await up();
  await step('10 students sign up with Google at once, each into their own account', async () => {
    await each(async (s) => {
      const to = await s.google('/signup'); assert.match(to, /^\/welcome/); assert((await s.page(to)).includes(s.email));
      assert.equal((await s.form(to, 'wants_email', { role: s.role, name: s.mark, school: 'Test College' })).status, 303);
    });
    assert.equal(await count('select count(*) n from auth.users'), N);
    const rows = (await db.query('select email, name, role, wants_email from public.profiles')).rows;
    for (const s of all) assert.deepEqual(rows.find((r) => r.email === s.email), { email: s.email, name: s.mark, role: s.role, wants_email: false });
  });
  await step('everyone can open every page', () => each(async (s) => { for (const p of ['/', '/precedent', '/cases', '/cases?q=speech', '/cases/us-393-503', '/check', '/ask', '/pricing', '/history', '/account', '/about', '/privacy']) await s.page(p); }));
  await step('everyone reads a case, saves a note and reports a mistake', async () => {
    await each(async (s) => {
      assert.equal((await s.post('/api/history', { kind: 'case', id: 'us-410-113' })).saved, true);
      assert.match(await (await s.form('/cases/us-410-113', 'name="note"', { note: `Private note ${s.mark}` })).text(), /Saved\./);
      assert.match(await (await s.form('/cases/us-410-113', 'name="message"', { message: `Page 115 looks wrong to ${s.mark}` })).text(), /Thank you/);
    }); assert.equal(await count('select count(*) n from public.reports'), N);
  });
  await step('citation checks tell real cases from a made-up one', () => each(async (s) => {
    const r = await s.post('/api/check', { cites: [{ vol: 393, page: 503, reporter: 'U.S.', name: 'Tinker', year: 1969 }, { vol: 393, page: 504, reporter: 'U.S.', name: 'Madeup v. Invented', year: 1969 }] });
    assert.equal(r.results.length, 2, JSON.stringify(r)); assert.equal(r.results[0].status, 'found'); assert.notEqual(r.results[1].status, 'found');
  }));
  await step('9 free students each send 12 questions at once: exactly 8 go through', () => each(async (s) => {
    const rs = await Promise.all(Array.from({ length: 12 }, (_, i) => s.post('/api/ask', { question: `How are jurors paid in ${s.mark} county ${i}?` })));
    assert.deepEqual(tally(rs), { 200: 8, 429: 4 }); assert.match(rs.find((r) => r.status === 429).error, /all 8 questions in your free plan/);
  }, all.slice(0, 9)));
  await step('everyone searches for precedent, and gets a brief, up to the free limits. The judge is not for Free', () => each(async (s) => {
    const found = await Promise.all(Array.from({ length: 7 }, () => s.post('/api/precedent', { text: essay, side: 'started', focus: '', ok: true })));
    assert.deepEqual(tally(found), { 200: 5, 429: 2 }); const { precedent } = found.find((r) => r.status === 200); assert.equal(precedent.issues[0].for[0].id, 'us-393-503');
    const briefs = []; for (let i = 0; i < 4; i++) { briefs.push(await s.post('/api/brief', { id: 'us-393-503' })); if (i < 2) await fetch(`${DB}/rest/v1/history?ref=eq.brief-us-393-503`, { method: 'DELETE', headers: { authorization: `Bearer ${s.token()}`, apikey: 'test' } }); } assert.deepEqual(briefs.map((r) => r.status), [200, 200, 200, 200]); // the last one is already theirs, so it is free
    assert.equal((await s.post('/api/brief', { id: 'us-410-113' })).status, 429);
    const judge = await s.post('/api/practice', { precedent }); assert.equal(judge.status, 403); assert.equal(judge.upgrade, true); assert.equal((await s.post('/api/practice', { precedent, question: 'Why should your client win here?', answer: 'Because Tinker protects it.' })).status, 403);
  }));
  await step('everyone marks up an opinion and finds it again, with no courses on Free', () => each(async (s) => {
    const id = 'us-393-503', h = await s.page(`/cases/${id}`); assert.match(h, /Your highlights and comments/); assert.doesNotMatch(h, /Save to a course/); assert.doesNotMatch(await s.page('/cases'), /My Courses/); assert.match(await s.page('/cases/courses'), /My Courses is part of Pro/);
    const put = (b) => s.post('/api/marks', { case: id, id: null, style: 'yellow', quote: 'the student', start: 3, note: '', ...b });
    const one = await put({}), two = await put({ style: 'note', note: `Ask ${s.mark} about vests` }); assert.equal(one.status, 200, JSON.stringify(one)); assert.equal((await put({ id: one.id, style: 'pink' })).id, one.id);
    const other = await put({ case: 'us-410-113' }); assert.equal(other.status, 200, 'an opinion can be marked up without a brief'); await s.post('/api/marks', { remove: other.id }); assert.equal((await put({ case: 'us-0-0' })).status, 400); assert.equal((await put({ style: 'red' })).status, 400); assert.equal((await s.go('/api/marks', { method: 'POST', headers: { 'content-type': 'application/json', 'sec-fetch-site': 'cross-site' }, body: '{}' })).status, 403);
    const onBrief = await put({ brief: true, quote: 'armbands' }); assert.equal(onBrief.status, 200, 'a saved brief can be marked up too'); assert.equal((await put({ id: onBrief.id, style: 'blue', brief: true })).id, onBrief.id); await s.post('/api/marks', { remove: onBrief.id }); assert.equal((await put({ case: 'us-410-113', brief: true })).status, 409); assert.match(h, /View brief/);
    const mine0 = await s.page('/history'); assert(mine0.includes(`Ask ${s.mark} about vests`)); assert.match(mine0, /2 highlights and comments/); assert.doesNotMatch(mine0, /My Courses|Add to a course/); let mine;
    const found = await s.page('/history?q=vests'); assert.match(found, /In your highlights and comments/); assert.match(await s.page('/history?q=nosuchword'), /Nothing in your briefs/);
    assert.match(await s.page('/history?q=armband%20student'), /Search my cases/); await s.form('/history', 'Yes, clear it', {}); mine = await s.page('/history'); assert(mine.includes(`Ask ${s.mark} about vests`), 'clearing recent activity kept the marks');
    assert.equal((await s.post('/api/marks', { remove: one.id })).status, 200); assert.match(await s.page('/history'), /1 highlight or comment/); assert(two.id);
    if (s === shopper) { await s.form('/history', 'value="us-393-503"/><p>', {}); assert(!(await s.page('/history')).includes('about vests')); }
    assert.equal((await s.post('/api/history', { kind: 'practice', question: 'Can a school do this?', turns: [{ q: 'Why does Tinker help you here?', answer: `what ${s.mark} said`, feedback: { mark: 'close', good: 'ok', push: 'Say more about Tinker.', better: '' } }] })).status, 200);
  }));
  await step('nobody can see anyone else, even by asking the database directly', () => each(async (s) => {
    const h = `${await s.page('/history')}${await s.page('/cases/us-410-113')}${await s.page('/account')}`; assert(h.includes(`Private note ${s.mark}`)); assert(h.includes(`what ${s.mark} said`));
    for (const o of all) if (o !== s) assert(!h.includes(o.mark) && !h.includes(o.email), `${s.email} saw ${o.email}`);
    const raw = async (t) => (await fetch(`${DB}/rest/v1/${t}?select=*`, { headers: { authorization: `Bearer ${s.token()}`, apikey: 'test' } })).text();
    for (const t of ['history', 'notes', 'profiles', ...(s === shopper ? [] : ['marks'])]) { const x = await raw(t); assert(x.includes(s.mark), t); for (const o of all) if (o !== s) assert(!x.includes(o.mark), t); }
    for (const t of ['reports', 'subscriptions', 'ask_log']) assert.match(await raw(t), /permission denied/);
  }));
  await step('a code gives one student Pro for a while, and a later purchase takes over', async () => {
    await db.exec("insert into public.promo_codes (code, days, most) values ('testcode', 90, 5)"); const s = all[1], id = (await db.query('select id from public.profiles where email = $1', [s.email])).rows[0].id;
    assert.match(await (await s.form('/account', 'Use code', { code: 'wrong one' })).text(), /do not know that code/); assert.match(await s.page('/account'), /Your plan: Free/);
    assert.equal((await s.form('/account', 'Use code', { code: ' TESTCODE ' })).headers.get('location').replace(SITE, ''), '/account?code=1');
    const h = await s.page('/account?code=1'); assert.match(h, /Your code worked/); assert.match(h, /Your plan: Pro/); assert.match(h, /Given to you by the site until /); assert.doesNotMatch(h, /Use code/); assert.doesNotMatch(await s.page('/pricing'), /Use code/); assert.match(await s.page('/guidance'), /Say what is going on/);
    assert.match(await all[2].page('/account'), /Your plan: Free/); assert.match(await all[2].page('/pricing'), /Use code/);
    // Pro from a code can be given up. They are on Free at once, keep their work, get an email, and pay if they want it back.
    const leave = (origin = SITE) => s.go('/api/billing/cancel', { method: 'POST', body: new URLSearchParams(), headers: { origin } }), n = mail.length, row = () => db.query('select gift, status from public.subscriptions where user_id = $1', [id]).then((x) => x.rows[0]);
    assert.match(h, /Cancel Pro/); assert.match(await s.page('/pricing'), /Go back to Free/); assert.match(await s.page('/account/billing?cancel=1'), /Yes, cancel Pro/); assert.equal((await leave('https://evil.test')).status, 403); assert.equal((await row()).gift, true);
    assert.equal((await leave()).headers.get('location').replace(SITE, ''), '/account/billing?left=1'); const left = await s.page('/account/billing?left=1'); assert.match(left, /You are on Free now/); assert.match(left, /Get Pro again/); assert.match(await s.page('/account'), /Your plan: Free/); assert((await s.page('/history')).includes(`Private note ${s.mark}`)); assert.match(await s.page('/guidance'), /part of Pro/);
    for (let i = 0; i < 20 && mail.length === n; i++) await new Promise((ok) => setTimeout(ok, 100)); assert.equal(mail.length, n + 1); assert.equal(mail.at(-1).to[0], s.email); assert.equal(mail.at(-1).subject, 'You canceled Pro'); assert.match(mail.at(-1).text, /back on Free now[\s\S]*Get Pro again: /);
    assert.match((await leave()).headers.get('location'), /left=1$/); assert.equal(mail.length, n + 1, 'a second click sends nothing'); assert.match(await (await s.form('/account', 'Use code', { code: 'testcode' })).text(), /already used/i);
    await db.query("update public.subscriptions set gift = true, status = 'gift', until = now() + interval '90 days' where user_id = $1", [id]);
    const now = Math.floor(Date.now() / 1000), sub = { id: 'subc', object: 'subscription', status: 'canceled', customer: 'cus_c', cancel_at_period_end: false, cancel_at: null, metadata: { user_id: id }, items: { object: 'list', data: [{ current_period_start: now, current_period_end: now - 60 }] } }; subs.set('subc', sub);
    const link = `/account?pro=1&session=cs__${id.replaceAll('-', '_')}__subc`; assert.match(await s.page(link), /Your plan: Pro/); // an old plan ending does not cut the code short
    sub.status = 'active'; sub.items.data[0].current_period_end = now + 30 * 86_400; const paid = await s.page(link); assert.match(paid, /Your plan: Pro/); assert.doesNotMatch(paid, /Given to you/);
    await db.exec(`delete from public.subscriptions where user_id = '${id}'`); subs.delete('subc');
  });
  await step('one student buys Pro in test mode and only they get it', async () => {
    const id = (await db.query('select id from public.profiles where email = $1', [shopper.email])).rows[0].id, now = Math.floor(Date.now() / 1000);
    const sub = { id: 'sub1', object: 'subscription', status: 'active', customer: 'cus_1', cancel_at_period_end: false, cancel_at: null, metadata: { user_id: id }, items: { object: 'list', data: [{ current_period_start: now, current_period_end: now + 30 * 86_400 }] } }; subs.set('sub1', sub);
    const link = `/account?pro=1&session=cs__${id.replaceAll('-', '_')}__sub1`;
    assert.match(await all[0].page(link), /Your plan: Free/); assert.match(await shopper.page(link), /Your plan: Pro/);
    await each(async (s) => assert.match(await s.page('/account'), /Your plan: Free/), all.slice(0, 9));
    sub.cancel_at_period_end = true; assert.match(await shopper.page('/account?back=1'), /Ends(<!-- -->)? on/);
  });
  await step('the database itself keeps Legal Guidance and the judge to Pro', async () => {
    const story = 'I got a summons in Georgia from a debt collector over an old credit card.', free = all[0];
    assert.equal((await free.post('/api/guidance', { story, place: 'Georgia' })).status, 403);
    const id = async (s) => (await db.query('select id from public.profiles where email = $1', [s.email])).rows[0].id;
    for (const kind of ['guidance', 'sort', 'practice', 'feedback']) { const r = await (await fetch(`${DB}/rest/v1/rpc/start_use`, { method: 'POST', headers: { authorization: `Bearer ${free.token()}`, apikey: 'test', 'content-type': 'application/json' }, body: JSON.stringify({ p_kind: kind, p_new: true }) })).json(); assert.equal(r, 'mine', kind); }
    const s = await shopper.post('/api/guidance', { story, place: 'Georgia' }); assert.equal(s.status, 200, JSON.stringify(s)); const g = await shopper.post('/api/guidance', { topic: s.topic, place: 'Georgia', help: [] }); assert.equal(g.status, 200, JSON.stringify(g)); assert.equal(g.saved, true);
    assert.equal(await count("select count(*) n from public.ask_log where kind in ('guidance', 'sort')"), 2);
    const { precedent } = await shopper.post('/api/precedent', { text: essay, side: 'started', focus: '' }), judge = await shopper.post('/api/practice', { precedent, doc: essay }); assert.equal(judge.status, 200, JSON.stringify(judge)); const note = await shopper.post('/api/practice', { precedent, question: judge.questions[0].q, answer: 'Because Tinker protects what students say.' }); assert.equal(note.status, 200, JSON.stringify(note)); assert.equal(note.feedback.mark, 'close');
    assert.equal((await db.query("select user_id from public.history where kind = 'guidance'")).rows[0].user_id, await id(shopper));
  });
  await step('courses are Pro only, in the pages and in the database', async () => {
    const rpc = async (s, fn, body) => (await fetch(`${DB}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { authorization: `Bearer ${s.token()}`, apikey: 'test', 'content-type': 'application/json' }, body: JSON.stringify(body) }));
    const no = await rpc(all[0], 'save_course', { p_case: 'us-393-503', p_course: 'Sneaky' }); assert.equal(no.status, 400); assert.match(await no.text(), /part of Pro/); assert.equal(await count('select count(*) n from public.case_courses'), 0);
    const s = shopper, course = 'Con Law', at = `/cases/courses?name=${encodeURIComponent(course)}`, next = '/cases/us-410-113', id = (await db.query('select id from public.profiles where email = $1', [s.email])).rows[0].id;
    assert.match(await s.page('/cases'), /My Courses/); assert((await s.form('/cases/us-393-503', 'name="course"', { course })).status < 400); assert.match(await s.page(at), /Rename or remove this course/); assert((await s.page('/history')).includes(course));
    assert((await s.page(next)).includes(course), 'a saved course is offered on the next case'); assert((await s.form(next, 'name="into"', {})).status < 400); assert.match(await s.page('/cases/courses'), /2 cases/);
    assert((await s.form(at, 'value="us-410-113"/><input type="hidden" name="off"', {})).status < 400); assert.match(await s.page('/cases/courses'), /1 case</); assert.equal((await s.go('/courses')).headers.get('location').replace(SITE, ''), '/cases/courses');
    const made = await s.form('/cases/courses', 'name="new"', { new: '  Torts   One ' }); assert.equal(made.status, 303); const torts = '/cases/courses?name=Torts%20One'; assert.equal(made.headers.get('location').replace(SITE, ''), torts);
    assert.match(await s.page(torts), /No cases here yet/); assert.match(await s.page('/cases/courses'), /0 cases/); assert((await s.page(next)).includes('Torts One'), 'a course made on the tab is offered on a case'); assert.doesNotMatch(await s.page('/history'), /no longer in the library/); assert.doesNotMatch(await s.page('/cases/courses'), /no longer in the library/);
    assert((await s.form(`${torts}&q=Roe`, 'value="us-410-113"', {})).status < 400); assert.match(await s.page(torts), /Take out of this course/); assert.match(await s.page(`${torts}&q=zzqx`), /No case in our library matches/);
    assert((await s.form(torts, 'name="drop"', {})).status < 400); assert.doesNotMatch(await s.page('/cases/courses'), /Torts One/); assert.equal((await rpc(all[0], 'save_course', { p_case: '', p_course: 'Sneaky' })).status, 400);
    await db.query("update public.subscriptions set until = now() - interval '1 day' where user_id = $1", [id]); const over = await s.page('/cases/courses'); assert.match(over, /courses you already made are saved/); assert.doesNotMatch(await s.page('/cases/us-393-503'), /Save to a course|In Con Law/);
    await db.query("update public.subscriptions set until = now() + interval '30 days' where user_id = $1", [id]); assert.match(await s.page('/cases/courses'), /1 case</, 'courses come back with Pro');
  });
  await step('a Pro member who runs out can add one pack, and nobody else can', async () => {
    const id = (await db.query('select id from public.profiles where email = $1', [shopper.email])).rows[0].id, buy = (s, headers = {}) => s.go('/api/billing/pack', { method: 'POST', body: new URLSearchParams(), headers: { origin: SITE, ...headers } }), where = (r) => r.headers.get('location').replace(SITE, '');
    const link = (what) => `/account?pack=1&session=cs__${id.replaceAll('-', '_')}__${what}`, ask = () => shopper.post('/api/guidance', { topic: 'Being sued over an old credit card debt', place: 'Georgia', help: [] });
    assert.equal(where(await buy(shopper)), '/account', 'nothing has run out yet'); assert.doesNotMatch(await shopper.page('/account'), /Add a pack/); assert.equal(where(await buy(all[0])), '/account', 'free members');
    await db.query("insert into public.ask_log (kind, user_id, on_us) select 'guidance', $1, false from generate_series(1, 14)", [id]);
    const no = await ask(); assert.equal(no.status, 429); assert.equal(no.pack, true); assert.match(await shopper.page('/account'), /Add a pack for/);
    assert.equal((await buy(shopper, { origin: 'https://evil.test' })).status, 403); assert.equal(where(await buy(shopper)), 'https://checkout.stripe.test/pay');
    const b = stripeCalls.at(-1).body; assert.equal(b.mode, 'payment'); assert.equal(b['line_items[0][price_data][unit_amount]'], '800'); assert.equal(b['line_items[0][price_data][recurring][interval]'], undefined); assert.equal(b.client_reference_id, id); assert.match(b['custom_text[submit][message]'], /does not renew/);
    await shopper.page(link('packunpaid')); await all[0].page(link('pack1')); assert.equal(await count('select count(*) n from public.packs'), 0, 'unpaid, or someone else holding the link');
    await shopper.page(link('pack1')); const h = await shopper.page(link('pack1')); assert.equal(await count('select count(*) n from public.packs'), 1); assert.match(h, /plus (<!-- -->)?8(<!-- -->)? extra/); assert.doesNotMatch(h, /Add a pack/);
    assert.equal((await ask()).status, 200); assert.match(await shopper.page('/account'), /plus (<!-- -->)?7(<!-- -->)? extra/); assert.match(await shopper.page('/guidance'), /plus 7 extra/);
  });
  await step('a test purchase cannot push the site past its monthly budget', async () => {
    const before = await count("select count(*) n from public.ask_log where kind = 'ask'"); assert.equal(before, 72);
    const rs = []; for (let i = 0; i < 10; i++) rs.push(...await Promise.all(Array.from({ length: 10 }, (_, j) => shopper.post('/api/ask', { question: `How are jurors picked in place ${i} ${j}?` }))));
    assert.deepEqual(tally(rs), { 200: 88, 429: 12 }); assert.match(rs.at(-1).error, /The site has used up/); assert.equal(await count("select count(*) n from public.ask_log where kind = 'ask'"), 160);
  });
  await step('everyone logs out and back in, and their work is still there', () => each(async (s) => {
    await s.form('/account', 'Log out', {}); assert.equal((await s.go('/history')).headers.get('location').replace(SITE, ''), '/login?next=/history'); assert.equal((await s.post('/api/ask', { question: 'How are jurors paid?' })).status, 401);
    assert.equal(await s.google('/login?next=/history'), '/history'); assert((await s.page('/history')).includes(`Private note ${s.mark}`)); assert.equal((await s.post('/api/precedent', { text: essay, side: 'started', focus: '', ok: true })).status, s === shopper ? 200 : 429);
  }));
  await step('one student deletes their account and the other 9 keep everything', async () => {
    const gone = all[0]; assert.equal((await gone.form('/account', 'name="confirm"', { confirm: 'delete' })).status, 303);
    for (const t of ['profiles', 'notes', 'reports']) assert.equal(await count(`select count(*) n from public.${t}`), N - 1, t); assert.equal(await count(`select count(*) n from public.history where data::text like '%${gone.mark}%'`), 0);
    await each(async (s) => assert((await s.page('/history')).includes(`Private note ${s.mark}`)), all.slice(1));
  });
  assert.doesNotMatch(JSON.stringify(calls), /school\.test/, 'an email went to the AI'); assert.equal(server.errors.trim(), '', 'the server printed errors');
  times.sort((a, b) => a - b); console.log(`${times.length} requests. Half finished within ${Math.round(times[times.length >> 1])} ms, 95 in 100 within ${Math.round(times[Math.floor(times.length * 0.95)])} ms, slowest ${Math.round(times.at(-1))} ms. ${calls.length} calls to the stand-in AI.`);
} catch (e) { failed = true; console.error('FAILED', String(e.stack).slice(0, 1500), '\nserver:', server.errors.slice(0, 1500)); }
stop(failed);
