import { describe, expect, it } from 'vitest';
import { LANDMARKS, RECENT } from '../scripts/landmarks.mjs';
import { MORE, OTHER } from '../scripts/more-cases.mjs';
import { COLLECTIONS } from '@/lib/collections';
import { fromOf, isTop, reach } from '@/lib/courts';
import { allCases, byCite, countCases, countCourts, findQuote, getInfo, getMany, getOpinions, search } from '@/lib/db';
import { plain } from '@/lib/marks.mjs';
import report from '@/data/check.json';
import { BOTH_SIDES } from '@/lib/samples';

const id = (c: string) => `us-${c.replace(' U.S. ', '-')}`;
describe('library', () => {
  it('has every case on our list except the one Harvard is missing', () => {
    expect(countCases()).toBeGreaterThan(1200);
    expect([...LANDMARKS, ...RECENT].filter((l: { cite: string }) => !getInfo(id(l.cite))).map((l: { cite: string }) => l.cite)).toEqual(['424 U.S. 1']);
  });
  it('gives every case a source, a date, a main opinion and named separate opinions', () => {
    const bad: string[] = [];
    for (const c of allCases()) {
      const ops = getOpinions(c.id)!;
      if (!/^https:\/\/(static\.case\.law|www\.supremecourt\.gov)\//.test(c.url)) bad.push(`${c.cite} url`);
      if (!/^\d{4}(-\d\d){0,2}$/.test(c.date)) bad.push(`${c.cite} date ${c.date}`);
      if (c.words < (isTop(c) ? 300 : 90)) bad.push(`${c.cite} only ${c.words} words`);
      if (c.source === 'court') {
        if (!/majority|plurality/.test(ops[0].type)) bad.push(`${c.cite} first opinion is ${ops[0].type}`);
        if (ops.some((o) => !o.author && o.type !== 'votes')) bad.push(`${c.cite} unnamed`);
      }
    }
    expect(bad).toEqual([]);
  });
  it('credits the joint Dobbs dissent to its authors', () => expect(getOpinions('us-597-215')!.at(-1)).toMatchObject({ type: 'dissent', author: 'Justices Breyer, Sotomayor and Kagan' }));
  it('flags cases that are no longer good law', () => {
    for (const c of ['410 U.S. 113', '505 U.S. 833', '467 U.S. 837', '163 U.S. 537', '295 U.S. 602', '478 U.S. 186']) expect(getInfo(id(c))!.later[0]?.kind, c).toBe('overruled');
    for (const c of ['365 U.S. 167', '395 U.S. 711', '451 U.S. 527', '533 U.S. 194']) expect(getInfo(id(c))!.later[0], c).toMatchObject({ kind: 'partly', note: expect.any(String) });
    expect(getInfo('us-386-18')!.later[0].kind).toBe('limited');
    expect(getInfo('us-407-67')!.later[0].by).toContain('(1974)');
    expect(getInfo('us-393-503')!.later).toEqual([]);
  });
  it('keeps page markers out of the words', () => { for (const o of getOpinions('us-576-644')!) for (const p of o.paras) expect(plain(p.text)).not.toMatch(/[\uE000-\uE003]/); });
});
describe('search', () => {
  it.each([['tinker', 'us-393-503'], ['410 U.S. 113', 'us-410-113'], ['roe v wade', 'us-410-113'], ['NLRB v. Jones', 'us-301-1'], ['dred scott', 'us-60-393'], ['slaughter-house', 'us-83-36'], ['cell phone search incident to arrest warrant', 'us-573-373'], ['"schoolhouse gate"', 'us-393-503'], ['minimum contacts', 'us-326-310'], ['separate educational facilities are inherently unequal', 'us-347-483']])('%s', (q, want) => expect(search(q).map((h) => h.info.id)).toContain(want));
  it('copes with odd input', () => { for (const q of ['', '"', '" OR *', "'; DROP TABLE cases; --", 'NEAR(a b)', '***', '🙂', 'v.', 'the']) expect(() => search(q)).not.toThrow(); });
  it('can leave out dissents', () => { for (const h of search('"schoolhouse gate"', true)) if (h.passage) expect(['majority', 'plurality']).toContain(h.passage.type); });
});
describe('quotes', () => {
  it('finds exact words and says whose they are', () => {
    expect(findQuote('us-594-180', 'it was well settled that they still could discipline students')).toMatchObject({ type: 'dissent', page: '212' });
    expect(findQuote('us-393-503', "It can hardly be argued that either students or teachers shed")).toMatchObject({ type: 'majority', page: '506' });
  });
  it('rejects a changed word, a wrong case and tiny fragments', () => {
    expect(findQuote('us-393-503', 'It can hardly be argued that students or teachers shed their rights')).toBeNull();
    expect(findQuote('us-410-113', 'It can hardly be argued that either students or teachers shed')).toBeNull();
    expect(findQuote('us-393-503', 'students')).toBeNull();
  });
  it('backs every quote on the sample screens', () => {
    const all = [...BOTH_SIDES.sides.flatMap((s) => s.points.map((p) => p.quote))];
    for (const q of all) expect(findQuote(q.id, q.text), q.text).not.toBeNull();
    const last = BOTH_SIDES.sides[1].points[2].quote;
    expect(findQuote(last.id, last.text)!.type).toBe('dissent');
  });
});
describe('accuracy', () => {
  const ops = (c: string) => getOpinions(id(c))!;
  const has = (c: string, author: string, type: string) => expect(ops(c).filter((o) => o.type !== 'votes').map((o) => `${o.author}: ${o.type}`), c).toContain(`${author}: ${type}`);
  it('matched an outside record with nothing left open', () => {
    expect(report).toMatchObject({ cases: countCourts().us, others: countCourts().fed + countCourts().state, open: 0 });
    expect(report.opinions).toBe(allCases().filter(isTop).flatMap((c) => getOpinions(c.id)!).filter((o) => o.type !== 'votes').length);
  });
  it('gives every case a full date and pages inside the case', () => {
    const bad: string[] = [];
    for (const c of allCases()) {
      if (!(isTop(c) ? /^\d{4}-\d\d-\d\d$/ : /^\d{4}-\d\d(-\d\d)?$/).test(c.date) || c.year !== +c.date.slice(0, 4)) bad.push(`${c.cite} ${c.date}`);
      let at = 0;
      for (const p of getOpinions(c.id)!.flatMap((o) => o.paras)) { const n = +p.page; if (!(n >= c.page && n <= c.last && n >= at)) bad.push(`${c.cite} page ${p.page}`); at = n; }
    }
    expect(bad).toEqual([]);
  });
  it('names every writer and starts every case with the lead opinion', () => {
    const bad: string[] = [];
    for (const c of allCases()) for (const [i, o] of getOpinions(c.id)!.entries()) {
      if (i === 0 && !/majority|plurality/.test(o.type)) bad.push(`${c.cite} opens with ${o.type}`);
      if (o.type !== 'votes' && isTop(c) && !/^(Per Curiam|All nine Justices, by name|(Chief )?Justice .+|Justices .+)$/.test(o.author)) bad.push(`${c.cite} "${o.author}"`);
    }
    expect(bad).toEqual([]);
  });
  // Each of these was once hidden inside, or mistaken for, another opinion.
  it.each([
    ['384 U.S. 436', 'Justice Harlan', 'dissent'], ['268 U.S. 652', 'Justice Holmes', 'dissent'], ['300 U.S. 379', 'Justice Sutherland', 'dissent'],
    ['351 U.S. 12', 'Justice Black', 'plurality'], ['60 U.S. 393', 'Justice Catron', 'concurrence'], ['83 U.S. 36', 'Justice Bradley', 'dissent'],
    ['418 U.S. 323', 'Justice Brennan', 'dissent'], ['554 U.S. 570', 'Justice Breyer', 'dissent'], ['438 U.S. 265', 'Justice Marshall', 'mixed'],
    ['588 U.S. 558', 'Justice Gorsuch', 'concurrence'], ['579 U.S. 365', 'Justice Thomas', 'dissent'], ['403 U.S. 713', 'Justice Harlan', 'dissent'],
    ['572 U.S. 291', 'Justice Kennedy', 'plurality'], ['543 U.S. 220', 'Justice Breyer', 'majority'],
  ])('%s has %s as %s', (c, a, t) => has(c, a, t));
  it('does not call part of the Gertz opinion a dissent', () => expect(ops('418 U.S. 323').some((o) => o.author === 'Justice Marshall')).toBe(false));
  it('uses the year a case was decided, not the year its term began', () => expect(getInfo(id('60 U.S. 393'))!.date).toBe('1857-03-06'));
  it('says so where pages are missing or are pictures', () => {
    expect(ops('403 U.S. 713').flatMap((o) => o.paras).filter((p) => p.gap)).toHaveLength(2);
    expect(findQuote('us-403-713', 'are missing from Harvard')).toBeNull();
  });
});
describe('other courts', () => {
  it('has every case on that list, with a court and a warning about its reach', () => {
    const others = allCases().filter((c) => !isTop(c));
    expect(others).toHaveLength(OTHER.length);
    for (const c of others) { expect(c.court, c.cite).toMatch(/Court|Chancery/); expect(c.place, c.cite).toBeTruthy(); expect(reach(c), c.cite).not.toBe(''); expect(getOpinions(c.id)![0].author, c.cite).toBeTruthy(); }
    expect(new Set(others.filter((c) => fromOf(c) === 'fed').map((c) => c.place))).toEqual(new Set(['U.S.']));
    expect(MORE.length).toBeGreaterThan(300);
  });
  it('finds them by name, citation and words, and can stay inside one kind of court', () => {
    for (const [q, want] of [['palsgraf', 'ny-248-339'], ['248 N.Y. 339', 'ny-248-339'], ['159 F.2d 169', 'f2d-159-169'], ['Tarasoff', 'cal-3d-17-425'], ['17 Cal. 3d 425', 'cal-3d-17-425'], ['pierson v post', 'cai-3-175']]) expect(search(q).map((h) => h.info.id), q).toContain(want);
    for (const from of ['us', 'fed', 'state'] as const) { const hits = search('negligence duty of care', false, 15, from); expect(hits.length, from).toBeGreaterThan(2); expect(hits.every((h) => fromOf(h.info) === from)).toBe(true); }
    expect(byCite('N.Y.', 248, 339)?.name).toMatch(/Palsgraf/); expect(byCite('N.Y.', 248, 340)).toBeNull();
  });
  it('fills every subject list', () => { for (const c of COLLECTIONS) expect(getMany(c.ids).length, c.title).toBe(c.ids.length); });
});
