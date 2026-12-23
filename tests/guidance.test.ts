import { expect, it } from 'vitest';
import { STATES, isPlace } from '../lib/guidance-limits';
import { cleanTopic, isGuide, namesLaw, shapeGuide } from '../lib/guidance-shape';
import { SAMPLE_GUIDE } from '../lib/guidance-sample';
import { okSite, sitesFor } from '../lib/guidance-sites';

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
