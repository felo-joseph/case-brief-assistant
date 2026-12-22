'use client';
import Link from 'next/link';
import type { CheckResult, CheckStatus } from '@/lib/check';
import { SignUpWall } from './sign-up-wall';
import { batches, type FoundCite } from '@/lib/cite-parse';

const LOOK: Record<CheckStatus, { stamp: string; color: string }> = {
  found: { stamp: 'Found', color: '#0b7a43' },
  mismatch: { stamp: "Doesn't match", color: '#9a5b00' },
  notfound: { stamp: 'Not found', color: '#a02a24' },
  unchecked: { stamp: 'Could not check', color: '#4c5870' },
};
export async function runCheck(cites: FoundCite[]): Promise<CheckResult[]> {
  const out: CheckResult[] = [];
  for (const part of batches(cites)) {
    const r = await fetch('/api/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cites: part }) });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j?.results) throw new Error(j?.error ?? 'The check did not finish. Try again.');
    out.push(...j.results);
    if (j.preview) break; // the free preview covers the first few only
  }
  return out;
}
export function CheckResults({ results, total, next }: { results: CheckResult[]; total: number; next: string }) {
  const n = (s: CheckStatus) => results.filter((r) => r.status === s).length;
  const parts = (['found', 'mismatch', 'notfound', 'unchecked'] as const).filter((s) => n(s)).map((s) => `${n(s)} ${{ found: 'found', mismatch: "didn't match", notfound: 'not found', unchecked: 'could not be checked' }[s]}`);
  return (
    <div>
      <p className="text-lg font-semibold">{parts.join(', ')}</p>
      <ul className="mt-3 divide-y divide-line border-y border-line">
        {results.map((r, i) => (
          <li key={i} className="grid gap-3 py-5 sm:grid-cols-[10.5rem_minmax(0,1fr)]">
            <div style={{ color: LOOK[r.status].color }}><span className="stamp">{LOOK[r.status].stamp}</span></div>
            <div>
              <p className="font-body text-lg leading-snug font-semibold [overflow-wrap:anywhere]">{r.name ? `${r.name}, ` : ''}{r.cite}</p>
              <p className="mt-1">{r.message}</p>
              {r.warning && <p className="mt-1 font-semibold text-other">{r.warning}</p>}
              {r.actual && <p className="mt-2 border-l-4 border-line pl-3 text-[15px]"><span className="text-soft">At this citation: </span>{r.actual.name}, {r.actual.cite} ({r.actual.year}). {r.actual.inLibrary && <><Link className="link" href={`/cases/${r.actual.inLibrary}`}>Read it here</Link> or </>}<a className="link" href={r.actual.url} target="_blank" rel="noreferrer">see the source</a></p>}
              {(r.status === 'notfound' || r.status === 'unchecked') && <p className="mt-2 text-[15px]"><a className="link" href={r.search} target="_blank" rel="noreferrer">Search CourtListener yourself</a></p>}
            </div>
          </li>
        ))}
      </ul>
      {total > results.length && <div className="mt-8"><SignUpWall title={`${total - results.length} more not checked yet`} next={next}>We looked up the first {results.length} of {total}. A free account checks up to 80 at a time.</SignUpWall></div>}
    </div>
  );
}
