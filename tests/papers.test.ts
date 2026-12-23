import { describe, expect, it } from 'vitest';
import { cut, storable, storableAll } from '../lib/clean-text';
import { findCites } from '../lib/cite-parse';
import { together } from '../lib/papers';

const paper = (name: string, text: string) => ({ name, ...findCites(text) });
describe('several papers in one check', () => {
  const all = together([paper('a.pdf', 'See 393 U.S. 503 (1969).'), paper('b.pdf', 'Tinker v. Des Moines, 393 U.S. 503 (1969). Roe v. Wade, 410 U.S. 113 (1973). 42 U.S.C. § 1983.')]);
  it('looks a shared citation up once and keeps the copy that has a name', () => { expect(all.cites.map((c) => c.raw)).toEqual(['393 U.S. 503', '410 U.S. 113']); expect(all.cites[0].name).toMatch(/Tinker/); });
  it('says which papers it is in', () => expect(all.where).toEqual({ '393 U.S. 503': ['a.pdf', 'b.pdf'], '410 U.S. 113': ['b.pdf'] }));
  it('keeps what is not a case apart', () => expect(all.others[0].why).toBe('statute'));
});
describe('text the database can store', () => {
  it('drops empty characters and half emojis, and keeps the rest', () => { expect(storable('a\u0000b')).toBe('ab'); expect(storable('ok \ud83d')).toBe('ok \ufffd'); expect(storableAll({ a: ['x\u0000', 1, null] })).toEqual({ a: ['x', 1, null] }); });
  it('never cuts an emoji in two', () => { expect(cut('ab😀', 3)).toBe('ab'); expect(cut('ab😀', 4)).toBe('ab😀'); });
});
