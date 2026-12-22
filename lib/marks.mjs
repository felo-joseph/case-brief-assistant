// Case text carries two invisible markers, so page numbers and footnote numbers
// can be shown without ever becoming part of a quote.
export const PAGE_OPEN = '\uE000';
export const PAGE_CLOSE = '\uE001';
export const NOTE_OPEN = '\uE002';
export const NOTE_CLOSE = '\uE003';
export const pageMark = (n) => `${PAGE_OPEN}${n}${PAGE_CLOSE}`;
export const noteMark = (n) => `${NOTE_OPEN}${n}${NOTE_CLOSE}`;
/** Said out loud wherever a page of the book is only a picture. */
export const pictureNote = (a, b = a) => (a === b ? `Page ${a} of the book has a chart, map or picture here that we cannot show. See it in the original.` : `Pages ${a} to ${b} of the book have charts, maps or pictures here that we cannot show. See them in the original.`);
export const plain = (s) =>
  s.replace(/\uE000[^\uE001]*\uE001|\uE002[^\uE003]*\uE003/g, '').replace(/[ \t]+/g, ' ').trim();
