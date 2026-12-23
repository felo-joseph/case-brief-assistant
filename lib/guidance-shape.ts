import { site, type Source } from './answer-shape';
import { isPlace } from './guidance-limits';
import { okSite } from './guidance-sites';
import { tidy } from './precedent-shape';

export const HELPS = ['criminal', 'danger', 'immigration', 'housing', 'none'] as const;
export type Help = Exclude<(typeof HELPS)[number], 'none'>;
/** `check` marks a time limit or a section number whose number is not in the words we found, so the page can say so. */
export type Line = { text: string; refs: number[]; check?: boolean };
export const PARTS = ['overview', 'deadlines', 'steps', 'matters', 'laws', 'ask'] as const;
export type Part = (typeof PARTS)[number];
/** General information about one kind of situation. It holds nothing from the person's own story. */
export type Guide = { topic: string; place: string; help: Help[]; sources: Source[]; on?: string } & Record<Part, Line[]>;
export type Sorted = { topic: string; help: Help[]; questions: string[] };

/** The kind of situation, with anything that could point to one person taken out. */
export const cleanTopic = (v: unknown) => tidy(v, 240).replace(/\S+@\S+/g, '').replace(/\$\s?[\d,.]+/g, 'money').replace(/\b[\d-]{5,}\b/g, '').replace(/\s+/g, ' ').trim();
export const cleanHelp = (v: unknown): Help[] => (Array.isArray(v) ? [...new Set(v)].filter((h): h is Help => h !== 'none' && (HELPS as readonly unknown[]).includes(h)) : []);

/** Shortens a long point at the end of a sentence. A deadline cut off halfway could mislead someone. */
export const wholeSentences = (t: string, max: number) => {
  if (t.length <= max) return t;
  const ends = [...t.slice(0, max + 1).matchAll(/[a-z0-9)\]](?<!\b(?:v|vs|No|Ann|Stat|Inc|Co|Corp|Art|Sec|Ch|Dist|Dep|St))[.?!]["\u201d\u2019]?(?=\s+[A-Z"\u201c])/g)].map((m) => m.index + m[0].length).filter((n) => n <= max);
  return ends.length ? t.slice(0, ends[ends.length - 1]) : '';
};

// Words that point to one certain law, rule or case. They are only shown with a source beside them.
const LAW = /§|\bU\.?\s?S\.?\s?C\b|\bC\.?\s?F\.?\s?R\b|\b(?:Rule|Section|Chapter|Title|Article)\s+\d|\b(?:Act|Code)\b(?!\s+of\s+conduct)|\bAmendment\b|\bv\.\s+[A-Z]|\bStat(?:utes?|\.)\s+(?:Ann|§|\d)/;
export const namesLaw = (t: string) => LAW.test(t);

const NUMBERS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const TENS: Record<string, number> = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
/** "Thirty-five days" becomes "35 days", so words and digits can be compared. */
const digits = (t: string) => t.toLowerCase().replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[-\s](one|two|three|four|five|six|seven|eight|nine))?\b/g, (_, a: string, b?: string) => String(TENS[a] + (b ? NUMBERS.indexOf(b) : 0))).replace(/\b[a-z]+\b/g, (w) => { const n = NUMBERS.indexOf(w); return n < 0 ? w : String(n); });
/** True when every time limit in the text, such as "30 days", has its number somewhere in the quoted source. */
export const limitShown = (text: string, quoted: string) => { const q = digits(quoted); return [...digits(text).matchAll(/\b(\d+)\)?[-\s]+(?:[a-z]+\s+)?(?:hour|day|week|month|year)s?\b/g)].every((m) => new RegExp(`(?<![\\d.])${m[1]}(?!\\.?\\d)`).test(q)); };

/** True when every section or rule number in the text is somewhere in the quoted words or the address of the page. */
export const lawShown = (text: string, quoted: string) => [...text.matchAll(/(?:\u00a7+|\b(?:sections?|rules?|U\.?\s?S\.?\s?C\.?|C\.?\s?F\.?\s?R\.?)(?:\s*\u00a7+)?)\s*(\d[\w.-]*\w|\d)/gi)].every((m) => new RegExp(`(?<![\\w.])${m[1].replace(/[.]/g, '\\.')}(?![\\d]|\\.\\d)`, 'i').test(quoted));

