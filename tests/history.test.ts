import { describe, expect, it } from 'vitest';
import { checkTitle, cleanCites, readingFrom } from '@/lib/history-shape';

const isCase = (id: string) => id === 'us-393-503';
const good = { cite: '393 U.S. 503', name: 'Tinker v. Des Moines', status: 'found', actual: 'Tinker, 393 U.S. 503 (1969)', caseId: 'us-393-503' };
describe('what history keeps', () => {
  it('keeps only the known parts of a result', () => expect(cleanCites([{ ...good, text: 'my private essay' }], isCase)).toEqual([good]));
  it('drops made-up results and links', () => {
    expect(cleanCites([{ ...good, status: 'great' }, { status: 'found' }, null, 'x'], isCase)).toEqual([]);
    expect(cleanCites([{ ...good, caseId: '../account' }], isCase)[0].caseId).toBeNull();
    expect(cleanCites('nope', isCase)).toEqual([]);
  });
  it('stops at 80', () => expect(cleanCites(Array(200).fill(good), isCase)).toHaveLength(80));
  it('names a check after its first case', () => {
    expect(checkTitle(cleanCites([good], isCase))).toBe('Tinker v. Des Moines');
    expect(checkTitle(cleanCites([good, good, good], isCase))).toBe('Tinker v. Des Moines and 2 more');
  });
  it('saves a reading without its text', () => {
    expect(readingFrom({ name: 'essay.pdf', words: 900, pages: 3, total: 1, cites: [good], text: 'private' } as object, isCase)).toEqual({ title: 'essay.pdf', data: { words: 900, pages: 3, total: 1, cites: [good] } });
    expect(readingFrom({ name: ' ', words: 5 }, isCase)).toBeNull();
    expect(readingFrom({ name: 'a.pdf', words: -5, pages: 'x' }, isCase)?.data).toEqual({ words: 0, pages: 0, total: 0, cites: [] });
  });
});
