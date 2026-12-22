// Turns a Harvard Caselaw Access Project page into opinions with page markers.
import { pageMark, noteMark, pictureNote, plain } from '../../lib/marks.mjs';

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
  ).replace(/\s+/g, ' ')
    // The scanner often reads the small capitals in "Mr. Justice" as Me. or Mb.
    .replace(/\bM[eb]\. (?=(?:Chief )?Justice\b)/g, 'Mr. ').replace(/\bPee Curiam\b/g, 'Per Curiam').trim();
}

const block = /<(p|blockquote|h[1-6])\b([^>]*)>([\s\S]*?)<\/\1>/g;
const labels = (s) => [...s.matchAll(/\uE000([^\uE001]*)\uE001/g)].map((x) => +x[1]).filter(Number.isInteger);

export function parseCap(html, firstPage, last = Infinity) {
  const start = html.indexOf('<article');
  const parts = [...html.slice(start).matchAll(/<article\b[^>]*data-type="([^"]*)"[^>]*>([\s\S]*?)<\/article>/g)].map((m) => ({ type: TYPES[m[1]] ?? 'other', html: m[2] }));
  // In a few files the main opinion was left in the front matter.
  if (parts.length && !/majority|plurality/.test(parts[0].type)) {
    const head = html.slice(0, start);
    const from = [...head.matchAll(/<p\b[^>]*>/g)].find((m) => /^\W*M\w\.? (?:Chief )?Justice \w+ (?:announced|delivered)/.test(inline(head.slice(m.index, m.index + 900))))?.index;
    if (from) parts.unshift({ type: 'majority', html: head.slice(from), author: true });
  }
  let page = firstPage;
  const opinions = [];
  for (const part of parts) {
    const op = { type: part.type, author: '', paras: [], notes: [] };
    const body = part.html.replace(/<aside\b[^>]*data-label="([^"]*)"[^>]*>([\s\S]*?)<\/aside>/g, (_, label, inner) => {
      const text = [...inner.matchAll(block)].map((b) => inline(b[3])).filter(Boolean).join('\n');
      op.notes.push({ label, text: plain(text.replace(/\n/g, ' ')) });
      return '';
    });
    const blocks = [...body.matchAll(block)].map((b) => ({ b, t: inline(b[3]), picture: /<img\b/.test(b[3]) })).filter((x) => x.t || x.picture);
    // Words before the first page marker sit on the page just before it. The
    // running count can lag, because lawyers' arguments come in between.
    const firstMark = labels(blocks.map((x) => x.t).join(' ')).find((n) => n >= page && n <= last);
    if (firstMark && !/^\uE000/.test(blocks[0].t)) page = Math.max(page, firstMark - 1);
    for (const { b, t: raw, picture } of blocks) {
      // Drop markers that go backwards or fall outside the case.
      let now = page;
      const t = raw.replace(/\uE000([^\uE001]*)\uE001/g, (m, n) => { if (Number.isInteger(+n) && +n >= now && +n <= last) { now = +n; return m; } return ' '; }).replace(/ {2,}/g, ' ').trim();
      if (/class="author"/.test(b[2]) && !op.author) op.author = plain(t).replace(/[,.:]+$/, '');
      if (plain(t)) op.paras.push({ page: String(/^\uE000/.test(t) ? labels(t)[0] : page), text: t, ...(b[1] === 'blockquote' ? { quote: true } : {}) });
      else if (picture) {
        const prev = op.paras.at(-1);
        if (prev?.gap && prev.to >= now - 1) { prev.to = now; prev.text = pictureNote(+prev.page, now); } else op.paras.push({ page: String(now), to: now, gap: true, text: pictureNote(now) });
      }
      page = now;
    }
    if (part.author) op.author = plain(op.paras[0].text).match(/^.*?Justice \w+/)[0];
    for (const p of op.paras) delete p.to;
    if (op.paras.length) opinions.push(op);
  }
  return opinions;
}
