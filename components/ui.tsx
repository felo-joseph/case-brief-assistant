import Image from 'next/image';
import Link from 'next/link';
import { Icon } from './icons';
import { tool, type ToolId } from '@/lib/tools';
import { isTop, shortCourt } from '@/lib/courts';
import type { CaseInfo, Later } from '@/lib/db';

export function SearchBox({ q = '', courtOnly = false, big = false, from }: { q?: string; courtOnly?: boolean; big?: boolean; from?: string }) {
  return (
    <form action="/cases" role="search">
      {from && <input type="hidden" name="from" value={from} />}
      <div className="flex gap-2">
        <label htmlFor="q" className="sr-only">Search cases</label>
        <input id="q" name="q" type="search" defaultValue={q} maxLength={200} placeholder="Case or topic" className={`field ${big ? 'min-h-14 text-lg' : ''}`} />
        <button className={`btn ${big ? 'min-h-14 px-6' : ''}`}>Search</button>
      </div>
      {!big && <label className="mt-3 inline-flex min-h-11 items-center gap-2 text-[15px]"><input type="checkbox" name="own" value="1" defaultChecked={courtOnly} className="size-5 accent-brand" />Only search the Court&apos;s own opinions, not dissents or concurrences</label>}
    </form>
  );
}
export { OpinionTag } from './opinion-tag';
export const VERB: Record<Later['kind'], string> = { overruled: 'Overruled', partly: 'Overruled in part', limited: 'Limited', replaced: 'Replaced' };
export function LaterTag({ later }: { later: Later[] }) {
  if (!later.length) return null;
  return <span className="inline-block rounded border-2 border-other px-2 text-sm font-bold text-other">{VERB[later[0].kind]}{later[0].source === 'table' ? ' in whole or part' : ''}</span>;
}
export function CaseLine({ c }: { c: CaseInfo }) {
  return (
    <Link href={`/cases/${c.id}`} className="group block py-2.5">
      <span className="font-body text-lg leading-snug group-hover:underline">{c.name}</span>
      <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-soft">{c.cite} ({c.year}){!isTop(c) && <span>{shortCourt(c)}</span>} <LaterTag later={c.later} /></span>
    </Link>
  );
}
export const toolVars = (t: { color: string; tint: string }) => ({ '--c': t.color, '--t': t.tint }) as React.CSSProperties;
export function Steps({ id }: { id: ToolId }) {
  return <ol className="grid gap-3 sm:grid-cols-3">{tool(id).steps.map((s, i) => <li key={s} className="flex items-center gap-3 font-semibold leading-snug"><span className="grid size-9 flex-none place-items-center rounded-full bg-(--c) text-white">{i + 1}</span>{s}</li>)}</ol>;
}
const PHOTO: Partial<Record<ToolId, string>> = { cases: 'columns', ask: 'curtains', check: 'bench', precedent: 'steps', guidance: 'courtroom', practice: 'courtroom' };
export function PageHead({ title, id, steps = true, tabs, children }: { title: string; id?: ToolId; steps?: boolean; tabs?: React.ReactNode; children: React.ReactNode }) {
  const t = id && tool(id);
  return (
    <div data-tool={id} className="dots relative mb-10 overflow-clip bg-(--t)" style={toolVars(t ?? { color: '#2b35a8', tint: '#e8eafc' })}>
      <div className="fade-left noprint absolute inset-y-0 right-0 hidden w-[38%] lg:block"><Image src={`/photos/${(id && PHOTO[id]) ?? 'columns'}.jpg`} alt="" fill sizes="40vw" className="object-cover" /></div>
      <div className="wrap relative py-10 sm:py-14"><div className="lg:max-w-[64%]">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {id && <span className="grid size-16 flex-none place-items-center rounded-[20px] bg-(--c) shadow-[0_14px_24px_-14px_var(--c)] text-white"><Icon name={id} size={34} /></span>}
          <div><h1 className="text-4xl font-extrabold sm:text-5xl">{title}</h1><p className="mt-3 max-w-[62ch] text-lg">{children}</p></div>
        </div>
        {id && steps && <div className="mt-8 border-t border-ink/15 pt-6"><Steps id={id} /></div>}
      </div></div>
      {tabs && <div className="wrap relative">{tabs}</div>}
    </div>
  );
}
