// Turns a Harvard Caselaw Access Project page into opinions with page markers.
import { pageMark, noteMark, plain } from '../../lib/marks.mjs';

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
export const decode = (s) =>
  s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) =>
    e[0] === '#'
      ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1))
      : (ENT[e] ?? m));

const TYPES = { majority: 'majority', unanimous: 'majority', plurality: 'plurality', dissent: 'dissent', concurrence: 'concurrence', 'concurring-in-part-and-dissenting-in-part': 'mixed' };

function inline(html) {
  return decode(
    html
      .replace(/<a\b[^>]*data-label="([^"]*)"[^>]*class="page-label"[^>]*>[\s\S]*?<\/a>/g, (_, n) => pageMark(n))
      .replace(/<a\b[^>]*class="footnotemark"[^>]*>([\s\S]*?)<\/a>/g, (_, t) => noteMark(t.replace(/<[^>]+>/g, '').trim()))
      .replace(/<[^>]+>/g, ''),
  ).replace(/\s+/g, ' ').trim();
}

const block = /<(p|blockquote|h[1-6])\b([^>]*)>([\s\S]*?)<\/\1>/g;
const lastPage = (s) => [...s.matchAll(/\uE000([^\uE001]*)\uE001/g)].at(-1)?.[1];

export function parseCap(html, firstPage) {
  let page = String(firstPage);
  const start = html.indexOf('<article');
  page = [...html.slice(0, start).matchAll(/data-label="(\d+)"[^>]*class="page-label"/g)].at(-1)?.[1] ?? page;
  const opinions = [];
  for (const m of html.slice(start).matchAll(/<article\b[^>]*data-type="([^"]*)"[^>]*>([\s\S]*?)<\/article>/g)) {
    const op = { type: TYPES[m[1]] ?? 'other', author: '', paras: [], notes: [] };
    const body = m[2].replace(/<aside\b[^>]*data-label="([^"]*)"[^>]*>([\s\S]*?)<\/aside>/g, (_, label, inner) => {
      const text = [...inner.matchAll(block)].map((b) => inline(b[3])).filter(Boolean).join('\n');
      const pages = [...text.matchAll(/\uE000([^\uE001]*)\uE001/g)].map((x) => pageMark(x[1])).join('');
      op.notes.push({ label, text: plain(text.replace(/\n/g, ' ')) });
      return pages ? `<p>${pages}</p>` : '';
    });
    for (const b of body.matchAll(block)) {
      const t = inline(b[3]);
      if (!t) continue;
      if (/class="author"/.test(b[2]) && !op.author) op.author = plain(t).replace(/[,.:]+$/, '');
      const text = plain(t);
      if (text) op.paras.push({ page, text: t, ...(b[1] === 'blockquote' ? { quote: true } : {}) });
      page = lastPage(t) ?? page;
    }
    if (op.paras.length) opinions.push(op);
  }
  return opinions;
}
