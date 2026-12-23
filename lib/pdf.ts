// Reads PDF text inside the browser. The file is never uploaded.
export const MAX_PAGES = 150;
export const MAX_BYTES = 50 * 1024 * 1024;
export type PdfPage = { n: number; text: string; words: number };
export type PdfDoc = { pages: PdfPage[]; words: number; scanned: number[] };
/** Something we can explain in plain words. */
export class PdfProblem extends Error { plain = true; }

export const countWords = (s: string) => s.match(/[\p{L}\p{N}][\p{L}\p{N}'’\-]*/gu)?.length ?? 0;

type Item = { str?: string; hasEOL?: boolean; transform?: number[]; height?: number };
export function itemsToText(items: Item[]): string {
  let out = '';
  let y: number | null = null;
  let gap = 0;
  for (const it of items) {
    if (it.str === undefined || !it.transform) continue;
    const ny = it.transform[5];
    if (y !== null && Math.abs(ny - y) > 2 && it.str.trim()) {
      const drop = y - ny;
      const tall = Math.abs(it.transform[3]) || 10;
      const para = drop > Math.max(gap || 0, tall) * 1.45 || drop < -tall;
      if (!para && drop > 0) gap = gap ? Math.min(gap, drop) : drop;
      if (para) out = `${out.trimEnd()}\n\n`;
      else if (/[A-Za-z]-$/.test(out.trimEnd()) && /^[a-z]/.test(it.str)) out = out.trimEnd().slice(0, -1);
      else if (!/\s$/.test(out)) out += ' ';
    }
    out += it.str;
    if (it.str.trim()) y = ny;
  }
  return out.replace(/[ \t]+/g, ' ').replace(/ ?\n\n ?/g, '\n\n').trim();
}

export async function readPdf(data: Uint8Array, onPage?: (n: number, total: number) => void): Promise<PdfDoc> {
  if (data.byteLength > MAX_BYTES) throw new PdfProblem('That file is over 50 MB. Try splitting it first.');
  if (!new TextDecoder('latin1').decode(data.subarray(0, 1024)).includes('%PDF-')) throw new PdfProblem('That does not look like a PDF.');
  const { getDocumentProxy } = await import('unpdf');
  let pdf;
  try { pdf = await getDocumentProxy(data); } catch (e) {
    throw new PdfProblem((e as Error)?.name === 'PasswordException' ? 'That PDF has a password. Save a copy without one and try again.' : 'We could not open that PDF. It may be damaged.');
  }
  if (pdf.numPages > MAX_PAGES) throw new PdfProblem(`That PDF has ${pdf.numPages} pages. The limit is ${MAX_PAGES}, so pick the pages you were assigned.`);
  const pages: PdfPage[] = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);
    const text = itemsToText((await page.getTextContent()).items as Item[]);
    pages.push({ n, text, words: countWords(text) });
    page.cleanup();
    onPage?.(n, pdf.numPages);
  }
  return { pages, words: pages.reduce((a, p) => a + p.words, 0), scanned: pages.filter((p) => p.words < 8).map((p) => p.n) };
}
