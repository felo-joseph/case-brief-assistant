// Finds case citations in text. Runs in the browser too, so pasted text and
// uploaded documents never have to leave the reader's device.
import reporters from './reporters.json';

export type FoundCite = { raw: string; name: string | null; vol: number; reporter: string; page: number; year: number | null };
export type OtherCite = { raw: string; why: 'statute' | 'article' | 'database' | 'short' };

const MAP = reporters as unknown as Record<string, string[]>;
export const key = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export const reporterInfo = (short: string) => {
  const k = key(short);
  if (k === 'us') return { label: 'U.S.', slugs: ['us'] };
  const hit = MAP[k];
  return hit ? { label: hit[0], slugs: hit.slice(1) } : null;
};

const CITE = /(?<![\d.§])(\d{1,4})\s+([A-Z][A-Za-z.' ]{0,24}?(?:\s?(?:2d|3d|4th|5th|6th|7th))?)\s*(\d{1,8}(?![\da-z])|_{2,})(?![\d-]*\s*(?:U\.?S\.?C|C\.?F\.?R))/g;
const NOT_NAME = /^(?:see|see also|but see|cf\.?|accord|compare|contra|in|and|the court in|under|e\.g\.,?|quoting|citing|overruling|following|as|to|by|from|with|that|like|unlike|both|when|where|while|although|because|since|after|before|then|also|here|there)\s+/i;
const PARTY = String.raw`[A-Z][\w.'’&\-]*(?:,? (?:[A-Z(][\w.'’&\-)]*|of|the|and|for|in|on|ex|rel\.|de|la|von|van|et|al\.|&|\d+)){0,14}`;
const NAME = new RegExp(String.raw`((?:${PARTY}) v\.? (?:${PARTY})|(?:In re|Ex parte|Matter of) (?:${PARTY}))[,;]?\s*(?:\(|\[)?\s*$`);

const clean = (s: string) => s.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ');

function nameBefore(text: string) {
  const m = text.slice(-220).match(NAME);
  if (!m) return null;
  let n = m[1].replace(/[,;]\s*$/, '').trim();
  for (let i = 0; i < 4 && !/^In re /i.test(n); i++) n = n.replace(NOT_NAME, '');
  n = n.replace(/^[A-Z][a-z]+(?:ing|ed) (?:on|by|in|from|to|upon|with) (?=[A-Z])/, '');
  // Keep only the last sentence when a full stop sits before the name.
  const head = n.split(/ v\.? /)[0];
  const cut = head.match(/^.*[a-z]{4,}\. (?=[A-Z])/);
  if (cut) n = n.slice(cut[0].length);
  return n || null;
}

export function findCites(input: string): { cites: FoundCite[]; others: OtherCite[] } {
  // A paragraph break never falls inside a case name.
  const text = clean(input.replace(/\n\s*\n/g, ' \u00b6 '));
  const cites: FoundCite[] = [];
  const others: OtherCite[] = [];
  const seen = new Set<string>();
  let from = 0;
  for (const m of text.matchAll(CITE)) {
    const info = reporterInfo(m[2]);
    const at = m.index;
    if (!info) {
      if (/^WL$|^U\.?S\.? ?Dist|^LEXIS/i.test(m[2].trim())) others.push({ raw: m[0].trim(), why: 'database' });
      else if (/L\. ?Rev|L\. ?J|Law Review|J\. ?L/i.test(m[2])) others.push({ raw: m[0].trim(), why: 'article' });
      continue;
    }
    if (!/^\d{1,5}$/.test(m[3])) { others.push({ raw: m[0].trim(), why: 'short' }); continue; }
    const id = `${m[1]}|${key(info.label)}|${m[3]}`;
    // Look back only as far as the last citation, and past its closing bracket.
    const between = text.slice(Math.max(from, at - 260), at);
    const name = nameBefore(from ? between.replace(/^[^()]{0,60}\([^()]{0,60}\)[.;,]?\s*/, '') : between);
    from = at + m[0].length;
    const after = text.slice(at + m[0].length, at + m[0].length + 70);
    const year = after.match(/^[^()]{0,40}\([^()]{0,40}?(1[789]\d\d|20\d\d)\)/)?.[1];
    const old = seen.has(id);
    if (old) { const c = cites.find((x) => `${x.vol}|${key(x.reporter)}|${x.page}` === id && !x.name); if (c && name) c.name = name; continue; }
    seen.add(id);
    cites.push({ raw: `${m[1]} ${info.label} ${m[3]}`, name, vol: +m[1], reporter: info.label, page: +m[3], year: year ? +year : null });
  }
  // At most four digits, and never from the middle of a number. Without that, a page of digits froze the server.
  for (const m of text.matchAll(/(?<!\d)\d{1,4} (?:U\.? ?S\.? ?C\.?|C\.? ?F\.? ?R\.?)(?: ?A\.?)? ?§* ?[\d.]+[\w()]*/g)) others.push({ raw: m[0], why: 'statute' });
  return { cites, others };
}

const GENERIC = new Set('v the of and for in on ex rel et al inc co corp company corporation ltd llc llp lp no city county state states united board bd department dept commission commissioner comm secretary director a an re matter parte people commonwealth u s ed educ education'.split(' '));
const words = (s: string) => clean(s).replace(/\bM(?:c|') ?(?=[A-Z])/g, 'Mc').toLowerCase().replace(/'s\b/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter(Boolean);
const same = (a: string, b: string) => a === b || (a.length > 3 && b.length > 3 && (a.startsWith(b) || b.startsWith(a)));

// NLRB, FCC and similar: compare with the first letters of the longer name.
const initials = (s: string, small: boolean) => (clean(s).match(/[A-Za-z]+/g) ?? []).filter((w) => small || /^[A-Z]/.test(w)).map((w) => w[0]).join('').toLowerCase();
const acronym = (short: string, long: string) => (short.replace(/\./g, '').match(/\b[A-Z]{3,}\b/g) ?? []).some((a) => [true, false].some((small) => initials(long, small).startsWith(a.toLowerCase())));

/** both = the name matches, one = only one side matches, none = different case */
export function compareNames(given: string, actual: string): 'both' | 'one' | 'none' {
  const split = (s: string) => s.split(/\s+v\.?\s+/i).map((p) => words(p));
  const g = split(given);
  const a = split(actual);
  const gRaw = given.split(/\s+v\.?\s+/i);
  const aRaw = actual.split(/\s+v\.?\s+/i);
  const all = a.flat();
  const sig = (p: string[]) => p.filter((w) => !GENERIC.has(w));
  let need = 0, hit = 0;
  g.forEach((party, i) => {
    const s = sig(party);
    if (!s.length) return;
    need++;
    const pool = a.length === g.length ? sig(a[i]) : all;
    const swapped = a.length === 2 && g.length === 2 ? sig(a[1 - i]) : [];
    if (s.some((w) => pool.some((x) => same(w, x)))) hit++;
    else if (aRaw.some((r) => acronym(gRaw[i], r) || acronym(r, gRaw[i]))) hit++;
    else if (s.some((w) => swapped.some((x) => same(w, x)))) hit++;
  });
  if (!need) return words(given).join(' ') === words(actual).join(' ') ? 'both' : 'one';
  return hit === need ? 'both' : hit ? 'one' : 'none';
}

/** Splits a long list so each request opens at most `books` lower court volumes. */
export function batches(cites: FoundCite[], books = 6, size = 40): FoundCite[][] {
  const out: FoundCite[][] = [];
  let now: FoundCite[] = [];
  let open = new Set<string>();
  for (const c of cites) {
    const book = c.reporter === 'U.S.' ? null : `${c.vol} ${c.reporter}`;
    if (now.length >= size || (book && !open.has(book) && open.size >= books)) { out.push(now); now = []; open = new Set(); }
    now.push(c);
    if (book) open.add(book);
  }
  return now.length ? [...out, now] : out;
}
