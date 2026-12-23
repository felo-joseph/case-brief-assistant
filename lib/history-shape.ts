import type { Answer } from './answer-shape';
import type { Precedent } from './precedent-shape';
// What a saved check keeps: enough to read later, and none of the person's text.
export const STATUSES = ['found', 'mismatch', 'notfound', 'unchecked'] as const;
export type SavedCite = { cite: string; name: string | null; status: (typeof STATUSES)[number]; actual: string | null; caseId: string | null };
export type SavedData = { cites?: SavedCite[]; answer?: Answer; precedent?: Precedent; total?: number; words?: number; pages?: number };
export type Item = { id: number; kind: 'case' | 'check' | 'reading' | 'ask' | 'precedent'; ref: string | null; title: string; data: SavedData | null; seen_at: string };

const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const count = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < 10_000_000 ? (v as number) : 0);

/** Rebuilds the list from what the browser sent, keeping only the parts we know. */
export function cleanCites(v: unknown, isCase: (id: string) => boolean): SavedCite[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 80).flatMap((c) => {
    const cite = str(c?.cite, 80);
    if (!cite || !STATUSES.includes(c.status)) return [];
    const caseId = str(c.caseId, 30);
    return [{ cite, name: str(c.name, 200), status: c.status, actual: str(c.actual, 300), caseId: caseId && isCase(caseId) ? caseId : null }];
  });
}
export function checkTitle(cites: SavedCite[]) {
  const first = cites[0].name ?? cites[0].cite;
  return cites.length === 1 ? first : `${first} and ${cites.length - 1} more`;
}
export function readingFrom(v: { name?: unknown; words?: unknown; pages?: unknown; total?: unknown; cites?: unknown }, isCase: (id: string) => boolean) {
  const title = str(v.name, 200);
  return title ? { title, data: { words: count(v.words), pages: count(v.pages), total: count(v.total), cites: cleanCites(v.cites, isCase) } satisfies SavedData } : null;
}
