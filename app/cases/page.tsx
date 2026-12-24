import type { Metadata } from 'next';
import Link from 'next/link';
import { CaseLine, LaterTag, OpinionTag, PageHead, SearchBox } from '@/components/ui';
import { SignUpWall } from '@/components/sign-up-wall';
import { CaseTabs } from '@/components/case-tabs';
import { viewer } from '@/lib/auth';
import { usage } from '@/lib/usage';
import { COLLECTIONS } from '@/lib/collections';
import { FROM, fromOf, isTop, shortCourt, type From } from '@/lib/courts';
import { allCases, countAll, countCourts, getMany, search } from '@/lib/db';
import { wideFind } from '@/lib/wide';
import { nice } from '@/lib/marks-view';

export const metadata: Metadata = { title: 'Cases' };

function Snippet({ text, q }: { text: string; q: string }) {
  const words = (q.match(/[\p{L}\p{N}]+/gu) ?? []).filter((w) => w.length > 2).map((w) => w.slice(0, Math.max(4, w.length - 2)));
  if (!words.length) return <>{text.slice(0, 340)}</>;
  const re = new RegExp(`\\b(?:${words.join('|')})[\\p{L}]*`, 'giu');
  const hits = [...text.matchAll(re)].map((m) => m.index);
  // Start where the most search words sit close together.
  const best = hits.reduce((a, h) => { const n = hits.filter((x) => x >= h && x < h + 300).length; return n > a.n ? { h, n } : a; }, { h: 0, n: 0 });
  let from = Math.max(0, best.h - 70);
  if (from) from = text.indexOf(' ', from) + 1;
  const cut = text.slice(from, from + 360).replace(/\s\S*$/, '');
  const out: React.ReactNode[] = [];
  let i = 0;
  for (const m of cut.matchAll(re)) { out.push(cut.slice(i, m.index), <mark key={m.index} className="bg-[#ffe58a]">{m[0]}</mark>); i = m.index + m[0].length; }
  out.push(cut.slice(i));
  return <>{from > 0 && '… '}{out}{from + cut.length < text.length && ' …'}</>;
}

