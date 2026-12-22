import fs from 'node:fs';
import { expect, it } from 'vitest';
it('keeps em dashes out of our own words', () => {
  const files = ['app', 'components', 'lib'].flatMap((d) => fs.readdirSync(d, { recursive: true }).map((f) => `${d}/${f}`)).filter((f) => /\.tsx?$/.test(f));
  const bad = files.flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').map((l, i) => [f, i + 1, l] as const)).filter(([, , l]) => l.includes('—') && !l.includes('us-573-373'));
  expect(bad).toEqual([]);
});
