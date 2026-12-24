import { expect, it } from 'vitest';
import { bestPassages, getInfo } from '../lib/db';
import { citedIn, namesAnother, shapeIssue } from '../lib/precedent-shape';
import { cleanResult } from '../lib/practice-shape';
import { disputes } from '../lib/rounds';
import { samplePrecedent } from '../lib/samples';

const cell = bestPassages(['us-573-373', 'us-392-1'], 'search cell phone warrant arrest stop frisk');
const QUOTE = 'Our answer to the question of what police must do before searching a cell phone seized incident to an arrest is accordingly simple\u2014get a warrant.';
const riley = cell.findIndex((e) => e.info.id === 'us-573-373') + 1;
const pick = (x: object) => shapeIssue('Was the search legal?', { for: [{ excerpt: riley, quote: QUOTE, why: 'Police need a warrant.', tip: '', ...x }], against: [], turns: '' }, cell, []).for;

it('finds passages inside the chosen cases only', () => {
  expect(new Set(cell.map((e) => e.info.id))).toEqual(new Set(['us-573-373', 'us-392-1']));
  for (const e of cell) expect(e.text.length).toBeGreaterThan(20);
  expect(bestPassages(['nope'], 'search')).toEqual([]); expect(bestPassages(['us-392-1'], '" OR * (')).toEqual([]);
});
it('keeps a real quote with our own page and label, and drops a changed one', () => {
  expect(pick({})[0]).toMatchObject({ id: 'us-573-373', page: '403', type: 'majority' });
  expect(pick({ quote: `\u201c${QUOTE}\u201d` })).toHaveLength(1);
  expect(pick({ quote: `${QUOTE} The police may do as they please.` })[0].quote).toBe(QUOTE);
  for (const x of [{ quote: QUOTE.replace('get a warrant', 'do not get a warrant') }, { quote: 'get a warrant' }, { excerpt: 0 }, { excerpt: '1' }, { why: '' }, { why: 'As Smith v. Imaginary held, yes.' }]) expect(pick(x), JSON.stringify(x)).toHaveLength(0);
});
it('never offers an overruled case or the case itself as support', () => {
  const roe = bestPassages(['us-410-113'], 'privacy abortion right');
  const text = roe[0].text.split('\n').find((t) => t.length > 60)!.slice(0, 200);
  expect(shapeIssue('q', { for: [{ excerpt: 1, quote: text, why: 'x', tip: '' }] }, roe, []).for).toEqual([]);
  expect(shapeIssue('q', { for: [{ excerpt: riley, quote: QUOTE, why: 'x', tip: '' }] }, cell, [], 'us-573-373').for).toEqual([]);
});
it('spots cases the AI was not given', () => {
  const ok = [getInfo('us-573-373')!.name, getInfo('us-392-1')!.name];
  for (const t of ['In Riley v. California, the Court wanted a warrant.', 'Under Terry v. Ohio, police may stop someone.', 'The student v. the school is a hard fight.', 'The search came in 1968 and 3 officers were there.']) expect(namesAnother(t, ok), t).toBe(false);
  for (const t of ['See Chimel v. California.'.replace('California', 'Nobody'), 'As in Madeup v. Invented, yes.', 'See 925 F.3d 1339.', 'See 393 U.S. 503.']) expect(namesAnother(t, ok), t).toBe(true);
});
it('reads which library cases a document cites', () => {
  expect(citedIn('See Tinker v. Des Moines, 393 U.S. 503 (1969); Fake v. Case, 999 U.S. 1 (2020).')).toEqual(['us-393-503']);
  expect(citedIn('Palsgraf v. Long Island R.R., 248 N.Y. 339 (1928)')).toEqual(['ny-248-339']);
});
it('the sample keeps every one of its quotes', () => { const s = samplePrecedent().issues[0]; expect([s.for.length, s.against.length]).toEqual([3, 3]); });
it('every ready-made dispute keeps its quotes, from both sides', () => {
  for (const d of disputes()) for (const p of d.p) { const i = p.issues[0]; expect(i.for.length, d.id).toBeGreaterThan(1); expect(i.against.length, d.id).toBeGreaterThan(1); for (const x of [...i.for, ...i.against]) expect(x.later, x.name).toEqual([]); expect(cleanResult(JSON.parse(JSON.stringify(p)))?.issues[0].for).toHaveLength(i.for.length); }
  const [a, b] = disputes()[1].p; expect(a.issues[0].for).toEqual(b.issues[0].against); expect(a.you).toBe(b.them);
  expect(disputes().map((d) => d.p[0].issues[0].for.length + d.p[0].issues[0].against.length)).toEqual([6, 4, 4]);
});
