// Shared by the page and the server.
/** How much of a document one search reads: about 20,000 words. */
export const MAX_CHARS = 120_000;
export const MIN_CHARS = 200;
export const PER_DAY = 5;
export const SIDES = [
  { id: 'started', label: 'The side that started the case', hint: 'The plaintiff, or the prosecutor in a criminal case' },
  { id: 'defends', label: 'The side it was started against', hint: 'The defendant' },
  { id: 'author', label: 'The side this document argues for', hint: 'Pick this for a brief or a paper' },
] as const;
export type Side = (typeof SIDES)[number]['id'];
