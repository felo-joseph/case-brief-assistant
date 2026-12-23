import { findCites, type FoundCite, type OtherCite } from './cite-parse';
import { PdfProblem, countWords, readPdf } from './pdf';

/** What we keep of a paper once it is read: its citations, never its text. */
export type Paper = { name: string; pages: number; words: number; scanned: number; cites: FoundCite[]; others: OtherCite[] };

export async function readPaper(f: File, onPage?: (n: number, total: number) => void): Promise<Paper> {
  const d = await readPdf(new Uint8Array(await f.arrayBuffer()), onPage);
  const text = d.pages.map((p) => p.text).join('\n\n');
  if (countWords(text) < 20) throw new PdfProblem('We found almost no text in that PDF. It may be a scan. Try another copy, or paste the text.');
  return { name: f.name, pages: d.pages.length, words: d.words, scanned: d.scanned.length, ...findCites(text) };
}
/** One list for several papers. `where` says which papers each citation is in. */
export function together(papers: Pick<Paper, 'name' | 'cites' | 'others'>[]): { cites: FoundCite[]; others: OtherCite[]; where: Record<string, string[]> } {
  const cites = new Map<string, FoundCite>(), others = new Map<string, OtherCite>(), where: Record<string, string[]> = {};
  for (const p of papers) {
    for (const c of p.cites) {
      const old = cites.get(c.raw);
      if (!old || (!old.name && c.name)) cites.set(c.raw, c);
      if (!where[c.raw]?.includes(p.name)) (where[c.raw] ??= []).push(p.name);
    }
    for (const o of p.others) others.set(o.raw, o);
  }
  return { cites: [...cites.values()], others: [...others.values()], where };
}

// Carries a paper's citations from the home page through sign-up to the checker. It stays in this browser tab.
const KEY = 'fj-paper';
export function handOver(p: Paper) { try { sessionStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage is off, so they drop it again */ } }
export function waiting(): Paper | null {
  try { const p = JSON.parse(sessionStorage.getItem(KEY) ?? 'null'); return p && typeof p.name === 'string' && Array.isArray(p.cites) && Array.isArray(p.others) ? p : null; } catch { return null; }
}
export function pickUp(): Paper | null { const p = waiting(); try { sessionStorage.removeItem(KEY); } catch { /* storage is off */ } return p; }
