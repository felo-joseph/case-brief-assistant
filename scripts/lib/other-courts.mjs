// Opinions from courts other than the Supreme Court. Harvard labels each
// opinion, but there is no outside record of votes to compare with, so anything
// that looks mislabeled is refused and not guessed at.
import { plain } from '../../lib/marks.mjs';

const TITLE = String.raw`(?:(?:Senior |Chief |Circuit |District |Presiding |Associate )*(?:Judges?|Justices?)|C\. ?J\.|Ch\. ?J\.|P\. ?J\.|JJ?\.)`;
// "ANDREWS, J., dissenting" or "Judge Smith, concurring in part" opening a paragraph.
const INNER = new RegExp(String.raw`^(?:[A-Z][A-Za-z.'’-]*,? ){1,5}${TITLE}[ ,(]{0,3}(?:specially )?(?:dissenting|concurring)\b`);
const VOTE = new RegExp(String.raw`\bJJ?\.?,? (?:concur|dissent)|\bconcur(?:red|s)?\.?$|^(?:Judgment|Order|Decree)s? (?:reversed|affirmed|accordingly)|^So ordered`, 'i');
const words = (paras) => paras.reduce((n, p) => n + (plain(p.text).match(/\S+/g)?.length ?? 0), 0);
const lower = (w) => w.toLowerCase().replace(/(^|[-'’.])([a-z])/g, (_, p, c) => p + c.toUpperCase());
// Letters the scanner got wrong in a judge's name or title, read by hand.
const FIXES = [['Cabdozo', 'Cardozo'], ['\u25a0SurmiVAN', 'Sullivan'], ['MeLAUGHLIN', 'McLaughlin'], ['CurRie', 'Currie'], ['Chief J ustice', 'Chief Justice'], ['I). J', 'D. J'], ['Van Orsdrp', 'Van Orsdel'], ['VAN ORSDRP', 'Van Orsdel'], ['Shelly Wright', 'Skelly Wright'], ['SHELLY WRIGHT', 'Skelly Wright'], ['Parker C. J', 'Parker, C. J']];
/** "CARDOZO, Ch. J. (dissenting)." becomes "Cardozo, Ch. J." */
function name(a) {
  let n = plain(a);
  for (const [x, y] of FIXES) n = n.replace(x, y);
  n = n.replace(/\*+\d*/g, '').replace(/[,(\s]*\(?\b(?:with whom|concurring|dissenting)\b.*$/i, '').replace(/^Mr\. (?=Chief|Justice)/, '')
    .replace(/\b[A-Z][A-Z'\u2019-]{2,}\b/g, (w) => (w === 'III' ? w : lower(w))).replace(/\bMc([A-Z]{2,})/g, (_, r) => `Mc${r[0]}${r.slice(1).toLowerCase()}`).replace(/\bMac([A-Z]{2,})/g, (_, r) => `Mac${r[0]}${r.slice(1).toLowerCase()}`)
    .replace(/[^A-Za-z.]+$/, '').trim();
  return n.replace(/, Circuit$/, ', Circuit Judge').replace(/, CJ$/, ', C.J.').replace(/(\bJ)$/, '$1.');
}

export function splitOther(ops) {
  if (!ops.length) return { problem: 'no opinion text' };
  if (!/majority|plurality/.test(ops[0].type)) return { problem: `first opinion is labeled ${ops[0].type}` };
  if (ops.slice(1).some((o) => /majority|plurality/.test(o.type))) return { problem: 'two lead opinions' };
  const out = [];
  const whole = [];
  for (const o of ops) {
    const at = o.paras.flatMap((p, i) => (i > 1 && !p.quote && plain(p.text).length < 140 && INNER.test(plain(p.text)) ? [i] : []));
    [0, ...at].forEach((from, k) => {
      const paras = o.paras.slice(from, at[k] ?? o.paras.length);
      const uses = new Set(paras.flatMap((p) => [...p.text.matchAll(/\uE002([^\uE003]*)\uE003/g)].map((m) => m[1])));
      const head = plain(paras[0].text);
      whole.push(!at.length ? o : { ...o, ...(k ? { type: /dissent/i.test(head) ? (/concurr|in part/i.test(head) ? 'mixed' : 'dissent') : /in part/i.test(head) ? 'mixed' : 'concurrence', author: head } : {}), paras, notes: k ? o.notes.filter((n) => uses.has(n.label) && !whole.at(-1).notes.includes(n)) : o.notes.filter((n) => uses.has(n.label)) });
    });
  }
  for (const o of whole) {
    const inner = o.paras.findIndex((p, i) => i > 0 && !p.quote && INNER.test(plain(p.text)) && plain(p.text).length < 260);
    if (inner > 0) return { problem: `another opinion may start inside the ${o.type}: "${plain(o.paras[inner].text).slice(0, 90)}"` };
    let end = o.paras.length;
    while (end > 1 && plain(o.paras[end - 1].text).length < 500 && VOTE.test(plain(o.paras[end - 1].text))) end--;
    const author = /^\W*per curiam/i.test(o.author) ? 'Per Curiam' : name(o.author);
    if (author.length > 90) return { problem: `odd writer line: ${author.slice(0, 80)}` };
    out.push({ ...o, author, paras: o.paras.slice(0, end), words: words(o.paras.slice(0, end)) });
    if (end < o.paras.length) out.push({ type: 'votes', author: '', paras: o.paras.slice(end), notes: [] });
  }
  if (out[0].words < 80) return { problem: `lead opinion is only ${out[0].words} words` };
  return { opinions: out };
}
