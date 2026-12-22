// Turns pages of the Supreme Court's own PDFs into opinions with page markers.
import { readPage } from './scotus-pdf.mjs';
import { pageMark, pictureNote } from '../../lib/marks.mjs';

const HEADER_NO = /^(?:(\d{1,4})\s+\S.*|(?:Cite as:.*?\(\d{4}\)\s*(\d{1,4}))|(\d{1,4})\s*Cite as:.*|OCTOBER TERM.*?(\d{1,4}))$/;
export function headerPage(line) {
  const m = line?.trim().match(HEADER_NO);
  return m ? +(m[1] ?? m[2] ?? m[3] ?? m[4]) : null;
}
export const pageLines = async (doc, n) => {
  const r = await readPage(doc, n);
  return { ...r, lines: r.lines.filter((l) => l.size < 15 || !/Page Proof/.test(l.text)) };
};

const NOTE = /^(?:\uE002([^\uE003]+)\uE003|([*†‡]))\s*(\S.*)$/;
const START = /^(?:(Chief )?Justice ([A-Z][\w’'-]+)|Per Curiam)\b/i;

export function labelInfo(label) {
  const l = label.replace(/^Appendix[^,]*?\bto\s+/i, '');
  if (/^per curiam/i.test(l)) return { type: 'majority', author: 'Per Curiam' };
  if (/^opinion of the court/i.test(l)) return { type: 'majority', author: '' };
  const of = l.match(/^opinion of ([A-Z][\w’'-]+)/i);
  if (of) return { type: 'mixed', author: `${/C\. J\./.test(l) ? 'Chief ' : ''}Justice ${of[1]}`, key: of[1] };
  const joint = l.match(/^([A-Z][\w’'-]+(?:, [A-Z][\w’'-]+)*,? and [A-Z][\w’'-]+), JJ\., (.+)$/);
  if (joint) {
    const names = joint[1].split(/,? and |, /);
    const type = /dissent/i.test(joint[2]) ? (/concurr/i.test(joint[2]) ? 'mixed' : 'dissent') : 'concurrence';
    return { type, author: 'Justices ' + names.slice(0, -1).join(', ') + ' and ' + names.at(-1), key: names[0] };
  }
  const m = l.match(/^([A-Z][\w’'-]+), (C\. )?J+\., (.+)$/);
  if (!m) return null;
  const type = /concurring.*dissenting|dissenting.*concurring/i.test(m[3]) ? 'mixed' : /dissent/i.test(m[3]) ? 'dissent' : /concurr/i.test(m[3]) ? 'concurrence' : 'other';
  return { type, author: `${m[2] ? 'Chief Justice' : 'Justice'} ${m[1]}`, key: m[1] };
}

const PLAIN_LABEL = /^(Syllabus|Counsel|Appendix|Statement|Decree|Order)\b/i;
const isLabel = (l) => PLAIN_LABEL.test(l) || !!labelInfo(l);
const mode = (xs) => { const c = {}; let b; for (const x of xs) { c[x] = (c[x] ?? 0) + 1; if (b === undefined || c[x] > c[b]) b = x; } return +b; };

export async function parseOpinions(doc, firstPdfPage, usStart) {
  const pages = [];
  for (let n = firstPdfPage; n <= doc.pdf.numPages; n++) {
    const p = await pageLines(doc, n);
    const want = usStart + pages.length;
    let us = headerPage(p.lines[0]?.text) ?? (n === firstPdfPage ? usStart : null);
    if (us === null && n < doc.pdf.numPages) {
      const after = headerPage((await pageLines(doc, n + 1)).lines[0]?.text);
      if (after === want) continue; // a picture page that the book does not count
      if (after === want + 1) {
        us = want;
        if (/^\d{1,4}$/.test(p.lines[0]?.text.trim())) p.lines.shift(); // the number sits on its own line
      }
    }
    if (us !== want) break;
    if (pages.length && /OCTOBER TERM/.test(p.lines[0].text)) break;
    // Long case names wrap, which pushes the section label down a line.
    let at = 1;
    while (at < 4 && p.lines[at] && !isLabel(p.lines[at].text.trim())) at++;
    if (at === 4 || !p.lines[at]) at = 1;
    pages.push({ us, label: pages.length ? p.lines[at]?.text.trim() ?? '' : 'Syllabus', lines: p.lines.slice(at + 1), misaligned: p.misaligned });
  }
  const words = new Set();
  const hyphened = new Set();
  for (const p of pages) for (const l of p.lines) {
    for (const w of l.text.slice(0, -1).matchAll(/[A-Za-z]+(?:-[A-Za-z]+)*/g)) (w[0].includes('-') ? hyphened : words).add(w[0].toLowerCase());
  }
  const join = (a, b) => {
    if (!a) return b;
    if (!/[A-Za-z]-$/.test(a)) return /[—–]$/.test(a) ? a + b : `${a} ${b}`;
    const left = a.match(/([A-Za-z]+(?:-[A-Za-z]+)*)-$/)[1];
    const right = b.match(/^[A-Za-z]+/)?.[0] ?? '';
    const tail = left.split('-').at(-1);
    if (hyphened.has(`${left}-${right}`.toLowerCase()) && !words.has((tail + right).toLowerCase())) return a + b;
    return a.slice(0, -1) + b;
  };

  const opinions = [];
  let op = null;
  let label = null;
  let noteOpen = false;
  const begin = (info) => { op = { type: info.type, author: info.author, paras: [], notes: [] }; opinions.push(op); noteOpen = false; };
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const info = labelInfo(p.label);
    const next = pages[i + 1] ? labelInfo(pages[i + 1].label) : null;
    const body = p.lines.filter((l) => l.size > 9.6);
    const margin = mode(body.map((l) => Math.round(l.x)));
    // Notes sit at the foot of the page in smaller type.
    let cut = p.lines.length;
    while (cut > 0 && p.lines[cut - 1].size <= 9.6) cut--;
    const tail = p.lines.slice(cut);
    let noteAt = tail.findIndex((l) => NOTE.test(l.text) && l.x > margin + 4);
    if (noteOpen && tail.length) noteAt = 0;
    const main = noteAt < 0 ? p.lines : p.lines.slice(0, cut + noteAt);
    const notes = noteAt < 0 ? [] : tail.slice(noteAt);
    if (op && !main.some((l) => l.text.trim()) && !notes.length) {
      const prev = op.paras.at(-1);
      if (prev?.gap && prev.to === p.us - 1) { prev.to = p.us; prev.text = pictureNote(+prev.page, p.us); }
      else op.paras.push({ page: String(p.us), to: p.us, gap: true, text: pictureNote(p.us) });
      continue;
    }
    let mark = true;
    for (const [k, l] of main.entries()) {
      const text = l.text.trim();
      const s = l.size > 9.6 && text.match(START);
      if (s) {
        const who = s[2]?.toLowerCase();
        const cand = [info, next].find((c) => c && c !== label?.info && (c.key ? c.key.toLowerCase() === who : true) && !(label && label.key === JSON.stringify(c)));
        const opens = who ? /(delivered the opinion|announced the judgment|concurring|dissenting|with whom|join)/i.test([text, main[k + 1]?.text, main[k + 2]?.text].join(' ')) : true;
        if (cand && opens && (!label || label.key !== JSON.stringify(cand))) {
          label = { key: JSON.stringify(cand), info: cand };
          begin(cand.author ? cand : { ...cand, author: s[2] ? `${s[1] ? 'Chief ' : ''}Justice ${s[2]}` : 'Per Curiam' });
          const opening = [text, main[k + 1]?.text, main[k + 2]?.text].join(' ');
          // Only some parts of a lead opinion like this speak for the Court.
          if (/announced the judgment|opinion of the Court (with respect to|as to|except|in part)/i.test(opening)) op.type = 'plurality';
          else if (/delivered the opinion of the Court/i.test(opening)) op.type = 'majority';
        }
      }
      if (!op) continue;
      const small = l.size <= 9.6;
      const prev = op.paras.at(-1);
      const indent = l.x - margin;
      const centered = indent > 40 && text.length < 60 && !small;
      const fresh = !prev || prev.gap || centered || prev.centered || (small !== !!prev.quote) || (!small ? indent > 6 : indent > (prev.lastIndent ?? indent) + 5 || /^“/.test(text) && prev.done);
      const m = mark ? pageMark(p.us) : '';
      if (fresh) op.paras.push({ page: String(p.us), text: m + text, ...(small ? { quote: true } : {}), ...(centered ? { centered: true } : {}) });
      else prev.text = m ? join(prev.text, '').replace(/ $/, '') && joinMarked(prev.text, m, text, join) : join(prev.text, text);
      op.paras.at(-1).lastIndent = indent;
      mark = false;
    }
    if (op) for (const l of notes) {
      const text = l.text.trim();
      const m = text.match(NOTE);
      if (m && l.x > margin + 4) op.notes.push({ label: m[1] ?? m[2], text: m[3] });
      else if (op.notes.length) op.notes.at(-1).text = join(op.notes.at(-1).text, text);
      noteOpen = true;
    }
    const lastNote = op?.notes.at(-1)?.text ?? '';
    noteOpen = notes.length > 0 && !/[.!?”)\]]$/.test(lastNote);
  }
  // Every writer named in the page headers must have been found, once.
  const want = new Set(pages.map((p) => labelInfo(p.label)).filter(Boolean).map((c) => c.key ?? 'COURT'));
  const missing = [...want].filter((k) => !opinions.some((o) => (k === 'COURT' ? /majority|plurality/.test(o.type) : o.author.includes(k))));
  const unknown = [...new Set(pages.map((p) => p.label))].filter((l) => l && !labelInfo(l) && !PLAIN_LABEL.test(l));
  for (const o of opinions) for (const x of o.paras) { delete x.lastIndent; delete x.done; delete x.to; }
  return { opinions, missing, unknown, pages: pages.length, misaligned: pages.reduce((a, p) => a + p.misaligned, 0), last: pages.at(-1)?.us, labels: [...new Set(pages.map((p) => p.label))] };
}

function joinMarked(prev, m, text, join) {
  const joined = join(prev, text);
  // The page marker goes exactly where the new page's words begin.
  const at = joined.length - text.length;
  return joined.slice(0, at) + m + joined.slice(at);
}

// US page numbers run in step with PDF pages, so one jump usually lands on it.
// Some first pages carry no readable number (the first case in a volume, for
// one), so a page also counts when the page after it is numbered one higher.
export async function findStart(doc, us) {
  const last = doc.pdf.numPages;
  const at = async (n) => (n >= 1 && n <= last ? headerPage((await pageLines(doc, n)).lines[0]?.text) : null);
  for (let n = 1, tries = 0; n <= last && tries < 400; tries++) {
    const h = await at(n);
    if (h === us) return n;
    if (h !== null) {
      // Unnumbered pages can shift the count, so correct the jump a few times.
      let t = n + us - h;
      for (let k = 0; k < 6; k++) {
        const g = await at(t);
        if (g === us || (g === null && (await at(t + 1)) === us + 1)) return t;
        if (g === null) t++; else t += us - g;
      }
    }
    n++;
  }
  return null;
}
