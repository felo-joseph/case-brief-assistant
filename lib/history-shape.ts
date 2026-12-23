import type { Answer } from './answer-shape';
import type { Brief } from './brief-shape';
import type { Guide } from './guidance-shape';
import type { Practice } from './practice-shape';
import type { Precedent } from './precedent-shape';
// What a saved check keeps: enough to read later, and none of the person's text.
export const STATUSES = ['found', 'mismatch', 'notfound', 'unchecked'] as const;
export type SavedCite = { cite: string; name: string | null; status: (typeof STATUSES)[number]; actual: string | null; caseId: string | null };
export type SavedData = { cites?: SavedCite[]; answer?: Answer; precedent?: Precedent; brief?: Brief; practice?: Practice; guide?: Guide; total?: number; words?: number; pages?: number };
export type Item = { id: number; kind: 'case' | 'check' | 'reading' | 'ask' | 'precedent' | 'brief' | 'practice' | 'guidance'; ref: string | null; title: string; data: SavedData | null; seen_at: string };

const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

/** Rebuilds the list from what the browser sent, keeping only the parts we know. */
export function cleanCites(v: unknown, isCase: (id: string) => boolean): SavedCite[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 200).flatMap((c) => {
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
