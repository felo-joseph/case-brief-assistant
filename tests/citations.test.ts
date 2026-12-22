import { describe, expect, it } from 'vitest';
import { batches, compareNames, findCites, type FoundCite } from '@/lib/cite-parse';
import { checkAll, judge } from '@/lib/check';

const one = async (text: string) => { const f = findCites(text).cites; expect(f, text).toHaveLength(1); return (await checkAll(f))[0]; };
const cite = (o: Partial<FoundCite>): FoundCite => ({ raw: '1 F.3d 1', name: null, vol: 1, reporter: 'F.3d', page: 1, year: null, ...o });

describe('finding citations', () => {
  it('reads names, years and pin cites from ordinary sentences', () => {
    const { cites } = findCites('The Court agreed. See Tinker v. Des Moines Indep. Cmty. Sch. Dist., 393 U. S. 503, 506 (1969); but see Morse v. Frederick, 551 U.S. 393 (2007). In Roe v. Wade, 410 U.S. 113 (1973), the Court');
    expect(cites.map((c) => [c.name, c.raw, c.year])).toEqual([['Tinker v. Des Moines Indep. Cmty. Sch. Dist.', '393 U.S. 503', 1969], ['Morse v. Frederick', '551 U.S. 393', 2007], ['Roe v. Wade', '410 U.S. 113', 1973]]);
  });
  it('reads In re names, lower courts and curly quotes', () => {
    expect(findCites('In re Gault, 387 U.S. 1 (1967)').cites[0].name).toBe('In re Gault');
    expect(findCites('Varghese v. China Southern Airlines Co., Ltd., 925 F.3d 1339 (11th Cir. 2019)').cites[0]).toMatchObject({ reporter: 'F.3d', vol: 925, page: 1339, year: 2019, name: 'Varghese v. China Southern Airlines Co., Ltd.' });
    expect(findCites('Whole Woman’s Health v. Hellerstedt, 579 U.S. 582 (2016)').cites[0].name).toContain("Woman's");
  });
  it('sets statutes, articles and database numbers aside', () => {
    const r = findCites('42 U.S.C. § 1983; 13 Harv. L. Rev. 279; 2014 WL 5317797');
    expect(r.cites).toEqual([]);
    expect(r.others.map((o) => o.why).sort()).toEqual(['article', 'database', 'statute']);
  });
  it('is not fooled by short forms, page headings or lead-in words', () => {
    expect(findCites('964 F. 3d, at 189').cites).toEqual([]);
    expect(findCites('Relying on Tinker v. Des Moines, 393 U. S. 503').cites[0].name).toBe('Tinker v. Des Moines');
    expect(findCites('182 MAHANOY AREA SCHOOL DIST. v. B. L.\n\nSyllabus\n\n964 F. 3d 170, affirmed.').cites[0]).toMatchObject({ raw: '964 F.3d 170', name: null });
  });
  it('lists a repeated citation once', () => expect(findCites('410 U.S. 113. Roe v. Wade, 410 U.S. 113 (1973)').cites).toHaveLength(1));
  it('stays quick on hostile text', () => { const t = performance.now(); findCites('A v. '.repeat(8000) + 'Aa '.repeat(8000) + '1 U.S. 1'); expect(performance.now() - t).toBeLessThan(1500); });
});

describe('comparing names', () => {
  it.each([
    ['Brown v. Bd. of Educ.', 'Brown v. Board of Education', 'both'],
    ['NLRB v. Jones & Laughlin Steel', 'National Labor Relations Board v. Jones & Laughlin Steel Corp.', 'both'],
    ['INS v. Chadha', 'Immigration & Naturalization Service v. Chadha', 'both'],
    ['Tinker v. Des Moines', 'Tinker v. Des Moines Independent Community School District', 'both'],
    ['Wisniewski v. Board of Ed.', 'Wisniewski ex rel. Wisniewski v. Board of Education', 'both'],
    ['Smith v. Jones', 'Brown v. Board of Education', 'none'],
    ['Brown v. Texas', 'Brown v. Board of Education', 'one'],
    ['United States v. Lopez', 'United States v. Morrison', 'none'],
  ])('%s / %s is %s', (a, b, want) => expect(compareNames(a, b)).toBe(want));
});

