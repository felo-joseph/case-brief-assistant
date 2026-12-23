import Image from 'next/image';
import Link from 'next/link';
import { Icon } from './icons';
import { tool, type ToolId } from '@/lib/tools';
import { OPINION } from '@/lib/marks-view';
import type { CaseInfo, Later, OpinionType } from '@/lib/db';

export function SearchBox({ q = '', courtOnly = false, big = false }: { q?: string; courtOnly?: boolean; big?: boolean }) {
  return (
    <form action="/cases" role="search">
      <div className="flex gap-2">
        <label htmlFor="q" className="sr-only">Search Supreme Court cases</label>
        <input id="q" name="q" type="search" defaultValue={q} maxLength={200} placeholder="Case or topic" className={`field ${big ? 'min-h-14 text-lg' : ''}`} />
        <button className={`btn ${big ? 'min-h-14 px-6' : ''}`}>Search</button>
      </div>
      {!big && <label className="mt-3 inline-flex min-h-11 items-center gap-2 text-[15px]"><input type="checkbox" name="court" value="1" defaultChecked={courtOnly} className="size-5 accent-brand" />Only search the Court&apos;s own opinions, not dissents or concurrences</label>}
    </form>
  );
}
export function OpinionTag({ type }: { type: OpinionType }) {
  return <span className="inline-block rounded px-2 py-0.5 text-sm font-semibold text-white" style={{ background: OPINION[type].color }}>{OPINION[type].label}</span>;
}
export const VERB: Record<Later['kind'], string> = { overruled: 'Overruled', partly: 'Overruled in part', limited: 'Limited', replaced: 'Replaced' };
export function LaterTag({ later }: { later: Later[] }) {
  if (!later.length) return null;
  return <span className="inline-block rounded border-2 border-other px-2 text-sm font-bold text-other">{VERB[later[0].kind]}{later[0].source === 'table' ? ' in whole or part' : ''}</span>;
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
  return <p className="rounded-xl bg-[#fbf0d5] px-5 py-4"><strong>Sample only.</strong> {children}</p>;
}
export const toolVars = (t: { color: string; tint: string }) => ({ '--c': t.color, '--t': t.tint }) as React.CSSProperties;
export function Steps({ id }: { id: ToolId }) {
  return <ol className="grid gap-3 sm:grid-cols-3">{tool(id).steps.map((s, i) => <li key={s} className="flex items-center gap-3 font-semibold leading-snug"><span className="grid size-9 flex-none place-items-center rounded-full bg-(--c) text-white">{i + 1}</span>{s}</li>)}</ol>;
}
const PHOTO: Partial<Record<ToolId, string>> = { cases: 'columns', ask: 'curtains', both: 'courtroom', flip: 'cleveland', check: 'bench', read: 'facade', precedent: 'steps' };
export function PageHead({ title, id, children }: { title: string; id?: ToolId; children: React.ReactNode }) {
  const t = id && tool(id);
  return (
    <div data-tool={id} className="relative mb-10 overflow-clip bg-(--t)" style={toolVars(t ?? { color: '#1c3768', tint: '#e6ecf7' })}>
      <div className="fade-left noprint absolute inset-y-0 right-0 hidden w-[38%] lg:block"><Image src={`/photos/${(id && PHOTO[id]) ?? 'columns'}.jpg`} alt="" fill sizes="40vw" className="object-cover" /></div>
      <div className="wrap relative py-10 sm:py-14"><div className="lg:max-w-[64%]">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          {id && <span className="grid size-16 flex-none place-items-center rounded-2xl bg-(--c) text-white"><Icon name={id} size={34} /></span>}
          <div><h1 className="text-4xl font-extrabold sm:text-5xl">{title}</h1><p className="mt-3 max-w-[62ch] text-lg">{children}</p></div>
        </div>
        {id && <div className="mt-8 border-t border-ink/15 pt-6"><Steps id={id} /></div>}
      </div></div>
    </div>
  );
}
