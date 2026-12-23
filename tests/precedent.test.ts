import { expect, it } from 'vitest';
import { bestPassages, getInfo } from '../lib/db';
import { citedIn, namesAnother, shapePrecedent, type Plan } from '../lib/precedent-shape';
import { samplePrecedent } from '../lib/samples';

const plan: Plan = { legal: true, about: 'A dispute.', question: 'Was the search legal?', you: 'No.', them: 'Yes.', cases: [], searches: [], same_case: '' };
const cell = bestPassages(['us-573-373', 'us-392-1'], 'search cell phone warrant arrest stop frisk');
const QUOTE = 'Our answer to the question of what police must do before searching a cell phone seized incident to an arrest is accordingly simple\u2014get a warrant.';
const riley = cell.findIndex((e) => e.info.id === 'us-573-373') + 1;
const pick = (x: object) => shapePrecedent(plan, { for: [{ excerpt: riley, quote: QUOTE, why: 'Police need a warrant.', tip: '', ...x }], against: [], turns: '' }, cell, []).for;

it('finds passages inside the chosen cases only', () => {
  expect(new Set(cell.map((e) => e.info.id))).toEqual(new Set(['us-573-373', 'us-392-1']));
  for (const e of cell) expect(e.text.length).toBeGreaterThan(20);
  expect(bestPassages(['nope'], 'search')).toEqual([]); expect(bestPassages(['us-392-1'], '" OR * (')).toEqual([]);
});
it('keeps a real quote with our own page and label, and drops a changed one', () => {
  expect(pick({})[0]).toMatchObject({ id: 'us-573-373', page: '403', type: 'majority' });
  expect(pick({ quote: `\u201c${QUOTE}\u201d` })).toHaveLength(1);
  for (const x of [{ quote: QUOTE.replace('get a warrant', 'do not get a warrant') }, { quote: 'get a warrant' }, { excerpt: 0 }, { excerpt: '1' }, { why: '' }, { why: 'As Smith v. Imaginary held, yes.' }]) expect(pick(x), JSON.stringify(x)).toHaveLength(0);
});
it('never offers an overruled case or the case itself as support', () => {
  const roe = bestPassages(['us-410-113'], 'privacy abortion right');
  const text = roe[0].text.split('\n').find((t) => t.length > 60)!.slice(0, 200);
  expect(shapePrecedent(plan, { for: [{ excerpt: 1, quote: text, why: 'x', tip: '' }] }, roe, ['us-410-113'])).toMatchObject({ for: [], warn: [{ id: 'us-410-113' }] });
  expect(shapePrecedent({ ...plan, same_case: 'us-573-373' }, { for: [{ excerpt: riley, quote: QUOTE, why: 'x', tip: '' }] }, cell, []).for).toEqual([]);
});
it('spots cases the AI was not given', () => {
  const ok = [getInfo('us-573-373')!.name, getInfo('us-392-1')!.name];
  for (const t of ['In Riley v. California, the Court wanted a warrant.', 'Under Terry v. Ohio, police may stop someone.', 'The student v. the school is a hard fight.', 'The search came in 1968 and 3 officers were there.']) expect(namesAnother(t, ok), t).toBe(false);
  for (const t of ['See Chimel v. California.'.replace('California', 'Nobody'), 'As in Madeup v. Invented, yes.', 'See 925 F.3d 1339.', 'See 393 U.S. 503.']) expect(namesAnother(t, ok), t).toBe(true);
});
it('reads which library cases a document cites', () => {
  expect(citedIn('See Tinker v. Des Moines, 393 U.S. 503 (1969); Fake v. Case, 999 U.S. 1 (2020).')).toEqual(['us-393-503']);
});
it('the sample keeps every one of its quotes', () => { const s = samplePrecedent(); expect([s.for.length, s.against.length]).toEqual([3, 3]); });