describe('checking citations', () => {
  it.each([
    'Marbury v. Madison, 5 U.S. 137 (1803)', 'Brown v. Board of Education, 347 U.S. 483 (1954)', 'Miranda v. Arizona, 384 U.S. 436 (1966)', 'Gideon v. Wainwright, 372 U.S. 335 (1963)',
    'McCulloch v. Maryland, 17 U.S. 316 (1819)', 'Dred Scott v. Sandford, 60 U.S. 393 (1857)', 'Slaughter-House Cases, 83 U.S. 36 (1873)', 'Obergefell v. Hodges, 576 U.S. 644 (2015)',
    'Dobbs v. Jackson Women’s Health Org., 597 U.S. 215 (2022)', 'SFFA v. Harvard, 600 U.S. 181 (2023)', 'Loper Bright Enters. v. Raimondo, 603 U.S. 369 (2024)', 'Riley v. California, 573 U.S. 373 (2014)',
    'Bell Atl. Corp. v. Twombly, 550 U.S. 544 (2007)', 'NFIB v. Sebelius, 567 U.S. 519 (2012)', 'FCC v. Pacifica Found., 438 U.S. 726 (1978)', 'In re Gault, 387 U.S. 1 (1967)',
    'Kimble v. Marvel Entertainment, LLC, 576 U.S. 446 (2015)', 'Trump v. United States, 603 U.S. 593 (2024)', 'Erie R.R. v. Tompkins, 304 U.S. 64 (1938)', 'Katz v. United States, 389 U.S. 347 (1967)',
  ])('finds %s', async (t) => expect(await one(t)).toMatchObject({ status: 'found' }));

  it('warns that Roe was overruled', async () => expect((await one('Roe v. Wade, 410 U.S. 113 (1973)')).warning).toMatch(/overruled by Dobbs/));
  it('catches a real citation with an invented name', async () => { const r = await one('Smith v. Jones, 347 U.S. 483 (1954)'); expect(r.status).toBe('mismatch'); expect(r.actual?.name).toMatch(/Brown/); });
  it('catches a page in the middle of a case', async () => expect(await one('Roe v. Wade, 410 U.S. 120 (1973)')).toMatchObject({ status: 'mismatch', message: expect.stringContaining('begins at page 113') }));
  it('points out a wrong year', async () => expect((await one('Miranda v. Arizona, 384 U.S. 436 (1986)')).message).toContain('1966'));
  it('does not call a case missing when our copy has a gap', async () => expect(await one('Buckley v. Valeo, 424 U.S. 1 (1976)')).toMatchObject({ status: 'unchecked' }));
  it('does not guess about volumes that do not exist', async () => expect(await one('Smith v. Jones, 999 U.S. 12 (2031)')).toMatchObject({ status: 'unchecked' }));

  const vol = { rows: [{ page: 10, last: 20, year: 2000, name: 'Real v. Case', url: 'x' }, { page: 21, last: 30, year: 2000, name: 'Other v. Case', url: 'y' }], gaps: [[31, 99999]] as [number, number][] };
  it('covers every outcome for other courts', () => {
    expect(judge(cite({ page: 10, name: 'Real v. Case' }), vol).status).toBe('found');
    expect(judge(cite({ page: 10, name: 'Fake v. Person' }), vol).status).toBe('mismatch');
    expect(judge(cite({ page: 15, name: 'Fake v. Person' }), vol).status).toBe('mismatch');
    expect(judge(cite({ page: 5 }), vol).status).toBe('notfound');
    expect(judge(cite({ page: 500 }), vol).status).toBe('unchecked');
    expect(judge(cite({}), 'missing').status).toBe('unchecked');
    expect(judge(cite({}), 'error').status).toBe('unchecked');
  });
});

it('splits long lists into small requests without losing any', () => {
  const list = Array.from({ length: 90 }, (_, i) => cite({ vol: i % 3 ? 400 : i + 1, reporter: i % 3 ? 'U.S.' : 'F.3d' }));
  const b = batches(list);
  expect(b.flat()).toEqual(list);
  for (const p of b) { expect(p.length).toBeLessThanOrEqual(40); expect(new Set(p.filter((c) => c.reporter !== 'U.S.').map((c) => c.vol)).size).toBeLessThanOrEqual(6); }
});
