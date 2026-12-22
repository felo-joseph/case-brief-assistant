import type { Opinion } from './db';
import { plain } from './marks.mjs';

// What people can use before they sign up.
export const PREVIEW_CITES = 5;
export const PREVIEW_WORDS = 700;
/** Cases quoted in our samples stay open, so anyone can check those quotes. */
export const OPEN_CASES = new Set(['us-393-503', 'us-594-180', 'us-478-675', 'us-573-373']);

/** The start of the lead opinion, whole paragraphs only. Nothing else leaves the server. */
export function opening(id: string, all: Opinion[]): { ops: Opinion[]; locked: boolean } {
  if (OPEN_CASES.has(id)) return { ops: all, locked: false };
  const first = all[0];
  let n = 0;
  const paras = [];
  for (const p of first.paras) {
    if (n >= PREVIEW_WORDS) break;
    n += plain(p.text).split(/\s+/).length;
    paras.push(p);
  }
  if (all.length === 1 && paras.length === first.paras.length) return { ops: all, locked: false };
  const used = new Set(paras.flatMap((p) => [...p.text.matchAll(/\uE002([^\uE003]*)\uE003/g)].map((m) => m[1])));
  return { ops: [{ ...first, paras, notes: first.notes.filter((x) => used.has(x.label)) }], locked: true };
}
