// One hundred pretend students, 50 free and 50 Pro, all at the same moment on the finished site. Nothing reaches the internet. See npm run test:sign-in.
//   class   a whole class arrives at once from one campus address, under the real speed limits
//   attack  everyone tries to break it, and then the AI, the payments and the database go down
const MODE = process.argv[2] ?? 'attack', N = Number(process.argv[3]) || 100, HALF = N / 2;
if (MODE === 'class') process.env.RATE = '0'; // 0 keeps the site's own limits
import Stripe from 'stripe';
import { execFileSync } from 'node:child_process';
const { calls, pace } = await import('./fake-claude.mjs');
const { subs } = await import('./fake-stripe.mjs');
const { DB, SITE, Student, buyPro, db, idOf, next, server, state, stop, times, up } = await import('./students.mjs');
const all = Array.from({ length: N }, (_, i) => new Student(i)), free = all.slice(0, HALF), pro = all.slice(HALF);
const each = (fn, who = all) => Promise.all(who.map(fn)), many = (n, fn) => Promise.all(Array.from({ length: n }, (_, i) => fn(i)));
const tally = (rs) => JSON.stringify(rs.reduce((o, r) => ({ ...o, [r.status]: (o[r.status] ?? 0) + 1 }), {}));
const count = async (sql, args) => Number((await db.query(sql, args)).rows[0].n);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let broke = 0, tried = 0;
const ok = (good, what) => { tried++; if (!good) { broke++; console.log(`BROKE  ${what}`); } };
const step = async (name, fn) => { const t = performance.now(); try { await fn(); } catch (e) { ok(false, `${name}: ${String(e.stack).slice(0, 500)}`); } console.log(`ok  ${name} (${Math.round(performance.now() - t)} ms)`); };
// This computer refuses connections once 128 are waiting at the door, before the site ever sees them. Hosted, that is the host's job, so at most 100 are open here.
let open = 0; const line = [];
const raw = async (s, path, init = {}) => { if (open >= 100) await new Promise((r) => line.push(r)); open++; try { return await one(s, path, init); } finally { open--; line.shift()?.(); } };
const one = async (s, path, init) => { const t = performance.now(); try { const r = await fetch(new URL(path, SITE), { redirect: 'manual', signal: AbortSignal.timeout(20_000), ...init, headers: { cookie: s ? [...s.jar].map(([k, v]) => `${k}=${v}`).join('; ') : '', ...init.headers } }); return { status: r.status, text: await r.text(), to: r.headers.get('location'), ms: performance.now() - t }; } catch (e) { return { status: 0, text: `${e} ${e.cause?.code ?? ''}`, ms: performance.now() - t }; } };
const J = { 'content-type': 'application/json' }, send = (s, path, body) => raw(s, path, { method: 'POST', headers: J, body: typeof body === 'string' ? body : JSON.stringify(body) });
const mb = () => { const kids = execFileSync('ps', ['-axo', 'pid=,ppid=,rss=']).toString().trim().split('\n').map((l) => l.trim().split(/\s+/).map(Number)); let t = 0; const add = (p) => { for (const [pid, pp, rss] of kids) { if (pid === p) t += rss; if (pp === p) add(pid); } }; add(next.pid); return Math.round(t / 1024); };
const speed = (ms) => { const t = [...ms].sort((a, b) => a - b); return `half within ${Math.round(t[t.length >> 1])} ms, 95 in 100 within ${Math.round(t[Math.floor(t.length * 0.95)])} ms, slowest ${Math.round(t.at(-1))} ms`; };
const essay = 'A public school suspended a student for a post made at home on a Saturday. The student sued and cites Tinker, 393 U.S. 503 (1969). '.repeat(3);
const story = 'I got a summons in Georgia from a debt collector over an old credit card.';
let seed = 7; const dice = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; }, pick = (a) => a[dice(a.length)];
const PAGES = ['/', '/precedent', '/cases', '/cases?q=speech', '/cases/us-393-503', '/cases/us-410-113', '/check', '/ask', '/guidance', '/pricing', '/history', '/cases/courses', '/account', '/about', '/terms'];

