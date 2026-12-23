import { expect, it } from 'vitest';
import { cleanMark, placeMark, trimPick } from '@/lib/annotations';
const text = 'The school lost. The student won. The school lost.';
it('finds the marked words again, even if the text around them moved', () => {
  expect(placeMark(text, { quote: 'student won', start: 21 })).toBe(21); expect(placeMark(text, { quote: 'student won', start: 3 })).toBe(21);
  expect(placeMark(text, { quote: 'school lost', start: 40 })).toBe(38); expect(placeMark(text, { quote: 'school lost', start: 0 })).toBe(4); expect(placeMark(text, { quote: 'judge', start: 0 })).toBeNull();
});
it('trims loose spaces off a selection', () => { expect(trimPick(text, 16, 34)).toEqual({ start: 17, quote: 'The student won.' }); expect(trimPick(text, 16, 17)).toBeNull(); });
it('accepts only marks it knows how to show', () => {
  const ok = { style: 'yellow', quote: 'won', start: 5, note: ' hi ' }; expect(cleanMark(ok)).toEqual({ ...ok, note: 'hi' });
  for (const bad of [{ style: 'red' }, { style: 'toString' }, { quote: ' ' }, { quote: 'x'.repeat(3001) }, { start: -1 }, { start: '5' }, { note: 5 }, { style: 'note', note: ' ' }]) expect(cleanMark({ ...ok, ...bad }), JSON.stringify(bad)).toBeNull();
});
