// One shape for every answer, whether we prepared it or it was looked up live.
import { namesAnother } from './names';
export type Source = { title: string; url: string; quote: string };
export type Para = { text: string; refs: number[] };
/** `paras` is the short answer. `more` is the fuller explanation, shown on request. */
export type Answer = { paras: Para[]; more?: Para[]; sources: Source[]; live: boolean };
export const MAX_QUESTION = 1000;

/** Sites an answer may rest on: courts, Congress, agencies, and two long-standing free law references.
 *  Some list one part of a site on purpose, because other parts hold public petitions or pages by single members of Congress. */
export const TRUSTED = ['uscourts.gov', 'supremecourt.gov', 'congress.gov', 'www.house.gov', 'history.house.gov', 'uscode.house.gov', 'www.senate.gov', 'usa.gov', 'justice.gov', 'www.archives.gov', 'www.loc.gov', 'guides.loc.gov', 'govinfo.gov', 'ftc.gov', 'eeoc.gov', 'dol.gov', 'uscis.gov', 'copyright.gov', 'uspto.gov', 'ed.gov', 'lsc.gov', 'law.cornell.edu', 'oyez.org'];
/** The Supreme Court also hosts papers filed by lawyers in open cases. Those argue one side, so search skips them. */
export const SEARCH_IN = TRUSTED.flatMap((d) => (d === 'supremecourt.gov' ? [`${d}/opinions`, `${d}/about`] : [d]));
/** Good for civics, state law and law school questions. Searched along with the rest, and dropped if one of them ever refuses to be searched. */
export const ALSO_TRUSTED = ['constitutioncenter.org', 'ncsl.org', 'americanbar.org', 'supreme.justia.com', 'law.justia.com', 'whitehouse.gov', 'fec.gov', 'irs.gov', 'ssa.gov', 'hud.gov', 'nlrb.gov', 'epa.gov', 'consumerfinance.gov', 'sec.gov', 'state.gov', 'studentaid.gov', 'fjc.gov', 'ussc.gov', 'bjs.ojp.gov'];
export const SEARCH_MORE = ALSO_TRUSTED;
export function trusted(url: string) {
  try { const u = new URL(url); return u.protocol === 'https:' && !/\/docketpdf\//i.test(u.pathname) && [...TRUSTED, ...ALSO_TRUSTED].some((d) => u.hostname === d || u.hostname.endsWith(`.${d}`)); } catch { return false; }
}
export const site = (url: string) => new URL(url).hostname.replace(/^www\./, '');

type Block = { type: string; text?: string; citations?: { type: string; url?: string; title?: string | null; cited_text?: string }[] | null };
/** Keeps the words written after the last search, and only links that came back from a trusted site. */
export function shape(blocks: Block[]): Answer | null {
  const last = blocks.findLastIndex((b) => b.type === 'web_search_tool_result');
  if (last < 0) return null;
  const sources: Source[] = [];
  const paras: Answer['paras'] = [{ text: '', refs: [] }];
  for (const b of blocks.slice(last + 1)) {
    if (b.type !== 'text' || !b.text) continue;
    const refs: number[] = [];
    for (const c of b.citations ?? []) {
      if (c.type !== 'web_search_result_location' || !c.url || !trusted(c.url)) continue;
      let i = sources.findIndex((s) => s.url === c.url);
      if (i < 0) i = sources.push({ title: (c.title || site(c.url)).slice(0, 200), url: c.url, quote: (c.cited_text ?? '').replace(/\*+/g, '').replace(/\s+/g, ' ').trim().slice(0, 300) }) - 1;
      if (!refs.includes(i)) refs.push(i);
    }
    b.text.split(/\n\s*\n/).forEach((t, k) => {
      if (k) paras.push({ text: '', refs: [] });
      const p = paras[paras.length - 1];
      p.text += t;
      if (t.trim()) for (const r of refs) if (!p.refs.includes(r)) p.refs.push(r);
    });
  }
  const { kept, more } = tidy(paras);
  return kept.length && sources.length ? { paras: kept, ...(more.length ? { more } : {}), sources, live: true } : null;
}
function tidy(paras: Para[]): { kept: Para[]; more: Para[] } {
  const clean = paras.map((p) => ({ text: p.text.replace(/^\s*[-*]\s+/gm, '').replace(/\*+|__|^#+\s*/gm, '').replace(/\s*\u2014\s*/g, ', ').trim(), refs: p.refs })).filter((p) => p.text && p.text.length <= 2500).slice(0, 12); // far more than we ask for, so anything longer went wrong
  // The model writes MORE on its own line between the short answer and the detail.
  const at = clean.findIndex((p) => /^MORE\b:?(?:\s*\n|$)/.test(p.text));
  const kept = at < 0 ? clean : clean.slice(0, at);
  const more = at < 0 ? [] : clean.slice(at).map((p, i) => (i ? p : { ...p, text: p.text.replace(/^MORE\b:?\s*/, '') })).filter((p) => p.text);
  return { kept, more };
}
/** An answer from general knowledge, with no sources. A sentence that cites something nobody can check here is taken out,
 *  and so is one that names a case we do not have. */
export function general(blocks: Block[], cases: string[]): Answer | null {
  const text = blocks.filter((b) => b.type === 'text').map((b) => b.text ?? '').join('');
  const checkable = (s: string) => !/\u00a7|\bU\.?S\.?C\b|\bC\.?F\.?R\b|https?:|www\./.test(s) && !namesAnother(s, cases);
  // "v." and "U.S." do not end a sentence.
  const prune = (p: Para) => ({ ...p, text: (p.text.match(/(?:\bv\.|\b[A-Z]\.|\b(?:Mr|Ms|Dr|No|St|Inc|Co)\.|[^.?!]|[.?!](?=\S))+[.?!]*\s*/g) ?? []).filter(checkable).join('').trim() });
  const { kept, more } = tidy(text.split(/\n\s*\n/).map((t) => ({ text: t, refs: [] })));
  const paras = kept.map(prune).filter((p) => p.text), extra = more.map(prune).filter((p) => p.text);
  return paras.length ? { paras, ...(extra.length ? { more: extra } : {}), sources: [], live: true } : null;
}
