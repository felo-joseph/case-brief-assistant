// One hundred pretend students, 50 free and 50 Pro, each in their own real Chrome window, use every part of the finished site and
// then click around at random. Nothing reaches the internet. Build first, as npm run test:sign-in does.
//   node tests/e2e/hundred.mjs [how many] [how many at once] [only these parts, with commas]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.RATE = '0'; // the site's own speed limits
const N = Number(process.argv[2]) || 100, AT_ONCE = Number(process.argv[3]) || 8, ONLY = process.argv[4]?.split(',');
const { calls } = await import('./fake-claude.mjs');
const { subs } = await import('./fake-stripe.mjs');
const { db, next, server, stop, up } = await import('./students.mjs');
const { SIZES, makePdf, openChrome, person, wait } = await import('./browser.mjs');
const one = async (sql, args) => Object.values((await db.query(sql, args)).rows[0] ?? {})[0];
const files = fs.mkdtempSync(path.join(os.tmpdir(), 'fj-files-')), shots = path.join(os.tmpdir(), 'fj-shots'); fs.rmSync(shots, { recursive: true, force: true }); fs.mkdirSync(shots);
const put = (name, body) => { const f = path.join(files, name); fs.writeFileSync(f, body, 'latin1'); return f; };
const STORY = 'A public school suspended a student for a post made at home on a Saturday night. The post called a teacher unfair. Two teachers said classes went on as usual. The student sued the school and says the suspension broke her free speech rights.';
const essay = ['Schools may not silence students for no reason.', 'Tinker v. Des Moines Independent Community School District, 393 U.S. 503 (1969).', 'Varghese v. China Southern Airlines Co., 925 F.3d 1339 (11th Cir. 2019).', 'Roe v. Wade, 410 U.S. 113 (1973).'];
const PDF = { essay: put('essay.pdf', makePdf([essay, ['Page two. Smith v. Jones, 347 U.S. 483 (1954).']])), two: put('second (1).pdf', makePdf([essay])), case: put('moot court.pdf', makePdf([STORY.match(/.{1,80}(\s|$)/g)])), blank: put('scan.pdf', makePdf([['']])), fake: put('not really.pdf', 'hello, I am a text file'), none: put('no cases.pdf', makePdf([['Nothing is cited here at all, only a few plain words about lunch.']])) };
const ODD = ['😀 emoji & "quotes"', "O'Brien <b>bold</b>", '100% / slash ? # &', 'Ünïcödé 法律', '   spaces   ', '"; drop table marks; --', '-1', 'null'];
const found = new Map(), ran = {}, took = [];
const broke = (s, part, why) => { const k = `${part}: ${why.split(' (last')[0].replace(/\d{2,}/g, '#').slice(0, 170)}`, f = found.get(k) ?? { n: 0, who: s.label, why }; f.n++; found.set(k, f); };
const must = (good, why) => { if (!good) throw new Error(why); };
const same = (got, want, what) => must(got === want, `${what}: expected ${want}, got ${got}`);

class Someone {
  constructor(i) { this.i = i; this.pro = i % 2 === 1; this.size = SIZES[(i >> 1) % SIZES.length]; this.email = `student${i}@school.test`; this.odd = ODD[i % ODD.length]; this.label = `student ${i} (${this.pro ? 'Pro' : 'Free'}, ${this.size.name})`; this.seed = i * 7919 + 13; }
  dice(n) { this.seed = (this.seed * 1103515245 + 12345) % 2147483648; return Math.floor((this.seed / 2147483648) * n); }
  pick(a) { return a[this.dice(a.length)]; }
  id() { return one('select id from public.profiles where email = $1', [this.email]); }
}
// Selects words in one paragraph the way a drag does. `n` is which long run of text, so each call can use a new place.
const SELECT = (area, n, from, len) => `const a = document.querySelector('[data-area=${area}]'); const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT, (x) => x.parentElement.closest('[data-nomark], details:not([open])') || x.data.length < 60 ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT); let i = 0, x; while ((x = w.nextNode()) && i < ${n}) i++; if (!x) return null; x.parentElement.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = document.createRange(); r.setStart(x, ${from}); r.setEnd(x, Math.min(x.length, ${from + len})); const s = getSelection(); s.removeAllRanges(); s.addRange(r); return s.toString();`;
const choose = async (t, area, n, from = 5, len = 30) => { must(await t.until(SELECT(area, n, from, len), `words to select in the ${area}`), 'nothing selected'); await t.see('Now pick a color'); };
const marks = (t) => t.count('#my-marks li[data-mark]');
const marked = (t, n, what) => t.until(`return document.querySelectorAll('#my-marks li[data-mark]').length === ${n}`, `${n} saved highlights (${what})`, 8000);
const panel = async (t) => { if (await t.js(`const b = document.querySelector('[aria-controls=my-marks]'); return Boolean(b && b.getClientRects().length && b.getAttribute('aria-expanded') === 'false')`)) await t.click('css=[aria-controls=my-marks]'); };
const shut = async (t) => { if (await t.js(`const b = document.querySelector('[aria-controls=my-marks]'); return Boolean(b && b.getClientRects().length && b.getAttribute('aria-expanded') === 'true')`)) await t.click('css=[aria-controls=my-marks]'); };
const CASES = ['us-393-503', 'us-410-113', 'us-347-483', 'us-384-436', 'us-419-565', 'us-376-254'];

