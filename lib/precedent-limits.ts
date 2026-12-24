// Shared by the page and the server.
export const MIN_CHARS = 200;
export const SIDES = [
  { id: 'started', label: 'The side that started the case', hint: 'The plaintiff, or the prosecutor in a criminal case' },
  { id: 'defends', label: 'The side it was started against', hint: 'The defendant' },
  { id: 'author', label: 'The side this document argues for', hint: 'Pick this for a brief or a paper' },
] as const;
export type Side = (typeof SIDES)[number]['id'];
/** How much of what someone added the judge reads. About 20,000 words. The facts come from all of it. */
export const JUDGE_CHARS = 120_000;
