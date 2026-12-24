// Highlights, underlines and comments. Shared by the browser, the server and the tests.
export const COLORS = { yellow: '#ffe27a', green: '#b9ecb4', blue: '#b5dcff', pink: '#ffc4dc' } as const;
export type Color = keyof typeof COLORS;
export type Style = Color | 'underline' | 'note';
export type Mark = { id: number; style: Style; quote: string; start: number; note: string; /** Made on a case brief, before marks moved to the opinion. */ brief?: boolean };
export const isColor = (s: string): s is Color => Object.hasOwn(COLORS, s);
export const STYLE_NAME: Record<Style, string> = { yellow: 'Yellow highlight', green: 'Green highlight', blue: 'Blue highlight', pink: 'Pink highlight', underline: 'Underline', note: 'Comment' };
export const MAX_QUOTE = 3000, MAX_NOTE = 3000;

/** Where the marked words are now. If the text around them moved, the closest copy of the same words wins. */
export function placeMark(text: string, m: Pick<Mark, 'quote' | 'start'>): number | null {
  if (text.startsWith(m.quote, m.start)) return m.start;
  let best: number | null = null;
  for (let i = text.indexOf(m.quote); i >= 0; i = text.indexOf(m.quote, i + 1)) if (best === null || Math.abs(i - m.start) < Math.abs(best - m.start)) best = i;
  return best;
}
/** Drops spaces at either end of what someone dragged over. */
export function trimPick(text: string, start: number, end: number): { start: number; quote: string } | null {
  const raw = text.slice(start, end), quote = raw.trim();
  return quote ? { start: start + raw.indexOf(quote), quote } : null;
}
export function cleanMark(b: Record<string, unknown>): Omit<Mark, 'id'> | null {
  const { style, quote, start, note = '' } = b;
  if (typeof style !== 'string' || !Object.hasOwn(STYLE_NAME, style) || typeof quote !== 'string' || !quote.trim() || quote.length > MAX_QUOTE || !Number.isSafeInteger(start) || (start as number) < 0 || (start as number) > 1e6 || typeof note !== 'string' || note.length > MAX_NOTE) return null;
  if (style === 'note' && !note.trim()) return null;
  return { style: style as Style, quote, start: start as number, note: note.trim() };
}
