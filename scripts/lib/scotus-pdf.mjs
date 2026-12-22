// Reads the Supreme Court's official volume PDFs.
// In these files the joined letters "fi" and "fl" are both labelled as a plain
// "f". The glyph codes differ, so the right letters can be restored exactly.
import fs from 'node:fs';
import { getDocumentProxy, getResolvedPDFJS } from 'unpdf';
import { noteMark } from '../../lib/marks.mjs';

export async function openPdf(file) {
  const { OPS } = await getResolvedPDFJS();
  const pdf = await getDocumentProxy(new Uint8Array(fs.readFileSync(file)));
  return { pdf, OPS };
}

const FI = 0xe06c;
const FL = 0xe06d;

export async function readPage({ pdf, OPS }, n) {
  const page = await pdf.getPage(n);
  const [ops, content] = await Promise.all([page.getOperatorList(), page.getTextContent()]);
  const glyphs = [];
  const plainF = {};
  let font = '';
  ops.fnArray.forEach((fn, i) => {
    if (fn === OPS.setFont) font = ops.argsArray[i][0];
    if (fn !== OPS.showText) return;
    for (const g of ops.argsArray[i][0]) {
      if (!g || typeof g !== 'object' || !g.unicode.trim()) continue;
      glyphs.push({ u: g.unicode, c: g.fontChar.codePointAt(0), w: g.width, font });
      if (g.unicode === 'f') plainF[font] = Math.min(plainF[font] ?? 1e9, g.width);
    }
  });
  let gi = 0;
  let misaligned = 0;
  const fix = (s) => {
    let out = '';
    for (let i = 0; i < s.length; ) {
      if (!s[i].trim()) { out += s[i++]; continue; }
      const g = glyphs[gi];
      if (!g || !s.startsWith(g.u, i)) { misaligned++; out += s[i++]; continue; }
      gi++;
      i += g.u.length;
      if (g.u === 'f' && g.c === FI) out += 'fi';
      else if (g.u === 'f' && g.c === FL) out += 'fl';
      else out += g.u;
    }
    return out;
  };
  const lines = [];
  let y = null;
  let line = null;
  for (const it of content.items) {
    if (it.str === undefined) continue;
    const text = fix(it.str);
    const ny = it.transform[5];
    const size = Math.hypot(it.transform[2], it.transform[3]);
    // Raised note numbers sit slightly above the line in much smaller type.
    const raised = size < 7.4 && /^\s*(\d{1,3}|[*†‡])\s*$/.test(text);
    if (raised) {
      if (line && line.size > 0 && ny - y > 0 && ny - y < 7) { line.text += noteMark(text.trim()); continue; }
      line = { text: noteMark(text.trim()), y: ny, x: it.transform[4], size: 0 };
      lines.push(line);
      y = ny;
      continue;
    }
    if (line && size < 7.4 && !text.trim()) { line.text += ' '; continue; }
    if (line && line.size === 0 && Math.abs(ny - y) < 7) y = ny;
    if (y === null || Math.abs(ny - y) > 2.5) {
      line = { text: '', y: ny, x: it.transform[4], size: 0 };
      lines.push(line);
      y = ny;
    }
    line.text += text;
    if (it.str.trim()) line.size = Math.max(line.size, size);
  }
  page.cleanup();
  return { lines: lines.filter((l) => l.text.trim()), misaligned, glyphs: glyphs.length };
}