const join = async () => {
  const came = await each(async (s) => { try { await s.form(await s.google('/signup'), 'wants_email', { role: s.role, name: s.mark, school: 'Test College' }); return true; } catch (e) { return String(e.message).slice(0, 120); } });
  const lost = came.filter((x) => x !== true); ok(!lost.length, `${lost.length} of ${N} could not sign up at once. First reason: ${lost[0]}`);
  ok(await count('select count(*) n from public.profiles where name is not null') === N, 'not everyone has a finished profile');
  const got = await each((s) => buyPro(s), pro); ok(got.every((g) => /Your plan: Pro/.test(g.html)), 'someone paid and did not get Pro'); ok(await count('select count(*) n from public.subscriptions') === HALF, 'wrong number of Pro plans');
};
try {
  await up(); console.log(`    memory at the start: ${mb()} MB`);
  if (MODE === 'class') {
    await step(`${N} students on one campus network sign up at the same moment, then ${HALF} buy Pro at the same moment`, join);
    await step('the whole class opens every page at once', async () => { const rs = (await each((s) => Promise.all(PAGES.map((p) => raw(s, p))))).flat(); ok(rs.every((r) => r.status === 200), `pages: ${tally(rs)} ${rs.find((r) => !r.status)?.text ?? ''}`); console.log(`    ${rs.length} pages: ${speed(rs.map((r) => r.ms))}`); });
    await step('a class period in fast forward: everyone works at their own pace', async () => {
      const rs = [], keep = (r, what) => { rs.push(r); ok(r.status < 500 && r.status > 0, `${what} gave ${r.status}`); ok(!(r.status === 429 && /one minute|requests/.test(r.text)), `an ordinary student was told to slow down on ${what}`); };
      await each(async (s, i) => {
        await wait(i * 40);
        for (const [p, b] of [['/cases/us-393-503'], ['/api/history', { kind: 'case', id: 'us-393-503' }], ['/api/brief', { id: 'us-393-503' }], ['/api/marks', { case: 'us-393-503', id: null, style: 'yellow', quote: 'the student', start: 3, note: '' }], ['/cases?q=due+process'], ['/api/check', { cites: [{ vol: 393, page: 503, reporter: 'U.S.', name: 'Tinker', year: 1969 }] }], ['/api/precedent', { text: essay, side: 'started', focus: '' }], ['/api/ask', { question: `How are jurors paid in ${s.mark} county?` }], ['/history'], ['/account'], ...(i >= HALF ? [['/api/guidance', { story, place: 'Georgia' }]] : [])]) { keep(b ? await send(s, p, b) : await raw(s, p), p); await wait(150 + dice(250)); }
        // Marking up a case: every color, an underline, a comment, a new color on old words, and taking one off.
        const ids = []; for (const [k, style] of ['yellow', 'green', 'blue', 'pink', 'underline', 'note'].entries()) { const r = await send(s, '/api/marks', { case: 'us-347-483', id: null, style, quote: `${s.mark} ${k}`, start: k * 20, note: style === 'note' ? `Private to ${s.mark}` : '' }); keep(r, 'a new highlight'); ids.push(JSON.parse(r.text).id); }
        keep(await send(s, '/api/marks', { case: 'us-347-483', id: ids[0], style: 'pink', quote: `${s.mark} 0`, start: 0, note: '' }), 'a new color'); keep(await send(s, '/api/marks', { remove: ids[1] }), 'taking a highlight off');
        const spy = await send(s, '/api/marks', { remove: Number(ids[2]) + 1000 }), page = (await raw(s, '/cases/us-347-483')).text; ok(spy.status < 500, `a made-up highlight number gave ${spy.status}`);
        ok(page.includes(`Private to ${s.mark}`) && !all.some((o) => o !== s && page.includes(`Private to ${o.mark}`)), `${s.email} is missing their comment or can see someone else's`);
        if (i < HALF) return;
        // A mock trial, on their own search.
        const found = await send(s, '/api/precedent', { text: essay, side: 'defends', focus: '' }), { precedent } = JSON.parse(found.text); if (!precedent) return ok(false, `no result to take to the judge: ${found.status} ${found.text.slice(0, 80)}`);
        const round = await send(s, '/api/practice', { precedent, doc: essay }); keep(round, 'the judge'); const qs = JSON.parse(round.text).questions; if (!qs) return ok(false, `the judge asked nothing: ${round.text.slice(0, 80)}`);
        for (const { q } of qs) { const a = await send(s, '/api/practice', { precedent, question: q, answer: `Because Tinker protects what students say, and ${s.mark} was at home.` }); keep(a, 'an answer to the judge'); ok(/feedback/.test(a.text), `no notes from the judge: ${a.text.slice(0, 80)}`); await wait(200); }
      });
      ok(await count('select count(*) n from public.marks') === N * 6, 'some highlights went missing or were saved twice');
      console.log(`    ${rs.length} actions: ${tally(rs)}. ${speed(rs.map((r) => r.ms))}`);
    });
    await step('someone on the campus network floods the site, and the class can still work', async () => {
      const flood = await many(400, () => send(null, '/api/ask', '{}')); ok(flood.some((r) => r.status === 429), `a flood was never slowed: ${tally(flood)}`);
      const rs = await each((s) => raw(s, '/history')); ok(rs.every((r) => r.status === 200), `students after the flood: ${tally(rs)}`);
      const late = new Student(N + 10), r = await late.google('/login?next=/cases').then((to) => ({ to }), (e) => ({ e: String(e.message).slice(0, 100) })); console.log(`    a new student signing in from the same network during the flood: ${r.to ? 'got in' : `had to wait (${r.e})`}`);
    });
  } else {
    await step(`${N} students sign up at once and ${HALF} buy Pro`, async () => { await join(); await db.query('update public.subscriptions set test = false'); }); // as if they had really paid
    await step(`every limit holds with ${N} people clicking together`, async () => {
      const f = (await each((s) => many(12, (i) => send(s, '/api/ask', { question: `How are jurors paid in ${s.mark} county ${i}?` })), free)).flat();
      ok(f.filter((r) => r.status === 200).length === 160 && f.every((r) => [200, 429].includes(r.status)), `free questions, 160 allowed for the whole site: ${tally(f)}`);
      const p = (await each((s) => many(6, (i) => send(s, '/api/ask', { question: `How are judges picked in ${s.mark} county ${i}?` })), pro)).flat(); ok(p.every((r) => r.status === 200), `paying members were stopped when the free budget ran out: ${tally(p)}`);
      const g = (await each((s) => many(17, () => send(s, '/api/guidance', { topic: 'Being sued by a debt collector in a county court', place: 'Georgia', help: [] })), pro)).flat(); ok(g.filter((r) => r.status === 200).length === HALF * 15 && g.every((r) => [200, 429].includes(r.status)), `guidance, 15 each for ${HALF} members: ${tally(g)}`);
      const n = (await each((s) => many(3, () => send(s, '/api/guidance', { story, place: 'Georgia' })), free)).flat(); ok(n.every((r) => r.status === 403), `free students asking for guidance: ${tally(n)}`);
    });
    await step(`${N * 50} random clicks from ${N} students at once`, async () => {
      const words = ['speech', 'due process', '"; drop table cases; --', '😀', 'a'.repeat(500), '%', 'NEAR(', '-', '393 U.S. 503', 'null', '<b>'], ids = ['us-393-503', 'us-410-113', 'nh-84-114', 'us-1-1', '__proto__', '../..'], rs = [];
      const acts = [(s) => raw(s, pick(PAGES)), (s) => raw(s, `/cases?q=${encodeURIComponent(pick(words))}&from=${pick(['us', 'fed', 'x', ''])}`), (s) => raw(s, `/cases/${pick(ids)}`), (s) => raw(s, `/history?q=${encodeURIComponent(pick(words))}`), (s) => send(s, '/api/history', { kind: pick(['case', 'check', 'x']), id: pick(ids), cites: [{ cite: pick(words), status: 'found' }] }), (s) => send(s, '/api/marks', { case: pick(ids), id: null, style: pick(['yellow', 'note', 'x']), quote: pick(words), start: dice(99), note: pick(words) }), (s) => send(s, '/api/check', { cites: [{ vol: dice(700), page: dice(2000), reporter: pick(['U.S.', 'F.3d', 'X']), name: pick(words), year: 1900 + dice(200) }] }), (s) => send(s, '/api/brief', { id: pick(ids) }), (s) => raw(s, `/account/billing?x=${dice(9)}`)];
      await each(async (s) => { for (let i = 0; i < 50; i++) { const r = await pick(acts)(s); rs.push(r); if ((r.status >= 500 && !/a brief we trust/.test(r.text)) || !r.status) ok(false, `a random click gave ${r.status}: ${r.text.slice(0, 120)}`); } });
      ok(rs.length === N * 50, 'some clicks never finished'); console.log(`    ${tally(rs)}. ${speed(rs.map((r) => r.ms))}. Memory: ${mb()} MB`);
    });
    await step('300 heavy searches at once, while someone tries to open a plain page', async () => {
      const t = performance.now(), load = many(300, (i) => raw(all[i % N], `/cases?q=${encodeURIComponent(`constitution government right state federal court act congress power ${i}`)}`)); await wait(50);
      const pings = []; for (let i = 0; i < 5; i++) { pings.push(await raw(null, '/about')); await wait(50); }
      const rs = await load; ok(rs.every((r) => r.status === 200), `searches: ${tally(rs)}`); console.log(`    all done in ${Math.round(performance.now() - t)} ms. A plain page took ${pings.map((p) => Math.round(p.ms)).join(', ')} ms meanwhile`); ok(Math.max(...pings.map((p) => p.ms)) < 4000, 'a plain page waited more than 4 seconds behind searches');
    });
    await step('text built to freeze the server', async () => {
      const N = 230_000, fill = (x) => x.repeat(Math.ceil(N / x.length)).slice(0, N), nasty = { spaces: fill(' '), digits: fill('1'), 'digits and spaces': fill('1 '), 'U.S.': fill('U.S. '), 'half citations': fill('393 U.S. '), 'v.': fill('A v. '), 'capital words': fill('Aa '), 'open brackets': fill('('), quotes: fill('"'), 'new lines': fill('\n'), dots: fill('.'), 'at signs': fill('a@'), dashes: fill('1-'), 'one long word': fill('a'), tags: fill('</document><document>'), 'section signs': fill('§ ') };
      for (const [name, t] of Object.entries(nasty)) { const r = await send(pro[dice(3)], '/api/precedent', { text: `${essay}${t}`, side: 'started', focus: t.slice(0, 300) }); ok(r.status > 0 && r.status < 500, `${name} gave ${r.status} from Find Precedent`); ok(r.ms < 3000, `${name} held Find Precedent for ${Math.round(r.ms)} ms`); }
      for (const [name, t] of Object.entries(nasty)) { const r = await send(pro[5 + dice(3)], '/api/guidance', { story: `${story} ${t.slice(0, 20_000)}`, place: 'Georgia', answers: t.slice(0, 5000) }); ok(r.status > 0 && r.status < 500, `${name} gave ${r.status} from Legal Guidance`); ok(r.ms < 3000, `${name} held Legal Guidance for ${Math.round(r.ms)} ms`); const x = await send(pro[8], '/api/guidance', { topic: t.slice(0, 20_000), place: 'Georgia' }); ok(x.status < 500 && x.ms < 3000, `${name} as a topic gave ${x.status} in ${Math.round(x.ms)} ms`); const c = await raw(pro[8], `/cases?q=${encodeURIComponent(t.slice(0, 2500))}`); ok(c.status > 0 && c.status < 500 && c.ms < 2000, `${name} as a search gave ${c.status} in ${Math.round(c.ms)} ms`); }
    });
    await step('stolen, changed and broken sign-in cookies', async () => {
      const [a, b] = pro, jar = (s) => { const x = new Student(0); x.jar = new Map(s.jar); return x; }, key = [...a.jar.keys()].filter((k) => /auth-token(\.\d+)?$/.test(k));
      const open = (v) => JSON.parse(Buffer.from(v.replace('base64-', ''), 'base64url')), shut = (o) => `base64-${Buffer.from(JSON.stringify(o)).toString('base64url')}`, whole = key.sort().map((k) => a.jar.get(k)).join(''), bid = await idOf(b), aid = await idOf(a);
      const with_ = (change) => { const x = jar(a), o = open(whole); change(o); for (const k of key) x.jar.delete(k); x.jar.set(key[0].replace(/\.\d+$/, ''), shut(o)); return x; };
      const swap = (t, f) => { const [h, p, s] = t.split('.'), o = JSON.parse(Buffer.from(p, 'base64url')); f(o); return [h, Buffer.from(JSON.stringify(o)).toString('base64url'), s].join('.'); };
      const tricks = { 'another person’s number in the pass': with_((o) => { o.access_token = swap(o.access_token, (p) => { p.sub = bid; }); }), 'no signature': with_((o) => { const [, p] = o.access_token.split('.'); o.access_token = `${Buffer.from('{"alg":"none"}').toString('base64url')}.${p}.`; }), 'a longer life': with_((o) => { o.access_token = swap(o.access_token, (p) => { p.exp += 1e6; }); }), rubbish: with_((o) => { o.access_token = 'x'; o.refresh_token = 'x'; }) };
      for (const [name, s] of Object.entries(tricks)) { const r = await raw(s, '/account'); ok(r.status < 500 && r.status > 0, `${name} gave ${r.status}`); ok(!r.text.includes(b.email), `${name} opened another account`); if (name !== 'rubbish') ok(!r.text.includes(a.mark) || name === 'a longer life' === false, `${name} still opened the account`); }
      for (const v of ['', 'base64-', 'base64-!!!', '{', 'x'.repeat(3000)]) { const x = jar(a); for (const k of key) x.jar.set(k, v); const r = await raw(x, '/history'); ok(r.status < 500 && r.status > 0, `a cookie of ${JSON.stringify(v.slice(0, 12))} gave ${r.status}`); }
      ok(aid !== bid, 'two students share a number');
    });
    await step('Stripe sends the same news 40 times at once', async () => {
      const s = pro[4], now = Math.floor(Date.now() / 1000), payload = JSON.stringify({ id: 'evt_storm', object: 'event', type: 'customer.subscription.updated', created: now, data: { object: subs.get(`sub_${s.i}`) } });
      const rs = await many(40, () => raw(null, '/api/billing/webhook', { method: 'POST', body: payload, headers: { 'stripe-signature': Stripe.webhooks.generateTestHeaderString({ payload, secret: 'whsec_test' }) } })); ok(rs.every((r) => r.status === 200), `repeated payment news: ${tally(rs)}`); ok(/Your plan: Pro/.test((await raw(s, '/account')).text), 'Pro was lost in the storm'); await db.query('update public.subscriptions set test = false'); // the news marks it as practice again
    });
    await step('the AI sends back something hostile', async () => {
      pace.evil = true; const s = pro[20], a = await send(s, '/api/ask', { question: 'How are grand juries picked in Utah?' }), g = await send(s, '/api/guidance', { story, place: 'Georgia' }); pace.evil = false;
      ok([200, 422, 502].includes(a.status), `a hostile answer gave ${a.status}`); ok(!/javascript:|evil\.test|169\.254/.test(a.text), 'a bad link got through in an answer'); ok(a.text.length < 60_000, `an answer of ${Math.round(a.text.length / 1000)} KB got through`); ok([200, 422, 429, 502].includes(g.status), `guidance sorting gave ${g.status}`);
      pace.evil = true; const h = await send(pro[24], '/api/guidance', { topic: 'Being sued by a debt collector in a county court', place: 'Georgia', help: [] }); pace.evil = false; ok([200, 422, 429, 502].includes(h.status) && !/javascript:|evil\.test|169\.254|EVILLINK/.test(h.text), `a bad link got through in guidance (${h.status})`);
      const page = (await raw(s, '/history')).text; ok(!page.includes('<img src=x onerror') && !page.includes('<script>alert(1)'), 'code from the AI came alive in My History');
    });
    await step('the AI is overloaded, then slow, while people keep reading', async () => {
      for (const code of [429, 529, 401]) { pace.fail = code; const rs = await each((s) => send(s, '/api/ask', { question: `How are jurors paid in the year ${code}?` }), pro.slice(8, 16)); pace.fail = 0; ok(rs.every((r) => r.status === 502 && /Wait a moment/.test(r.text)), `AI error ${code}: ${tally(rs)}`); }
      pace.ms = 4000; const slow = each((s) => send(s, '/api/ask', { question: `How long do trials last in ${s.mark}?` }), pro); await wait(300); const rs = (await each((s) => Promise.all([raw(s, '/cases/us-393-503'), raw(s, '/history')]))).flat(); ok(rs.every((r) => r.status === 200), `pages while the AI is slow: ${tally(rs)}`); console.log(`    pages while ${HALF} slow answers were running: ${speed(rs.map((r) => r.ms))}`); const kept = await slow; ok(kept.every((r) => r.status === 200), `slow answers were lost: ${tally(kept)} ${kept.find((r) => r.status !== 200)?.text}`); pace.ms = 150;
    });
    for (const [down, what] of [['error', 'answers with errors'], ['cut', 'drops every connection'], ['hang', 'never answers']]) await step(`the database ${what}`, async () => {
      state.down = down; const visitor = await Promise.all(PAGES.map((p) => raw(null, p))), member = await Promise.all(PAGES.map((p) => raw(pro[9], p))), act = await Promise.all([['/api/ask', { question: 'How are jurors paid here?' }], ['/api/brief', { id: 'us-393-503' }], ['/api/precedent', { text: essay, side: 'started', focus: '' }], ['/api/guidance', { story, place: 'Georgia' }], ['/api/marks', { case: 'us-393-503', id: null, style: 'yellow', quote: 'x', start: 1, note: '' }], ['/api/history', { kind: 'case', id: 'us-393-503' }], ['/api/check', { cites: [{ vol: 393, page: 503, reporter: 'U.S.', name: null, year: null }] }]].map(([p, b]) => send(pro[9], p, b).then((r) => ({ ...r, p })))); state.down = '';
      PAGES.forEach((p, i) => { for (const [who, r] of [['a visitor', visitor[i]], ['a member', member[i]]]) { ok(r.status > 0 && r.status < 500, `${p} gave ${r.status || 'nothing for 20 seconds'} to ${who}`); ok(r.ms < 12_000, `${p} kept ${who} waiting ${Math.round(r.ms / 1000)} seconds`); } });
      for (const r of act) { ok(r.status > 0 && (r.status < 500 || (r.status !== 500 && r.text.startsWith('{'))), `${r.p} gave ${r.status || 'nothing for 20 seconds'}: ${r.text.slice(0, 80)}`); ok(r.ms < 15_000, `${r.p} hung for ${Math.round(r.ms / 1000)} seconds`); }
      const back = await raw(pro[9], '/history'); ok(back.status === 200 && back.text.includes('My History'), `the site did not recover (${back.status})`);
    });
    await step('nobody saw anyone else, and everything still works', async () => {
      const rs = await each((s) => raw(s, '/account')); rs.forEach((r, i) => { ok(r.status === 200 && r.text.includes(all[i].email), `${all[i].email} could not open their account`); for (const o of all) if (o !== all[i] && r.text.includes(o.email)) ok(false, `${all[i].email} saw ${o.email}`); });
      ok(!/school\.test/.test(JSON.stringify(calls)), 'an email went to the AI');
    });
  }
  console.log(`    memory at the end: ${mb()} MB`); await wait(500);
  const noise = server.errors.split('\n').filter((l) => l.trim() && !/^ai stopped early|^ai reply/.test(l) && !/^(ask|brief|precedent|guidance|practice|billing).{0,60}failed/.test(l)); if (noise.length) console.log(`    the server wrote ${noise.length} lines of errors, such as: ${[...new Set(noise)].slice(0, 6).join(' | ').slice(0, 900)}`);
  ok(next.exitCode === null, 'the site crashed');
} catch (e) { ok(false, String(e.stack).slice(0, 1200)); }
console.log(`${times.length + tried} requests and checks, ${broke} broke something`);
stop(broke > 0);
