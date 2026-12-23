import { describe, expect, it } from 'vitest';
import { checkTitle, cleanCites } from '@/lib/history-shape';

const isCase = (id: string) => id === 'us-393-503';
const good = { cite: '393 U.S. 503', name: 'Tinker v. Des Moines', status: 'found', actual: 'Tinker, 393 U.S. 503 (1969)', caseId: 'us-393-503' };
describe('what history keeps', () => {
  it('keeps only the known parts of a result', () => expect(cleanCites([{ ...good, text: 'my private essay' }], isCase)).toEqual([good]));
  it('drops made-up results and links', () => {
    expect(cleanCites([{ ...good, status: 'great' }, { status: 'found' }, null, 'x'], isCase)).toEqual([]);
    expect(cleanCites([{ ...good, caseId: '../account' }], isCase)[0].caseId).toBeNull();
    expect(cleanCites('nope', isCase)).toEqual([]);
  });
  it('stops at 200', () => expect(cleanCites(Array(500).fill(good), isCase)).toHaveLength(200));
  it('names a check after its first case', () => {
    expect(checkTitle(cleanCites([good], isCase))).toBe('Tinker v. Des Moines');
    expect(checkTitle(cleanCites([good, good, good], isCase))).toBe('Tinker v. Des Moines and 2 more');
  });

});