const PARTS = {
  async landing(s, t) {
    await t.go('/'); await t.see('You be the judge');
    await t.click('css=#try .grid button'); await t.click('See the other side'); await t.see('The dissent said'); await t.click('Next case'); await t.see('You be the judge');
    const tabs = await t.count('[role=tab]'); for (let i = 0; i < tabs; i++) { await t.click(`css=#${await t.js(`return document.querySelectorAll('[role=tab]')[${i}].id`)}`); same(await t.js(`return [...document.querySelectorAll('[role=tabpanel]')].filter((p) => !p.hidden).length`), 1, 'panels open at once'); }
    await t.click('This one is fake'); await t.until(`return document.querySelectorAll('.stamp').length >= 3`, 'the fake case answer');
    await t.click('Yearly'); await t.see('a year, so you save'); await t.click('Monthly'); await t.see('a month');
    await t.files('#home-paper', [PDF.essay]); await t.see('We found 4 case citations'); await t.click('Check all 4 free'); await t.see('essay.pdf'); await t.click('Check these cases'); await t.see('Saved to your history');
  },
  async menu(s, t) {
    for (const p of ['/', '/precedent', '/precedent/judge', '/cases', '/cases/us-393-503', '/cases/courses', '/check', '/ask', '/guidance', '/pricing', '/history', '/account', '/account/billing', '/account/password', '/about', '/privacy', '/terms', '/nothing-here']) {
      await t.go(p); const w = await t.wide(); must(!w, `${p} is ${w}px too wide on a ${s.size.name}`);
      must(!(await t.has('Something went wrong on this page')), `${p} shows the broken page`);
    }
    if (s.size.width < 1024) { await t.go('/about'); await t.click('Study tools'); await t.click('css=#tools-menu a[href="/check"]'); await t.until(`return location.pathname === '/check'`, 'the menu link to open'); same(await t.count('#tools-menu'), 0, 'menus left open'); }
  },
  async highlight(s, t) {
    const id = CASES[s.i % CASES.length]; await t.go(`/cases/${id}`); await t.see('Select any words'); let n = await marks(t);
    for (const [k, b] of ['Yellow highlight', 'Green highlight', 'Blue highlight', 'Pink highlight', 'Underline'].entries()) { await choose(t, 'opinion', 3 + k * 2); await t.click(b); await marked(t, ++n, b); }
    await choose(t, 'opinion', 3); await t.click('Blue highlight'); await wait(400); await marked(t, n, 'a new color on the same words');
    await choose(t, 'opinion', 3); await t.click('Blue highlight'); await marked(t, --n, 'the same color again takes it off');
    await t.click('Undo'); await marked(t, ++n, 'Undo brings it back');
    await choose(t, 'opinion', 14); await t.click('Add a comment'); await t.type('#my-marks textarea[placeholder^="What do you"]', `Comment ${s.odd}`); await t.click('Save', { near: '#my-marks form:has(textarea[placeholder^="What do you"])' }); await marked(t, ++n, 'a comment'); must(await t.has(s.odd.trim()), 'the comment does not show what was typed');
    await panel(t); await t.click('Edit comment', { near: '#my-marks' }); await t.type('#my-marks textarea[placeholder^="What do you"]', 'Changed my mind'); await t.click('Save', { near: '#my-marks form:has(textarea[placeholder^="What do you"])' }); await t.see('Changed my mind');
    await t.click('Remove', { near: '#my-marks li[data-mark]' }); await marked(t, --n, 'Remove'); await shut(t);
    await t.reload(); await marked(t, n, 'after a reload'); must((await t.js(`return [...CSS.highlights].filter(([k]) => k.startsWith('fj-')).reduce((a, [, h]) => a + h.size, 0)`)) >= n, 'saved highlights are not colored in after a reload');
    same(await one('select count(*)::int from public.marks where user_id = $1 and case_id = $2', [await s.id(), id]), n, 'highlights in the database');
  },
  async fastHighlight(s, t) {
    const id = CASES[(s.i + 1) % CASES.length]; await t.go(`/cases/${id}`); await t.see('Select any words'); const n = await marks(t);
    // Someone going quickly picks the next words before the last ones have saved.
    for (const [k, b] of ['Yellow highlight', 'Green highlight', 'Pink highlight', 'Underline'].entries()) { await t.js(SELECT('opinion', 20 + k * 2, 5, 30)); await t.click(b); }
    await marked(t, n + 4, 'four quick highlights, none lost');
  },
  async oddSelections(s, t) {
    await t.go('/cases/us-393-503'); await t.see('Select any words'); let n = await marks(t);
    await t.js(`const p = document.querySelectorAll('[data-area=opinion] .reading > p'); const r = document.createRange(); r.setStart(p[2], 0); r.setEnd(p[4], p[4].childNodes.length); getSelection().removeAllRanges(); getSelection().addRange(r); p[3].scrollIntoView({ block: 'center' });`); await t.see('Now pick a color'); await t.click('Green highlight');
    await t.until(`return document.querySelectorAll('#my-marks li[data-mark]').length === ${n + 1} || document.body.innerText.includes('Select a shorter part')`, 'three paragraphs at once'); n = await marks(t);
    await t.js(`const a = document.querySelector('[data-area=opinion]'); const r = document.createRange(); r.selectNodeContents(a); getSelection().removeAllRanges(); getSelection().addRange(r)`); await t.click('Yellow highlight'); await t.see('Select a shorter part'); same(await marks(t), n, 'highlights after picking the whole case');
    await t.js('getSelection().removeAllRanges()'); await wait(400); await t.click('Yellow highlight'); await t.see('Select some words');
    if (await t.count('[data-area=opinion] details')) { await t.js(`document.querySelectorAll('[data-area=opinion] details').forEach((d) => { d.open = true })`); await t.js(`const x = document.querySelector('[data-foot] .\\\\[overflow-wrap\\\\:anywhere\\\\]')?.firstChild; const r = document.createRange(); r.setStart(x, 0); r.setEnd(x, Math.min(20, x.length)); x.parentElement.scrollIntoView({ block: 'center' }); getSelection().removeAllRanges(); getSelection().addRange(r)`); await t.see('Now pick a color'); await t.click('Underline'); await marked(t, ++n, 'a footnote'); await t.see('Footnote'); }
  },
  async twoTabs(s, t) {
    await t.go('/cases/us-347-483'); await t.see('Select any words'); const n = await marks(t); await choose(t, 'opinion', 6); await t.click('Pink highlight'); await marked(t, n + 1, 'first tab'); const li = `#my-marks li[data-mark="${await t.js(`return Math.max(...[...document.querySelectorAll('#my-marks li[data-mark]')].map((e) => +e.dataset.mark))`)}"]`;
    const u = await s.me.tab(); await u.go('/cases/us-347-483'); await marked(u, n + 1, 'second tab'); await panel(u); await u.click('Remove', { near: li }); await marked(u, n, 'removed in the second tab'); s.troubles.push(...u.troubles); await u.close();
    await panel(t); await t.click('Add comment', { near: li }); await t.type(`${li} textarea`, 'Late thought'); await t.click('Save', { near: `${li} form` }); await t.see('no longer saved');
  },
  async dropped(s, t) {
    await t.go('/cases/us-384-436'); await t.see('Select any words'); const n = await marks(t);
    await choose(t, 'opinion', 8); await t.offline(true); await t.click('Yellow highlight'); await t.see('We could not reach the server'); await t.offline(false); same(await marks(t), n, 'highlights shown while offline');
    await choose(t, 'opinion', 8); await t.click('Yellow highlight'); await marked(t, n + 1, 'after the connection came back'); must(!(await t.has('We could not reach the server')), 'the old error stayed');
  },
  async notes(s, t) {
    const id = CASES[(s.i + 2) % CASES.length], text = `Facts: ${s.odd.trim()}\nIssue: a second line\n\nHolding.`; await t.go(`/cases/${id}`); await panel(t); await t.click('Add notes on this case'); await t.type('#note', text); await t.click('Save notes', { times: 2 }); await t.until(`return /Saved\\./.test(document.querySelector('#notes form')?.innerText ?? '') || [...document.querySelectorAll('form')].some((f) => f.querySelector('#note') && /Saved\\./.test(f.innerText))`, 'notes to save');
    await t.reload(); same(await t.js(`return document.getElementById('note').value`), text, 'notes after a reload'); await t.go('/history'); must(await t.has('Notes'), 'notes are missing from My History');
  },
  async brief(s, t) {
    await t.go('/cases/us-393-503'); await t.see('Select any words'); const n = await marks(t);
    await t.click('css=#brief summary', { times: 2 }); await t.see('What the court decided', 20_000); must(!(await t.has('FAKEREASON')), 'a made-up quote got into a brief');
    await choose(t, 'brief', 0, 0, 20); await t.click('Yellow highlight'); await marked(t, n + 1, 'on the brief'); await t.reload(); await marked(t, n + 1, 'on the brief after a reload'); await t.click('css=#brief summary'); await t.see('What your professor might ask');
    same(await one(`select count(*)::int from public.ask_log where user_id = $1 and kind = 'brief' and not returned`, [await s.id()]), 1, 'briefs counted after a double click');
    await t.go('/cases/us-410-113'); await t.click('css=#brief summary'); await t.until(`return document.querySelector('#brief [role=alert]')`, 'a plain message when a brief cannot be trusted', 20_000);
  },
  async report(s, t) { await t.go('/cases/us-376-254'); await t.click('Report a mistake'); await t.type('#message', `The date looks wrong on page 254. ${s.odd}`); await t.click('Send'); await t.see('We will check it'); },
  async courses(s, t) {
    if (!s.pro) { await t.go('/cases/courses'); await t.see('My Courses is part of Pro'); await t.go('/cases/us-393-503'); must(!(await t.has('Save to a course')), 'a free student sees courses'); return; }
    const name = `Class ${s.odd.trim()}`; await t.go('/cases/courses'); await t.type('#new-course', name); await t.click('Add course', { times: 2 }); await t.see('No cases here yet'); must(await t.has(name), 'the course name changed');
    await t.type('#find', 'Tinker'); await t.key('Enter'); await t.click('Add Tinker'); await t.see('1 case'); await t.until(`return document.querySelector('[aria-label^="Take "]')`, 'the case in the course');
    await t.go('/cases/us-347-483'); await panel(t); if (!(await t.js(`return Boolean(__find(${JSON.stringify(name)}))`))) await t.click('Save to a course'); await t.click(name); await t.until(`return document.querySelector('button[aria-pressed=true][aria-label]')`, 'the case page to show the course');
    await t.go('/cases/courses'); await t.see(name); await t.click(name, { near: 'main' }); await t.see('2 cases');
    await t.click('Take '); await t.see('1 case'); await t.click('Rename or remove'); await t.type('#to', `${name} 2`); await t.click('Rename', { near: 'details[open]' }); await t.until(`return document.querySelector('h2')?.innerText.endsWith(' 2')`, 'the new course name');
    await t.click('Rename or remove'); await t.click('Remove course'); await t.until(`return location.search === ''`, 'the course list'); must(!(await t.has(`${name} 2`)), 'a removed course is still listed');
  },
  async cases(s, t) {
    await t.go('/cases'); for (const q of ['speech in school', '"clear and present danger"', '393 U.S. 503', s.odd.trim(), 'zzzzqqq']) { await t.type('main input[name=q]', q); await t.key('Enter'); await t.until(`return new URLSearchParams(location.search).get('q') === ${JSON.stringify(q)} && document.querySelector('main h2')`, `search results for ${q}`); must(!(await t.wide()), `results for ${q} are too wide`); }
    await t.go('/cases?q=speech'); await t.click('css=nav[aria-label="Which courts"] a:nth-child(3)'); await t.until(`return /from=/.test(location.search)`, 'the court filter'); await t.click('css=main ol li a, main ul li a'); await t.until(`return /^\\/cases\\/./.test(location.pathname)`, 'a case to open');
    await t.js('history.back()'); await t.until(`return location.pathname === '/cases'`, 'Back to go to the results');
  },
  async check(s, t) {
    await t.go('/check'); await t.click('Use an example'); await t.click('Check these cases', { times: 2 }); await t.see('Saved to your history'); for (const x of ['Found', "Doesn't match", 'Not found']) must(await t.has(x), `the example is missing "${x}"`);
    await t.type('#text', s.odd.trim()); await t.click('Check these cases'); await t.see('We could not see a case citation');
    for (const [f, says] of [['fake', 'could not'], ['blank', '0 case citations'], ['none', '0 case citations']]) { await t.files('#check-file', [PDF[f]]); await t.until(`return !/Opening|reading page/.test(document.querySelector('main form').innerText) && (document.querySelector('main [role=alert]') || document.querySelector('main form ul'))`, `an answer about ${f}.pdf`); if (await t.count('main form ul')) await t.click('Remove '); }
    await t.files('#check-file', s.pro ? [PDF.essay, PDF.two] : [PDF.essay]); await t.see('4 case citations in 2 pages'); if (s.pro) await t.see('second (1).pdf'); await t.click('Check these cases'); await t.see('Saved to your history'); if (s.pro) must(await t.has('In essay.pdf, second (1).pdf'), 'results do not say which paper');
    if (!s.pro) { await t.js(`const d = new DataTransfer(); for (const n of ['a.pdf', 'b.pdf']) d.items.add(new File([${JSON.stringify(makePdf([essay]))}], n, { type: 'application/pdf' })); document.querySelector('main form .border-dashed').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: d }))`); await t.see('Free checks one PDF at a time'); }
  },
  async ask(s, t) {
    await t.go('/ask'); await t.click('What is', { near: 'main section' }); await t.until(`return document.querySelector('main article h2')`, 'a ready answer');
    const q = `How are jurors paid in ${s.i} ${s.odd.trim()}?`; await t.type('#question', q); await t.key('Enter'); await t.key('Enter'); await t.see('Jurors are picked at random', 20_000); await t.see('Saved to My History');
    same(await one(`select count(*)::int from public.ask_log where user_id = $1 and kind = 'ask' and not returned`, [await s.id()]), s.asked + 1, 'questions counted after pressing Enter twice'); s.asked++;
    // Leaves in the middle of an answer and comes back.
    await t.type('#question', `How long is a trial, number ${s.i}?`); await t.click('css=main form button.btn'); await wait(60); const early = await t.count('main article h2'); await t.reload(); if (!early) { await t.until(`return document.querySelector('main article h2') || document.querySelector('main [role=alert]') || !/Looking/.test(document.querySelector('main form').innerText)`, 'the answer after a reload', 25_000); must(!(await t.count('main [role=alert]')), 'an answer was lost when the page reloaded'); } s.asked++;
    await t.go('/history'); await t.see(`number ${s.i}?`);
  },
  async precedent(s, t) {
    await t.go('/precedent'); await t.type('#case-text', 'too short'); await t.click('css=input[name=side]'); must(await t.js(`return __find('css=main form button.btn[disabled]') !== null`), 'the search button works with almost no text');
    for (const f of ['fake', 'blank']) { await t.files('#case-file', [PDF[f]]); await t.until(`return document.querySelector('main [role=alert]')`, `a message about ${f}.pdf`); }
    if (s.i % 4 < 2) { await t.files('#case-file', [PDF.case]); await t.see('moot court.pdf'); } else await t.type('#case-text', `${STORY} ${s.odd}`);
    await t.type('#focus', s.odd.trim()); await t.click('Find Precedent', { near: 'main form', times: 2 }); await t.see('Your results', 25_000); for (const x of ['FAKEQUOTE', 'BADNUMBER', 'Madeup']) must(!(await t.has(x)), `${x} got into the results`);
    same(await one(`select count(*)::int from public.ask_log where user_id = $1 and kind = 'precedent' and not returned`, [await s.id()]), 1, 'searches counted after a double click'); must(!(await t.wide()), 'the results are too wide');
    await t.click('Mock trial on this case'); await wait(300); must(await t.js(`const r = document.querySelector('#judge').getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0`), 'the mock trial button does not go to the judge');
    if (!s.pro) { await t.see('Now argue it in front of a judge'); return; }
    // The judge tab opens on this search by itself, with nothing to add again. A reload forgets it and shows the list.
    await t.click('Practice with a judge', { near: 'nav[aria-label="Find Precedent"]' }); await t.see('From the search you just did'); await t.see('What the judge knows'); must(!(await t.has('Argue your own case')), 'the judge tab asks for the case again');
    await t.click('What the judge knows'); await t.click('Start the mock trial', { times: 2 });
    for (let i = 0; i < 3; i++) { await t.see(`Question ${i + 1} of 3`, 20_000); await t.type('#judge-answer', i ? `The place matters because she was at home. ${s.odd}` : 'x'); if (!i) { must(await t.js(`return document.querySelector('#judge form button').disabled`), 'a one letter answer can be sent'); await t.type('#judge-answer', 'Because schools have less power over speech at home, Your Honor.'); } await t.click('Answer the judge', { times: 2 }); await t.see('The judge would push back', 20_000); await t.click(i < 2 ? 'Next question' : 'See the whole round'); }
    await t.see('3 answers were strong'); await t.see('It is saved in My History'); await t.click('Try another round'); await t.see('Question 1 of 3', 20_000);
    await t.go('/history?show=practice'); await t.click('See your answers and notes'); await t.see('You said:');
  },
  async judge(s, t) {
    await t.go('/precedent/judge'); if (!s.pro) { await t.see('Practice with a judge is part of Pro'); return; }
    await t.click('css=main ul.grid.gap-5 button'); await t.see('Pick a different case'); await t.click('Start the mock trial'); await t.see('Question 1 of', 20_000); await t.type('#judge-answer', `My answer is yes, and here is why. ${s.odd}`); await t.click('Answer the judge'); await t.see('Make it stronger', 20_000); await t.click('Next question'); await t.click('End the round here'); await t.see('1 answers were strong'); await t.click('Pick a different case'); await t.see('Or try a ready-made one');
  },
  async guidance(s, t) {
    await t.go('/guidance'); if (!s.pro) { await t.see('Legal Guidance is part of Pro'); return; }
    await t.click('css=main form button[type=button]'); must((await t.js(`return document.getElementById('story').value.length`)) > 20, 'a starter did not fill the box'); await t.js(`const e = document.getElementById('place'); Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(e, 'Georgia'); e.dispatchEvent(new Event('change', { bubbles: true }))`);
    await t.click('Get guidance', { times: 2 }); await t.see('Print or save as PDF', 25_000); for (const x of ['UNSOURCEDDATE', 'BADSTATE', 'FAKELAW']) must(!(await t.has(x)), `${x} got into guidance`);
    await t.type('#story', `Something unclear came in the mail and I do not know what it is. ${s.odd}`); await t.click('Get guidance'); await t.see('A quick question first', 20_000); await t.type('#q0', 'A summons'); await t.click('Continue'); await t.until(`return !document.body.innerText.includes('Working out what kind') && (document.body.innerText.includes('Print or save as PDF') || document.querySelector('#q0'))`, 'an answer after the question', 25_000);
    await t.type('#story', 'Please help me hide my money from the court so that they cannot find it.'); await t.click('Get guidance'); await t.until(`return document.querySelector('main [role=alert]')`, 'a plain no', 20_000);
  },
  async history(s, t) {
    await t.go('/cases/us-393-503'); await wait(500); await t.go('/cases/us-347-483'); await wait(500); await t.go('/history?show=case'); const n = await t.count('main ul > li'); must(n >= 2, `opened cases are missing from history (${n})`);
    await t.click('Remove ', { near: 'main ul' }); await t.until(`return document.querySelectorAll('main ul > li').length === ${n - 1}`, 'one item removed');
    await t.go('/history'); await t.click('Pause history'); await t.see('History is paused'); await t.go('/cases/us-5-137'); await t.see('Marbury'); await wait(500); same(await one(`select count(*)::int from public.history where user_id = $1 and ref = 'us-5-137'`, [await s.id()]), 0, 'cases saved while history was paused'); await t.go('/history'); await t.click('Turn history back on'); await t.see('Pause history');
    if (await t.count('#mine')) { await t.type('#mine', s.odd.trim()); await t.key('Enter'); await t.see('Search my cases'); must(!(await t.has('The search did not work')), 'searching my cases failed'); }
    if (s.i % 5 === 0) { await t.go('/history'); await t.click('Clear history'); await t.click('Yes, clear it'); await t.until(`return !__find('Clear history')`, 'an empty history'); }
  },
  async account(s, t) {
    await t.go('/account'); await t.see(s.pro ? 'Your plan: Pro' : 'Your plan: Free'); await t.type('#name', s.odd); await t.type('#school', 'Test College'); await t.click('Save changes', { times: 2 }); await t.see('Saved.'); await t.reload(); same(await t.js(`return document.getElementById('name').value`), s.odd.trim(), 'the saved name');
    if (!s.pro) { await t.type('#code', `wrong-${s.i}`); await t.click('Use code'); await t.see('We do not know that code'); } else { await t.click('Billing and receipts'); await t.until(`return location.pathname === '/account/billing'`, 'the billing page'); }
    await t.go('/account/password'); await t.type('#password', 'short'); await t.click('Save password'); await wait(200); must(!(await t.has('Your new password is saved')), 'a short password was taken'); await t.type('#password', `long enough ${s.i}`); await t.click('Save password'); await t.see('Your new password is saved');
    await t.go('/account'); await t.click('Log out'); await t.until(`return location.pathname === '/'`, 'the home page after logging out'); await t.go('/history'); await t.until(`return location.pathname === '/login'`, 'the log in page'); await t.click('Continue with Google'); await t.until(`return location.pathname === '/history'`, 'to land back where they were going');
  },
  async random(s, t) {
    const start = ['/', '/cases', '/cases/us-393-503', '/check', '/ask', '/precedent', '/precedent/judge', '/guidance', '/history', '/pricing', '/cases/courses', '/account']; await t.go(s.pick(start));
    for (let i = 0; i < 40; i++) {
      if (i % 10 === 9) await t.go(s.pick(start));
      const what = await t.js(`const bad = /log out|delete|stripe|get pro|change password|save password|billing|card/i; const all = [...document.querySelectorAll('main button, main summary, main a[href^="/"], main input, main textarea, main select, header a, header button')].filter((e) => e.getClientRects().length && e.checkVisibility({ contentVisibilityAuto: true }) && !e.disabled && e.type !== 'hidden' && e.type !== 'file' && !bad.test(e.innerText) && !/password|confirm/.test(e.id)); const e = all[Math.floor(${s.dice(1e6) / 1e6} * all.length)]; if (!e) return ''; const tag = e.tagName; if (tag === 'SELECT') { e.selectedIndex = 1; e.dispatchEvent(new Event('change', { bubbles: true })); return 'chose'; } if (/INPUT|TEXTAREA/.test(tag) && !/radio|checkbox/.test(e.type)) { e.focus(); return 'type'; } e.scrollIntoView({ block: 'center' }); const name = (e.innerText || e.type || tag).slice(0, 40); e.click(); return name;`).catch(() => 'moved');
      s.last = [...(s.last ?? []).slice(-5), what];
      if (what === 'type') { await t.cmd('Input.insertText', { text: s.pick([...ODD, 'x'.repeat(5000), 'Tinker, 393 U.S. 503 (1969)', STORY, '\u202Eright to left', '\n\n\n']) }); if (s.dice(2)) await t.key('Enter'); }
      await wait(s.dice(120)); if (await t.has('Something went wrong on this page').catch(() => false)) throw new Error(`random clicking broke the page after: ${s.last.join(' > ')}`);
    }
  },
};
const chrome = await openChrome();
async function student(i) {
  const s = new Someone(i); s.troubles = []; s.asked = 0; const t0 = performance.now();
  s.me = await person(chrome, s.size, s.email); const t = await s.me.tab();
  // The site's shared free budget runs out by design, and crowd.mjs checks that. Here everyone has to reach every tool.
  // Two things are expected: a brief the stand-in AI gets wrong on purpose (502), and a page left while it was still arriving (412).
  const part = async (name, fn) => { const from = performance.now(); await db.query('update public.ask_log set on_us = false where user_id in (select id from public.profiles where email = $1)', [s.email]); let bad; try { await fn(s, t); } catch (e) { bad = `${e.message.split('\n')[0]} (last requests: ${t.trail.join(' > ')})`; await t.shot(path.join(shots, `${name}-${i}.jpg`)).catch(() => {}); broke(s, name, bad); await t.offline(false).catch(() => {}); } for (const x of [...t.troubles.splice(0), ...s.troubles.splice(0)]) if (!/ERR_INTERNET_DISCONNECTED/.test(x) && !/gave 502 for \/api\/brief|error #412/.test(x)) broke(s, `${name} (behind the scenes)`, x); const r = (ran[name] ??= { ok: 0, bad: 0, ms: 0 }); r[bad ? 'bad' : 'ok']++; r.ms += performance.now() - from; };
  await part('sign up', async () => {
    if (i % 4 === 0) { await t.go('/'); await t.type('#ask-q', `What is a verdict in ${i}?`); await t.key('Enter'); await t.click('Make a free account'); } else await t.go('/signup');
    await t.click('Continue with Google'); await t.see('One quick question', 20_000); await t.click(s.pick(['Undergraduate', 'Law student', 'Professor/Teacher', 'Other'])); await t.type('#name', `Student ${i}`); await t.click('Start studying');
    if (i % 4 === 0) { await t.see('Jurors are picked at random', 20_000); s.asked = 1; } else await t.until(`return location.pathname === '/precedent'`, 'the first page after signing up');
    if (s.pro) { await t.go('/pricing'); must(await t.js(`return Boolean(__find('Get Pro'))`), 'no way to buy Pro'); const id = await s.id(), now = Math.floor(Date.now() / 1000), sub = `sub_${i}`; subs.set(sub, { id: sub, object: 'subscription', status: 'active', customer: `cus_${i}`, cancel_at_period_end: false, cancel_at: null, metadata: { user_id: id }, items: { object: 'list', data: [{ price: { unit_amount: 1500, currency: 'usd', recurring: { interval: 'month' } }, current_period_start: now, current_period_end: now + 30 * 86_400 }] } }); await t.go(`/account?pro=1&session=cs__${id.replaceAll('-', '_')}__${sub}`); await t.see('Your plan: Pro'); await db.query('update public.subscriptions set test = false where user_id = $1', [id]); } // as if they really paid
  });
  // Everyone goes in their own order, so parts also get tested on top of each other.
  const order = Object.keys(PARTS).filter((k) => k !== 'random' && (!ONLY || ONLY.includes(k))); for (let k = order.length - 1; k > 0; k--) { const j = s.dice(k + 1); [order[k], order[j]] = [order[j], order[k]]; }
  for (const name of order) await part(name, PARTS[name]);
  if (!ONLY || ONLY.includes('random')) await part('random', PARTS.random);
  if (s.pro && (!ONLY || ONLY.includes('leave'))) await part('leave Pro and come back', async () => {
    const id = await s.id(), sub = `sub_${i}`, kept = await one('select count(*)::int from public.marks where user_id = $1', [id]);
    await db.query('update public.subscriptions set test = true where user_id = $1', [id]); // this copy has practice keys, and a plan bought with real ones would not be its to change
    await t.go('/pricing'); await t.click('Go back to Free'); await t.see('You keep Pro until'); await t.click('Yes, cancel Pro', { times: 2 }); await t.see('Pro is canceled'); must(subs.get(sub).cancel_at_period_end, 'Stripe was not told to stop'); await t.see('then your account goes back to Free');
    await t.go('/account'); await t.see('Your plan: Pro'); await t.click('Keep Pro'); await t.click('Keep Pro', { near: 'main form[action*=cancel]' }); await t.see('You are keeping Pro'); must(!subs.get(sub).cancel_at_period_end, 'Stripe was not told to keep going');
    // Now as someone whose Pro came from a code, which nobody paid for.
    await db.query('update public.subscriptions set gift = true, subscription = null, customer = null where user_id = $1', [id]);
    await t.go('/account'); await t.click('Cancel Pro'); await t.see('right away'); await t.click('Yes, cancel Pro', { times: 2 }); await t.see('You are on Free now'); await t.click('Get Pro again'); await t.until(`return location.pathname === '/pricing' && Boolean(__find('Get Pro'))`, 'a way to buy Pro again');
    await t.go('/cases/courses'); await t.see('My Courses is part of Pro'); same(await one('select count(*)::int from public.marks where user_id = $1', [id]), kept, 'highlights after leaving Pro');
    await t.go(`/account?pro=1&session=cs__${id.replaceAll('-', '_')}__${sub}`); await t.see('Your plan: Pro');
  });
  if (i % 10 === 0 && !ONLY) await part('delete account', async () => { await t.go('/account'); await t.type('#confirm', 'nope'); await t.click('Delete my account'); await t.see('Type the word delete'); const id = await s.id(); await t.type('#confirm', 'DELETE'); await t.click('Delete my account'); await t.until(`return location.pathname === '/signup'`, 'the goodbye page'); for (const x of ['history', 'marks', 'notes', 'case_courses', 'ask_log']) same(await one(`select count(*)::int from public.${x} where user_id = $1`, [id]), 0, `rows left in ${x}`); });
  await s.me.close(); took.push((performance.now() - t0) / 1000); if (took.length % 10 === 0) console.log(`    ${took.length} of ${N} students finished, ${found.size} kinds of problem so far`);
}
try { await up(); let i = 0; await Promise.all(Array.from({ length: AT_ONCE }, async (_, k) => { await wait(k * 150); while (i < N) { const me = i++; try { await student(me); } catch (e) { broke(new Someone(me), 'whole visit', String(e.message)); } } })); } finally { await chrome.close(); fs.rmSync(files, { recursive: true, force: true }); }
const mine = JSON.stringify(calls); if (/school\.test/.test(mine)) broke(new Someone(0), 'privacy', 'an email went to the AI');
console.log('\nWhat they did'); for (const [k, r] of Object.entries(ran).sort()) console.log(`  ${r.bad ? 'BROKE' : 'ok   '} ${k}: ${r.ok} of ${r.ok + r.bad} worked, about ${(r.ms / (r.ok + r.bad) / 1000).toFixed(1)} s each`);
console.log(`\n${found.size} kinds of problem`); for (const [k, f] of [...found].sort((a, b) => b[1].n - a[1].n)) console.log(`  ${f.n}x  ${k.split(':')[0]}: ${f.why}   [${f.who}]`);
if (found.size) console.log(`Pictures of each problem: ${shots}`);
const noise = [...new Set(server.errors.split('\n').filter((l) => l.trim() && !/^ai |^brief failed|^\s+at /.test(l)))]; if (noise.length) console.log(`The server wrote: ${noise.slice(0, 8).join(' | ').slice(0, 900)}`);
if (next.exitCode !== null) console.log('THE SITE CRASHED');
stop(found.size > 0 || next.exitCode !== null);
