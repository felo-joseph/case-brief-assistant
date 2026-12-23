// The database cannot store an empty character or half of an emoji. Both turn up in copied text and PDFs,
// and when a long line is cut in the middle of an emoji. They are taken out before anything is saved.
export const storable = (s: string) => s.replaceAll('\u0000', '').toWellFormed();
export const cut = (s: string, max: number) => { const t = s.slice(0, max); return /[\ud800-\udbff]$/.test(t) ? t.slice(0, -1) : t; };
export const storableAll = <T>(v: T): T => JSON.parse(JSON.stringify(v), (_, x) => (typeof x === 'string' ? storable(x) : x));
