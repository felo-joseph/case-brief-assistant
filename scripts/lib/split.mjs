// Harvard's files sometimes leave a dissent or concurrence inside the opinion
// before it. This finds where each one starts, so no Justice's words are shown
// under someone else's label.
import { plain } from '../../lib/marks.mjs';
import { readNames } from './scdb.mjs';

const J = String.raw`(?:(?:M[A-Za-z]{1,2}|Miv|The|THE)\s?[.,'’]{0,3}[\s-]*)?(?:(?:Chief|CHIEF)\s+)?(?:Justices?|JUSTICES?)`;
const START = new RegExp(String.raw`^[^A-Za-z]{0,4}${J}\b`);
const VERB = /\b(?:dissent(?:ing|s|ed)?|concurr?(?:ing|s|red)?|join(?:s|ed|ing)?|agrees?|took no part|takes no part|is of (?:the )?(?:opinion|view)|are of (?:the )?opinion|thinks?|believ(?:es|ing)|adheres?|would|did not participate|not having (?:been|heard)|having|reserves?|desires?|considers?|does not|do not)\b/i;
const PART = /\bin\s+part\b(?!\s+[IVX\d])/;

export function kindFrom(head) {
  const d = /dissent/i.test(head), c = /concurr/i.test(head.replace(/concurred in by/i, '').replace(/with whom[^,]*?concurr?(?:ed|s)?[^,]*,/i, ''));
  if (d && c) return 'mixed';
  if (d) return PART.test(head) ? 'mixed' : 'dissent';
  if (c) return PART.test(head) ? 'mixed' : 'concurrence';
  return null;
}
/** Is paragraph i the first line of a different opinion? Returns its full heading. */
function heading(paras, i) {
  const p = paras[i];
  if (p.quote) return null;
  const t = plain(p.text).trim();
  if (!START.test(t)) return null;
  // The name and the "whom X joins, dissenting" part are often separate lines.
  let head = t, n = 1;
  while (n < 4 && paras[i + n] && head.length < 300 && !/(?:dissenting|concurring)\b[^“”]{0,90}[.:]?$/i.test(head)) {
    const next = plain(paras[i + n].text).trim();
    if (!/^(?:with\s+)?whom\b|^joined\b|^join|^and\b|^dissenting|^concurring|^(?:M\w\.? |The )?(?:Chief )?Justices? [^“”]{3,160} joins?\b[^“”]{0,60}(?:dissenting|concurring)/i.test(next) || next.length > 260) break;
    head += ` ${next}`; n++;
  }
  if (head.length > 420 || /[“”"]|\bv\. |\bsaid\b|\bobserved\b/.test(head)) return null;
  const bare = head.replace(START, '');
  if (!/^\s*[A-Z&][\w'’&., -]*?[,:;.]/.test(bare)) return null;
  if (!/(?:dissenting|concurring)\b/i.test(bare)) return null;
  if (/\bin (?:his|the|a) (?:dissent|concurr)/i.test(bare)) return null;
  // Before "with whom" or "dissenting" there should be a name and nothing else.
  if (/\b(?:joins?|agrees?|argues?|concurs?|proposes?|filed|is|are|has|have|also)\b/i.test(bare.split(/\bwhom\b|\bdissenting\b|\bconcurring\b/i)[0])) return null;
  return { head, n };
}
const isVote = (p) => { const t = plain(p.text).trim(); if (/^\[For (?:the )?(?:\w+ )?opinion/i.test(t)) return true; return !p.quote && START.test(t) && VERB.test(t.slice(0, 260)); };
const nameOf = (head) => head.replace(/,?\s*\bwith\W*$/i, '').replace(/,?\s*(?:with\s+)?whom\b[\s\S]*$/i, '').replace(/,?\s*(?:joined by|concurring|dissenting)[\s\S]*$/i, '').replace(/^[^A-Za-z]+|[^A-Za-z]+$/g, '');
const words = (paras) => paras.reduce((n, p) => n + (plain(p.text).match(/\S+/g)?.length ?? 0), 0);

// "Mr. Justice Douglas." alone on a line, "Memorandum of Mr. Justice Stewart."
// or "Johnson, J." also open an opinion, without saying which way it goes.
const ALONE = new RegExp(String.raw`^[^A-Za-z\[]{0,4}(?:(?:Separate |SEPARATE )?(?:[Mm]emorandum|[Ss]tatement|[Oo]pinion|MEMORANDUM|STATEMENT|OPINION) (?:of|OF) )?${J}\s+[A-Z][\w'’&-]+(?: [A-Z][\w'’-]+)?(?:,? and ${J}\s+[A-Z][\w'’-]+)?(?:, in which ${J} [\w'’-]+ joins)?\s*[.,:]{0,2}$`);
const INITIAL = /^([A-Z][a-z]+),?\.? ?J\. /;
// Joint opinions whose first words do not follow any of the usual forms.
const BY_HAND = [
  { start: 'Mr. Justice Brennan, Mr. Justice White, and Mr. Justice Marshall dissent from the judgments insofar', by: 'Justice Brennan, Justice White, Justice Marshall', type: 'mixed' },
  { start: 'Statement of The Chief Justice and Mr. Justice Rehnquist', by: 'Justice Burger, Justice Rehnquist', type: 'concurrence' },
];
const CHIEF = /^(?:The |Mr\.? )?Chief Justice\.?$/i;
function alone(paras, i, bench) {
  const p = paras[i], t = plain(p.text).trim();
  if (p.quote || p.gap) return null;
  const known = BY_HAND.find((x) => t.startsWith(x.start));
  if (known) return { head: known.by, n: 1, type: known.type };
  const old = t.match(INITIAL);
  const op = /^(?:Separate )?Opinion of/i.test(t) && /concurring|dissenting/i.test(t) && t.length < 300;
  if (!old && !op && !(ALONE.test(t) && t.length < 110) && !CHIEF.test(t)) return null;
  const name = old ? `Justice ${old[1]}` : t.replace(/^[^A-Za-z]+/, '').replace(/^(?:separate )?(?:memorandum|statement|opinion) of /i, '').replace(/, in which[\s\S]*$/i, '').replace(/[.,:\s]+$/, '');
  const who = CHIEF.test(t) ? bench.filter((b) => b.chief) : readNames(nameOf(name), bench);
  if (!who?.length) return null;
  if (/^delivered the opinion of the court/i.test(plain(paras[i + 1]?.text ?? ''))) return { head: name, n: 1, type: 'majority' };
  const said = kindFrom(op ? t : [paras[i], paras[i + 1]].map((x) => (x ? plain(x.text).slice(0, 220) : '')).join(' '));
  const vote = who[0].vote;
  const type = op ? said : vote === 2 ? (said === 'mixed' ? 'mixed' : 'dissent') : vote === 3 || vote === 4 ? (said === 'mixed' || said === 'dissent' ? 'mixed' : 'concurrence') : said ?? 'mixed';
  return { head: name, n: 1, type };
}

function cut(ops, bench = []) {
  const out = [];
  for (const op of ops) {
    const cuts = [];
    for (let i = 1; i < op.paras.length; i++) { const h = heading(op.paras, i); if (h && kindFrom(h.head) && i > 1) { cuts.push({ i, type: kindFrom(h.head), ...h }); i += h.n - 1; continue; }
      const a = i > 1 && alone(op.paras, i, bench);
      if (a) cuts.push({ i, ...a }); }
    const parts = [0, ...cuts.map((c) => c.i)].map((from, k) => ({ from, to: cuts[k]?.i ?? op.paras.length, cut: cuts[k - 1] }));
    for (const { from, to, cut } of parts) {
      const base = cut ? { type: cut.type, author: nameOf(cut.head), notes: [] } : op;
      let end = to;
      // Votes recorded at the end of the Court's opinion are not its words.
      if (/majority|plurality/.test(base.type)) while (end - 1 > from && isVote(op.paras[end - 1])) end--;
      const main = { ...base, paras: op.paras.slice(from, end), ...(cut ? { split: true } : {}) };
      out.push(main);
      if (end < to) out.push({ type: 'votes', author: '', paras: op.paras.slice(end, to), notes: [] });
    }
    // Footnotes follow the text that refers to them.
    if (cuts.length && op.notes.length) {
      const mine = out.slice(-parts.length * 2).filter((o) => op.paras.includes(o.paras[0]));
      const refs = mine.map((o) => o.paras.flatMap((p) => [...p.text.matchAll(/\uE002([^\uE003]*)\uE003/g)].map((m) => m[1])));
      const pools = mine.map(() => []);
      let at = 0;
      for (const n of op.notes) {
        let k = refs.findIndex((r, x) => x >= at && r.includes(n.label));
        if (k < 0) k = at;
        // Numbering starts again in the next opinion.
        if (pools[k].some((x) => x.label === n.label)) { const nx = refs.findIndex((r, x) => x > k && r.includes(n.label)); if (nx > 0) k = nx; }
        at = k; pools[k].push(n);
      }
      mine.forEach((o, x) => { o.notes = pools[x]; });
    }
  }
  return out;
}

const HEADING = /^(?:with whom|joined|join|whom|also|concurr(?:ing|s\b|ed in)|dissent(?:ing|s\b|\.?$)|delivered|announc|said:$|and\b|C\. ?J|J\.|for\b|in which|took|post|,|\()/i;
// The first lines of an opinion, up to the word that says which way it goes.
const headOf = (o) => { let h = ''; for (const p of o.paras.slice(0, 5)) { const t = plain(p.text); if (h && !HEADING.test(t) && !(/\b(?:in|and|the|with|whom|concurring|dissenting|opinion of|justice),?$/i.test(h) && t.length < 200)) break; h += ` ${t}`; if (h.length > 500) break; } return h.slice(0, 700).trim(); };

/** Joins false breaks, cuts missed ones, then labels each part from its own heading. */
export function splitOpinions(ops, bench = [], source = 'harvard') {
  const whole = [];
  for (const o of ops) {
    const prev = whole.at(-1);
    const second = plain(o.paras[1]?.text ?? '');
    // A line that merely starts with a Justice's name is not a new opinion.
    if (source === 'harvard' && prev && o.author && !o.paras[0].gap && /^[a-z]/.test(second) && !HEADING.test(second)) {
      const [first, next, ...rest] = o.paras;
      prev.paras.push({ ...first, text: `${first.text} ${next.text}` }, ...rest);
      prev.notes.push(...o.notes);
      prev.joined = true;
    } else if (prev && source === 'harvard' && !/majority/.test(o.type) && prev.paras.length === 1 && !prev.paras[0].gap && words(prev.paras) < 12) {
      // A heading cut off from its own opinion. Read the names from both halves.
      prev.author = ''; prev.type = o.type; prev.paras.push(...o.paras); prev.notes.push(...o.notes);
    } else if (prev && !o.author && prev.paras.length === 1 && prev.author) {
      prev.paras.push(...o.paras); prev.notes.push(...o.notes);
    } else whole.push({ ...o, paras: [...o.paras], notes: [...o.notes] });
  }
  return cut(whole, bench).map((o, k) => {
    const { split: made, joined, ...rest } = o;
    const out = { ...rest, words: words(o.paras) };
    if (o.type === 'votes') return out;
    if (source === 'court' && !made) return out;
    const head = headOf(o);
    const raw = o.author || head.slice(0, 160);
    if (/^\W*p\w{1,3} cur\w+/i.test(raw)) return { ...out, author: 'Per Curiam' };
    const who = CHIEF.test(raw.trim()) ? bench.filter((b) => b.chief) : readNames(nameOf(raw), bench);
    if (who?.length) {
      const title = (b) => `${b.chief ? 'Chief ' : ''}Justice ${b.who}`;
      out.author = who.length === 1 ? title(who[0]) : `${who.slice(0, -1).map(title).join(', ')} and ${title(who.at(-1))}`;
    }
    if (/announced the judgment|announcing the judgment|opinion of the Court,? (?:with respect to|as to|except)/i.test(head)) out.type = 'plurality';
    else if (/delivered the (?:following )?opinion of the court/i.test(head)) out.type = 'majority';
    else if (k > 0 && !made && !/majority/.test(o.type)) {
      const said = kindFrom(head.replace(/^[\s\S]{0,160}?Justice\b/i, ''));
      const vote = who?.[0]?.vote;
      if (said) out.type = said;
      else if (vote === 2 && o.type === 'concurrence') out.type = 'dissent';
      else if ((vote === 3 || vote === 4) && o.type === 'dissent') out.type = 'mixed';
    }
    // Repair the names in the heading line, and nothing after it.
    const top = plain(o.paras[0].text);
    if (source === 'harvard' && who?.length && top.length < 160) {
      let line = o.paras[0].text;
      for (const m of top.matchAll(/Justices?\s+((?:Mc|O[’'])?[A-Z][A-Za-zé]+)/g)) {
        const b = readNames(`Justice ${m[1]}`, bench)?.[0];
        if (b && b.who.replace(/[^a-z]/gi, '').toLowerCase() !== m[1].replace(/[^a-z]/gi, '').toLowerCase() && !b.who.includes(' ')) line = line.replace(m[1], b.who);
      }
      if (line !== o.paras[0].text) out.paras = [{ ...o.paras[0], text: line }, ...o.paras.slice(1)];
    }
    // Three Justices can announce a result without speaking for the Court.
    if (out.type === 'majority' && who?.[0]?.vote === 5) out.type = 'plurality';
    return out;
  });
}
