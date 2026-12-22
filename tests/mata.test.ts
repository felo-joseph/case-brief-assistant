import { expect, it } from 'vitest';
import { findCites } from '@/lib/cite-parse';
import { checkAll } from '@/lib/check';

// The invented cases from Mata v. Avianca. This one reads Harvard's live files.
const FAKES = [
  'Varghese v. China Southern Airlines Co., Ltd., 925 F.3d 1339 (11th Cir. 2019)',
  'Miller v. United Airlines, Inc., 174 F.3d 366 (2d Cir. 1999)',
  'Petersen v. Iran Air, 905 F. Supp. 2d 121 (D.D.C. 2012)',
];
it('never marks the Mata v. Avianca inventions as found', { timeout: 60_000 }, async () => {
  const r = await checkAll(findCites(FAKES.join('; ')).cites);
  console.log(r.map((x) => `${x.name}: ${x.status} | ${x.actual?.name ?? x.message}`).join('\n'));
  expect(r).toHaveLength(3);
  for (const x of r) expect(x.status).not.toBe('found');
});
it('finds a real lower court case', { timeout: 60_000 }, async () => {
  const [r] = await checkAll(findCites('Wyler v. Korean Air Lines Co., Ltd., 928 F.2d 1167 (D.C. Cir. 1991)').cites);
  expect(r.status).toBe('found');
});
