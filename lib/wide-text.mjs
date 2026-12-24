// Shared by the site and by scripts/build-wide.mjs, so a case is read the same way when it is indexed and when it is quoted.
import { parseCap } from '../scripts/lib/cap-html.mjs';
import { splitOther } from '../scripts/lib/other-courts.mjs';
import { splitOpinions } from '../scripts/lib/split.mjs';
import { plain } from './marks.mjs';

const JUSTICE = /^\W{0,4}(?:(?:Mr|Me|Mb)\.? |The )?(?:Chief )?Justice [A-Z][\w'\u2019]+[.,:]{0,2}$|^\W{0,4}(?:Mr\.? )?(?:Chief )?Justice .{0,110}\b(?:dissenting|concurring)\b/;
/** Turns one of Harvard's pages into opinions, or says why it cannot be trusted to label who is speaking. */
export function readCase(book, html, first, last) {
  const ops = parseCap(html, first, last > first ? last : Infinity);
  if (book !== 'us') return splitOther(ops);
  if (!ops.length) return { problem: 'no opinion text' };
  const opinions = splitOpinions(ops, []);
  if (!/majority|plurality/.test(opinions[0].type)) return { problem: `first opinion is labeled ${opinions[0].type}` };
  if (opinions[0].words < 80) return { problem: 'lead opinion is too short' };
  // With no outside record of the votes, a Justice's name alone on a line could be the start of a dissent.
  for (const o of opinions) if (o.type !== 'votes' && o.paras.some((p, i) => i > 1 && !p.quote && JUSTICE.test(plain(p.text)) && plain(p.text).length < 140)) return { problem: 'another opinion may start inside' };
  return { opinions };
}

const STOP = new Set('a an and are as at be been being but by can could did do does for from had has have he her him his how if in into is it its may might must no nor not of on or our she should so some such than that the their them then there these they this those to under upon us was we were what when where which while who whom whose why will with would you your also any all each other only same more most very shall about after again against because before between both during further here now off once out over own through too until up down court case law see id supra infra cf'.split(' '));
/** Brings "searches", "searched" and "searching" together. Rough on purpose: both sides of every match go through it. */
export function stem(w) {
  if (w.length < 4) return w;
  let s = w.replace(/ies$/, 'y').replace(/([^su])s$/, '$1');
  if (s.length > 5) { const t = s.replace(/(?:ing|ed)$/, ''); if (t !== s && t.length > 2 && /[aeiouy]/.test(t)) s = t.replace(/([^aeiouls])\1$/, '$1'); }
  s = s.replace(/at(?:ion|or|ory|ive|e)$/, 'at').replace(/(en|an)c[ey]$/, '$1t');
  return s.length > 4 ? s.replace(/e$/, '') : s;
}
/** Single words, and pairs of words that sit side by side, such as "qualified_immun". */
export function termsOf(text) {
  const out = [];
  let prev = '';
  for (const [w] of text.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/'s\b/g, '').matchAll(/[a-z]{2,}|[.;:?!]/g)) {
    if (!/[a-z]/.test(w) || STOP.has(w)) { prev = ''; continue; }
    const s = stem(w);
    out.push(s); if (prev) out.push(`${prev}_${s}`);
    prev = s;
  }
  return out;
}
