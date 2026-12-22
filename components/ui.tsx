import Link from 'next/link';
import { OPINION } from '@/lib/marks-view';
import type { CaseInfo, Later, OpinionType } from '@/lib/db';

export function SearchBox({ q = '', courtOnly = false, big = false }: { q?: string; courtOnly?: boolean; big?: boolean }) {
  return (
    <form action="/cases" role="search">
      <div className="flex gap-2">
        <label htmlFor="q" className="sr-only">Search Supreme Court cases</label>
        <input id="q" name="q" type="search" defaultValue={q} maxLength={200} placeholder="Name, citation or topic" className={`field ${big ? 'min-h-14 text-lg' : ''}`} />
        <button className={`btn ${big ? 'min-h-14 px-6' : ''}`}>Search</button>
      </div>
      {!big && <label className="mt-3 inline-flex min-h-11 items-center gap-2 text-[15px]"><input type="checkbox" name="court" value="1" defaultChecked={courtOnly} className="size-5 accent-navy" />Only search the Court&apos;s own opinions, not dissents or concurrences</label>}
    </form>
  );
}
export function OpinionTag({ type }: { type: OpinionType }) {
  return <span className="inline-block rounded px-2 py-0.5 text-sm font-semibold text-white" style={{ background: OPINION[type].color }}>{OPINION[type].label}</span>;
}
export const VERB: Record<Later['kind'], string> = { overruled: 'Overruled', limited: 'Limited', replaced: 'Replaced' };
export function LaterTag({ later }: { later: Later[] }) {
  if (!later.length) return null;
  return <span className="inline-block rounded border-2 border-oxblood px-2 text-sm font-bold text-oxblood">{VERB[later[0].kind]}{later[0].source === 'table' ? ' in whole or part' : ''}</span>;
}
export function CaseLine({ c }: { c: CaseInfo }) {
  return (
    <Link href={`/cases/${c.id}`} className="group block py-2.5">
      <span className="font-body text-lg leading-snug group-hover:underline">{c.name}</span>
      <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-soft">{c.cite} ({c.year}) <LaterTag later={c.later} /></span>
    </Link>
  );
}
export function SampleNote({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border-2 border-dashed border-brass bg-tint px-4 py-3 text-[15px]"><strong>Sample only.</strong> {children}</p>;
}
export function PageHead({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="wrap pt-10 pb-6 sm:pt-14"><h1 className="text-4xl font-semibold sm:text-5xl">{title}</h1><p className="mt-3 max-w-[62ch] text-lg text-soft">{children}</p></div>;
}
