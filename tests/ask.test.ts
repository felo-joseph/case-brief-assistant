import { expect, it } from 'vitest';
import { COMMON, READY, findReady } from '../lib/answers';
import { SEARCH_IN, SEARCH_MORE, general, shape, trusted } from '../lib/answer-shape';

it('every prepared answer rests on real, trusted sources', () => {
  for (const r of READY) {
    expect(r.sources.length, r.id).toBeGreaterThan(0);
    for (const s of r.sources) { expect(trusted(s.url), s.url).toBe(true); expect(s.quote.length).toBeGreaterThan(10); }
    for (const p of r.paras) { expect(p.refs.length, r.id).toBeGreaterThan(0); for (const n of p.refs) expect(r.sources[n]).toBeDefined(); }
    expect(findReady(r.q)?.id).toBe(r.id);
  }
});
it('lists half of them and still answers the rest', () => { expect(COMMON).toHaveLength(READY.length / 2); expect(findReady('What is habeas corpus?')?.id).toBe('habeas'); expect(COMMON.some((r) => r.id === 'habeas')).toBe(false); });
it('matches common wordings', () => {
  for (const [q, id] of [['what is a jury', 'jury'], ['how a bill becomes a law', 'bill'], ['How does a bill become law?', 'bill'], ['whats a grand jury', 'grand-jury'], ['define habeas corpus', 'habeas'], ['stare decisis meaning', 'precedent'], ['felony vs misdemeanor', 'felony'], ['what is hearsay', 'hearsay']]) expect(findReady(q)?.id, q).toBe(id);
});
it('does not pretend to answer something else', () => {
  for (const q of ['Can I record a phone call in Georgia?', 'What is a hung jury?', 'Can a jury ignore the law?', 'How long is the statute of limitations for fraud?', 'Is a felony expunged after ten years?', 'What is a contract?', 'why', '']) expect(findReady(q)?.id, q).toBeUndefined();
});
it('trusts only the listed sites', () => {
  for (const u of ['https://www.uscourts.gov/x', 'https://law.cornell.edu/wex']) expect(trusted(u)).toBe(true);
  for (const u of ['http://uscourts.gov', 'https://notuscourts.gov', 'https://uscourts.gov.evil.test', 'javascript:alert(1)', 'https://evil.test/uscourts.gov', 'https://uscourts.gov@evil.test', 'https://petitions.obamawhitehouse.archives.gov/petition/x', 'https://somemember.house.gov/news', 'https://www.supremecourt.gov/DocketPDF/25/25-1/1/brief.pdf']) expect(trusted(u), u).toBe(false);
});
it('cleans up formatting marks', () => {
  const r = shape([{ type: 'web_search_tool_result' }, { type: 'text', text: '* In *Riley v. California*, **yes**.', citations: [{ type: 'web_search_result_location', url: 'https://www.uscourts.gov/x', title: 'T', cited_text: 'held in *Riley*\n\nthat' }] }])!;
  expect(r.paras[0].text).toBe('In Riley v. California, yes.'); expect(r.sources[0].quote).toBe('held in Riley that');
});
it('gives no answer when nothing was searched or cited', () => {
  expect(shape([{ type: 'text', text: 'From memory.' }])).toBeNull();
  expect(shape([{ type: 'web_search_tool_result' }, { type: 'text', text: 'No links.' }])).toBeNull();
});
it('only searches sites it also trusts', () => { for (const d of [...SEARCH_IN, ...SEARCH_MORE]) expect(trusted(`https://${d.replace(/^\*\./, '')}/x`), d).toBe(true); });
it('answers without a source, but leaves out what nobody can check', () => {
  const r = general([{ type: 'text', text: 'Yes. Congress sets the number, and it has been nine since 1869. The U.S. Constitution does not say. See 28 U.S.C. \u00a7 1.\n\nMORE\n\nMarbury v. Madison set up judicial review. Madeup v. Invented agreed. See 410 U.S. 113. A 2021 bill did not pass.' }], ['Marbury v. Madison'])!;
  expect(r.sources).toEqual([]); expect(r.paras[0].text).toBe('Yes. Congress sets the number, and it has been nine since 1869. The U.S. Constitution does not say.');
  expect(r.more![0].text).toBe('Marbury v. Madison set up judicial review. A 2021 bill did not pass.');
  expect(general([{ type: 'text', text: 'See Madeup v. Invented.' }], [])).toBeNull(); expect(general([], [])).toBeNull();
});
