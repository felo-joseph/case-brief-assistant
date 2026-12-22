// Case text carries two invisible markers, so page numbers and footnote numbers
// can be shown without ever becoming part of a quote.
export const PAGE_OPEN = '\uE000';
export const PAGE_CLOSE = '\uE001';
export const NOTE_OPEN = '\uE002';
export const NOTE_CLOSE = '\uE003';
export const pageMark = (n) => `${PAGE_OPEN}${n}${PAGE_CLOSE}`;
export const noteMark = (n) => `${NOTE_OPEN}${n}${NOTE_CLOSE}`;
export const plain = (s) =>
  s.replace(/\uE000[^\uE001]*\uE001|\uE002[^\uE003]*\uE003/g, '').replace(/[ \t]+/g, ' ').trim();
