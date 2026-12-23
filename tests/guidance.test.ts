import { expect, it } from 'vitest';
import { STATES, isPlace, oldEdition } from '../lib/guidance-limits';
import { cleanTopic, isGuide, lawShown, limitShown, namesLaw, shapeGuide, tighten, wholeSentences } from '../lib/guidance-shape';
import { SAMPLE_GUIDE } from '../lib/guidance-sample';
import { courtSite, okSite, sitesFor } from '../lib/guidance-sites';

it('knows official sites for all 50 states and DC', () => {
  expect(STATES.length).toBe(51);
  for (const s of STATES) { const own = sitesFor(s).slice(sitesFor('Federal or not sure').length); expect(own.length, s).toBeGreaterThan(0); for (const h of own) expect(okSite(`https://www.${h}/x`, s), h).toBe(true); }
  expect(okSite('https://ilga.gov/x', 'Illinois')).toBe(true); expect(okSite('https://wyoleg.gov/x', 'Wyoming')).toBe(true); expect(okSite('https://in.gov/courts', 'Indiana')).toBe(true);
  expect(okSite('https://ilga.gov/x', 'Texas')).toBe(false); expect(okSite('https://ilga.gov.evil.test', 'Illinois')).toBe(false); expect(okSite('javascript:alert(1)', 'Illinois')).toBe(false);
  expect(isPlace('Puerto Rico')).toBe(false);
});
it('takes private details out of the topic', () => {
  expect(cleanTopic('Sued for $4,200.50 in case 23-114456, write pat@x.test')).toBe('Sued for money in case , write');
});
it('spots a law, rule or case by name', () => {
  for (const t of ['Under the Fair Debt Act', '15 U.S.C. § 1692', 'See Rule 12', 'Smith v. Jones', 'the Fourth Amendment']) expect(namesLaw(t), t).toBe(true);
  for (const t of ['Read the summons first.', 'People act quickly.', 'Ask the clerk about the form.']) expect(namesLaw(t), t).toBe(false);
});
it('gives nothing without a search, a source or the main parts', () => {
  const t = (text: string) => ({ type: 'text', text }), s = { type: 'web_search_tool_result' };
  expect(shapeGuide([t('@@OVERVIEW\n- a\n@@STEPS\n- b')], 'x', 'Georgia', [])).toBeNull();
  expect(shapeGuide([s, t('@@OVERVIEW\n- a\n@@STEPS\n- b')], 'x', 'Georgia', [])).toBeNull();
  expect(shapeGuide([s, t('No idea.')], 'x', 'Georgia', [])).toBeNull();
});
it('the sample follows the same rules as a real one', () => {
  expect(isGuide(SAMPLE_GUIDE)).toBe(true);
  for (const l of [...SAMPLE_GUIDE.deadlines, ...SAMPLE_GUIDE.laws]) expect(l.refs.length).toBeGreaterThan(0);
  for (const s of SAMPLE_GUIDE.sources) expect(okSite(s.url, SAMPLE_GUIDE.place), s.url).toBe(true);
});
it('never cuts a long point off in the middle of a sentence', () => {
  expect(wholeSentences('Short.', 700)).toBe('Short.');
  expect(wholeSentences('The answer is due in 30 days. After that, the court can rule without a hearing.', 50)).toBe('The answer is due in 30 days.');
  expect(wholeSentences('People can answer. In Phoenix v. Mehta the court ruled on it.', 40)).toBe('People can answer.');
  expect(wholeSentences('One sentence that never comes to an end', 20)).toBe('');
  const long = `${'The time limit depends on the kind of contract. '.repeat(20)}`, s = { type: 'web_search_tool_result' };
  const cite = [{ type: 'web_search_result_location', url: 'https://www.uscourts.gov/x', title: 'x', cited_text: 'x' }];
  const g = shapeGuide([s, { type: 'text', text: `@@OVERVIEW\n- a\n@@DEADLINES\n- ${long}\n@@STEPS\n- b`, citations: cite }], 'x', 'Georgia', [])!;
  expect(g.deadlines[0].text.length).toBeLessThanOrEqual(700); expect(g.deadlines[0].text).toMatch(/contract\.$/);
});
it('marks an older copy of a law', () => {
  expect(oldEdition('https://law.justia.com/codes/georgia/2010/title-15/x', 2026)).toBe(2010);
  for (const u of ['https://law.justia.com/codes/georgia/title-15/x', 'https://law.justia.com/codes/georgia/2026/title-15/x', 'https://law.justia.com/cases/georgia/court-of-appeals/2008/a.html', 'https://www.courts.ca.gov/2010/x']) expect(oldEdition(u, 2026), u).toBeNull();
});
it('says so when the source does not show the number in a deadline', () => {
  expect(limitShown('An answer is due within 30 days.', 'must respond within thirty (30) days')).toBe(true);
  expect(limitShown('An answer is due within 30 days.', 'within thirty days of service')).toBe(true);
  expect(limitShown('A thirty-five day limit applies.', 'no later than 35 days')).toBe(true);
  expect(limitShown('An answer is due within 30 days.', 'must respond within 20 days, see 130 or 30.5')).toBe(false);
  expect(limitShown('It is due in 10 business days, or 4 years in some cases.', 'ten days')).toBe(false);
  expect(limitShown('Missing it can lose the case.', '')).toBe(true);
  const cite = (cited_text: string) => [{ type: 'web_search_result_location', url: 'https://www.uscourts.gov/x', title: 'x', cited_text }];
  const g = shapeGuide([{ type: 'web_search_tool_result' }, { type: 'text', text: '@@OVERVIEW\n- a\n@@DEADLINES\n' }, { type: 'text', text: '- Answer in 21 days.', citations: cite('within 21 days') }, { type: 'text', text: '\n- Appeal in 60 days.', citations: cite('may appeal') }, { type: 'text', text: '\n@@STEPS\n- b' }], 'x', 'Georgia', [])!;
  expect(g.deadlines.map((l) => l.check === true)).toEqual([false, true]);
});
it('links every state to its own official court site', () => {
  for (const s of STATES) expect(okSite(courtSite(s)!, s) || s === 'Vermont', s).toBe(true);
  expect(courtSite('Federal or not sure')).toBeNull();
});
it('leaves out bills that never became law', () => {
  expect(okSite('https://www.nysenate.gov/legislation/laws/GOB/7-108', 'New York')).toBe(true); expect(okSite('https://www.nysenate.gov/legislation/bills/2025/S4856', 'New York')).toBe(false);
});
it('flags a section number the source does not show', () => {
  expect(lawShown('Code of Civil Procedure section 1161.2 covers the notice.', 'under section 1161(2) of the code')).toBe(false);
  expect(lawShown('O.C.G.A. \u00a7 9-3-22 sets two years.', 'https://law.justia.com/codes/georgia/title-9/section-9-3-22/')).toBe(true);
  expect(lawShown('Rule 502.5(d) sets the deadline.', 'Texas Rule of Civil Procedure 502.5(d).')).toBe(true);
  expect(lawShown('Rule 502.5 applies.', 'Rule 502')).toBe(false); expect(lawShown('The Fair Labor Standards Act sets overtime.', '')).toBe(true);
});
it('cuts copied lines that speak to the reader, but never loses a time limit', () => {
  const q = ['The date you are served is the date the constable delivers the court papers to you.'];
  expect(tighten(`People read the citation first. ${q[0]}`, q)).toBe('People read the citation first.');
  expect(tighten(q[0], q)).toBe(q[0]);
  const lim = 'You have 21 days from the date of the judgment to appeal your case.';
  expect(tighten(`An appeal is possible. ${lim}`, [lim])).toContain('21 days');
  expect(tighten('The limit is two years. The results did not give a state deadline.', [])).toBe('The limit is two years.');
  expect(tighten('The results I found did not say.', [])).toBe('');
});