type Q = { q?: string | string[]; own?: string; from?: string; letter?: string };
export default async function Cases({ searchParams }: { searchParams: Promise<Q> }) {
  const p = await searchParams;
  const q = String(Array.isArray(p.q) ? p.q[0] : p.q ?? '').slice(0, 200).trim();
  const own = p.own === '1';
  const from = (['us', 'fed', 'state'] as const).find((f) => f === p.from);
  const { full, user } = await viewer(), pro = user ? (await usage())?.pro : false;
  const n = countCourts();
  const hits = q && full ? search(q, own, 20, from) : [], more = q && full ? wideFind(q, from, 30).filter((c) => !hits.some((h) => h.info.id === c.id)) : [];
  const link = (o: Partial<Record<keyof Q, string>>) => { const s = new URLSearchParams(Object.entries({ q, own: own ? '1' : '', from: from ?? '', ...o }).filter(([, v]) => v)); return `/cases${s.size ? `?${s}` : ''}`; };
  const list = full && !q ? allCases().filter((c) => !from || fromOf(c) === from) : [];
  const first = (name: string) => { const l = name[0].toUpperCase(); return /[A-Z]/.test(l) ? l : '#'; };
  const letters = [...new Set(list.map((c) => first(c.name)))].sort();
  const letter = letters.find((l) => l === p.letter);
  const chip = 'inline-flex min-h-11 items-center rounded-xl border-2 border-line px-4 font-semibold hover:bg-tint aria-[current=true]:border-(--c) aria-[current=true]:bg-(--c) aria-[current=true]:text-white';
  return (
    <>
      <PageHead id="cases" title="Cases" tabs={pro && <CaseTabs at="find" />}>Search {countAll().toLocaleString('en-US')} cases by name, citation or topic. Put a phrase in quotation marks to match it exactly.</PageHead>
      <div className="wrap">
        {full ? <><div className="max-w-3xl"><SearchBox q={q} courtOnly={own} from={from} /></div>
          <nav aria-label="Which courts" className="mt-5 flex flex-wrap gap-2"><Link className={chip} aria-current={!from} href={link({ from: '' })}>All courts</Link>{(Object.keys(FROM) as From[]).map((f) => <Link key={f} className={chip} aria-current={from === f} href={link({ from: f })}>{FROM[f]} ({n[f].toLocaleString('en-US')})</Link>)}</nav></>
          : <SignUpWall title={q ? `Sign up free to search for \u201c${q.slice(0, 60)}\u201d` : 'Every case, free to read'} next={link({})}>An account opens every case in full, with dissents clearly labeled. It costs nothing.</SignUpWall>}
        {q && full ? (
          <section className="mt-8 max-w-3xl" aria-live="polite">
            <h2 className="text-2xl font-semibold">{hits.length ? `Best known results for \u201c${q}\u201d` : 'Nothing found'}</h2>
            {!hits.length && more.length > 0 && <p className="mt-2 max-w-[60ch] text-soft">None of our best known cases match. The ones below do.</p>}{!hits.length && !more.length && <p className="mt-2 max-w-[60ch] text-soft">No case in our library matches “{q}”{from && ` in ${FROM[from]}`}. No library has everything, so the case may still exist. <Link className="link" href="/check">Check a citation</Link> to look in far more books.</p>}
            <ol className="mt-4 divide-y divide-line border-y border-line">
              {hits.slice(0, more.length ? 8 : 20).map(({ info: c, passage: s }) => (
                <li key={c.id} className="py-5">
                  <Link href={`/cases/${c.id}`} className="font-body text-xl leading-snug font-semibold hover:underline">{c.name}</Link>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-soft">{c.cite} ({c.year}){!isTop(c) && <span className="font-semibold">{shortCourt(c)}</span>} <LaterTag later={c.later} /></p>
                  {s && <><p className="reading mt-3 text-[1.02rem]"><Snippet text={s.text} q={q} /></p>
                    <p className="mt-2 flex flex-wrap items-center gap-3 text-[15px]"><OpinionTag type={s.type} /><span className="text-soft">{nice(s.author)}</span><Link className="link" href={`/cases/${c.id}#p${s.page}`}>Read at page {s.page}</Link></p></>}
                </li>
              ))}
            </ol>
            {more.length > 0 && <><h2 className="mt-12 text-2xl font-semibold">More from every court</h2><p className="mt-1 text-soft">Decisions from federal courts and all 50 states. We have not checked these by hand.</p>
              <ul className="mt-4 divide-y divide-line border-y border-line">{more.map((c) => <li key={c.id} className="py-3"><Link prefetch={false} href={`/cases/${c.id}`} className="font-body text-lg leading-snug font-semibold hover:underline">{c.name}</Link><p className="flex flex-wrap gap-x-3 text-[15px] text-soft">{c.cite} ({c.year}) <span className="font-semibold">{shortCourt(c)}</span></p></li>)}</ul></>}
          </section>
        ) : (
          <>
            {!from && !letter && <section className="mt-12"><h2 className="text-3xl">Start with a subject</h2>
              <div className="mt-5 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">{COLLECTIONS.map((c) => <div key={c.title}><h3 className="border-b-2 border-ink pb-2 text-xl font-bold">{c.title}</h3><ul className="divide-y divide-line">{getMany(c.ids).map((x) => <li key={x.id}><CaseLine c={x} /></li>)}</ul></div>)}</div></section>}
            {full && <section id="all" className="mt-14 scroll-mt-28"><h2 className="text-3xl">{from ? `${FROM[from]}: best known` : 'Best known cases'}, A to Z</h2>
              <nav aria-label="First letter" className="mt-4 flex flex-wrap gap-1.5">{letters.map((l) => <Link key={l} className={`${chip} min-w-11 justify-center px-2!`} aria-current={letter === l} href={`${link({ letter: l })}#all`}>{l}</Link>)}</nav>
              {letter || list.length < 120 ? <ul className="mt-5 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">{list.filter((c) => !letter || first(c.name) === letter).map((c) => <li key={c.id} className="border-t border-line"><CaseLine c={c} /></li>)}</ul> : <p className="mt-4 text-soft">Pick a letter to see the cases.</p>}</section>}
          </>
        )}
      </div>
    </>
  );
}
