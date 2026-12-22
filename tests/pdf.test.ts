import { describe, expect, it } from 'vitest';
import { countWords, itemsToText, readPdf } from '@/lib/pdf';

// Builds a small real PDF so the tests need no outside files.
function pdf(pages: string[][]) {
  const objs: string[] = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  for (const [i, lines] of pages.entries()) {
    const s = `BT /F1 12 Tf 72 720 Td ${lines.map((l) => (l ? `(${l.replace(/[()\\]/g, '\\$&')}) Tj 0 -14 Td` : '0 -16 Td')).join(' ')} ET`;
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`, `<< /Length ${s.length} >>\nstream\n${s}\nendstream`);
  }
  let out = '%PDF-1.4\n';
  const at = objs.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((a) => `${String(a).padStart(10, '0')} 00000 n \n`).join('')}trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new TextEncoder().encode(out);
}
describe('reading PDFs', () => {
  it('reads text, joins split words, keeps paragraphs and counts words', async () => {
    const d = await readPdf(pdf([['The court held that jurisdic-', 'tion was proper.', '', 'A second paragraph.'], ['Only five words on here.']]));
    expect(d.pages[0].text).toBe('The court held that jurisdiction was proper.\n\nA second paragraph.');
    expect(d.pages[0].words).toBe(10);
    expect(d.words).toBe(15);
  });
  it('notices pages with no text', async () => expect((await readPdf(pdf([['One two three four five six seven eight nine.'], []]))).scanned).toEqual([2]));
  it('refuses long, broken and non-PDF files in plain words', async () => {
    await expect(readPdf(pdf(Array.from({ length: 151 }, () => ['x'])))).rejects.toThrow(/151 pages/);
    await expect(readPdf(new TextEncoder().encode('hello'))).rejects.toThrow(/does not look like a PDF/);
    await expect(readPdf(new TextEncoder().encode('%PDF-1.4 broken'))).rejects.toThrow(/could not open/);
  });
  it('counts words the way a person would', () => { expect(countWords("The plaintiff's well-known claim, § 1983.")).toBe(5); expect(itemsToText([])).toBe(''); });
});
