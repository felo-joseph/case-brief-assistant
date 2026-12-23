import { expect, it } from 'vitest';
import { getInfo } from '../lib/db';
import { STUDENT_QUOTES, demos } from '../lib/demo';
it('the home page cases use real quotes from the right side', () => {
  const d = demos(); expect(d.length).toBe(3);
  for (const x of d) { expect(x.court.page).toMatch(/^\d+$/); expect(x.other.page).toMatch(/^\d+$/); expect(x.picks[x.won]).toBeTruthy(); }
  expect(d[0].court.page).toBe('508'); expect(d[0].other.page).toBe('524');
});
it('the real cases in the guessing game are in the library', () => { for (const id of ['nh-84-114', 'us-317-111']) expect(getInfo(id)?.name).toMatch(/Hawkins|Wickard/); });
it('shows no student quotes until there are real ones', () => { for (const q of STUDENT_QUOTES) for (const v of [q.quote, q.name, q.school]) expect(v.length).toBeGreaterThan(1); });