const plain = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const limits = (t: string) => [...digits(t).matchAll(/\b(\d+)\)?[-\s]+(?:[a-z]+\s+)?(?:hour|day|week|month|year)s?\b/g)].map((m) => m[1]);
/** Takes out talk about the search, and a sentence copied from a page that speaks to "you", unless a time limit would go with it. */
export function tighten(text: string, quotes: string[]) {
  let all = text.split(/(?<=[a-z0-9)\]][.?!]["\u201d]?)\s+(?=[A-Z"\u201c])/).filter((s) => !/\b(?:the|these|my)\s+(?:search\s+)?results\b|\b(?:results|sources) I found\b/i.test(s));
  for (const s of [...all]) {
    const rest = all.filter((x) => x !== s), p = plain(s);
    if (!rest.length || !/\byour?\b/i.test(s) || !quotes.some((q) => { const w = plain(q); return w.length > 30 && (w.includes(p) || p.includes(w.slice(0, 80))); })) continue;
    const kept = limits(rest.join(' '));
    if (limits(s).every((n) => kept.includes(n))) all = rest;
  }
  return all.join(' ');
}

type Block = { type: string; text?: string; citations?: { type: string; url?: string; title?: string | null; cited_text?: string }[] | null };
/** Turns the reply into parts. A deadline or a law with no source beside it is left out, not guessed at. */
export function shapeGuide(blocks: Block[], topic: string, place: string, help: Help[]): Guide | null {
  const last = blocks.findLastIndex((b) => b.type === 'web_search_tool_result');
  if (last < 0) return null;
  const sources: Source[] = [], lines: (Line & { said: string; quotes: string[] })[] = [{ text: '', refs: [], said: '', quotes: [] }];
  for (const b of blocks.slice(last + 1)) {
    if (b.type !== 'text' || !b.text) continue;
    const refs: number[] = [], quotes: string[] = []; let said = '';
    for (const c of b.citations ?? []) {
      if (c.type !== 'web_search_result_location' || !c.url || !okSite(c.url, place)) continue;
      let i = sources.findIndex((s) => s.url === c.url);
      if (i < 0) i = sources.push({ title: (c.title || site(c.url)).slice(0, 200), url: c.url, quote: (c.cited_text ?? '').replace(/\*+/g, '').replace(/\s+/g, ' ').trim().slice(0, 300) }) - 1;
      if (!refs.includes(i)) refs.push(i);
      said += ` ${c.cited_text ?? ''}`; quotes.push(c.cited_text ?? '');
    }
    b.text.split('\n').forEach((t, k) => {
      if (k) lines.push({ text: '', refs: [], said: '', quotes: [] });
      const l = lines[lines.length - 1];
      l.text += t;
      if (t.trim()) { l.said += said; l.quotes.push(...quotes); for (const r of refs) if (!l.refs.includes(r)) l.refs.push(r); }
    });
  }
  const out = Object.fromEntries(PARTS.map((p) => [p, [] as Line[]])) as Record<Part, Line[]>;
  let part: Part | null = null;
  for (const l of lines) {
    const mark = /^\W*@@\s*([A-Za-z]+)/.exec(l.text);
    if (mark) { part = PARTS.find((p) => p === mark[1].toLowerCase()) ?? null; continue; }
    const text = wholeSentences(tighten(tidy(l.text.replace(/^\s*(?:[-*\u2022]|\d+[.)])\s+/, ''), 5000), l.quotes), 700);
    if (!part || !text || (!l.refs.length && (part === 'deadlines' || part === 'laws' || namesLaw(text)))) continue;
    if (out[part].length < 8) out[part].push({ text, refs: l.refs, ...((part === 'deadlines' && !limitShown(text, l.said)) || (part === 'laws' && !lawShown(text, `${l.said} ${l.refs.map((r) => `${sources[r].url} ${sources[r].title}`).join(' ')}`)) ? { check: true } : {}) });
  }
  if (!sources.length || !out.overview.length || !out.steps.length) return null;
  // Only the sources still used are listed, in the order they come up.
  const used = [...new Set(PARTS.flatMap((p) => out[p].flatMap((l) => l.refs)))];
  if (!used.length) return null;
  for (const p of PARTS) for (const l of out[p]) l.refs = l.refs.map((r) => used.indexOf(r));
  return { topic, place, help, sources: used.map((u) => sources[u]), ...out };
}
export const isGuide = (g: unknown): g is Guide => { const x = g as Guide; return Boolean(x && typeof x.topic === 'string' && isPlace(x.place) && Array.isArray(x.sources) && Array.isArray(x.help) && PARTS.every((p) => Array.isArray(x[p]))); };
