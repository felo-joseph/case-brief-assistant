import type { Metadata } from 'next';
import Link from 'next/link';
import { CaseLine, LaterTag, OpinionTag, PageHead, SearchBox } from '@/components/ui';
import { allCases, countCases, search } from '@/lib/db';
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

export default async function Cases({ searchParams }: { searchParams: Promise<{ q?: string | string[]; court?: string }> }) {
  const p = await searchParams;
  const q = String(Array.isArray(p.q) ? p.q[0] : p.q ?? '').slice(0, 200).trim();
  const court = p.court === '1';
  const hits = q ? search(q, court) : [];
  return (
    <>
      <PageHead id="cases" title="Cases">Search {countCases()} U.S. Supreme Court cases by name, citation, or the words inside them. Put a phrase in quotation marks to match it exactly.</PageHead>
      <div className="wrap">
        <div className="max-w-3xl"><SearchBox q={q} courtOnly={court} /></div>
        {q ? (
          <section className="mt-8 max-w-3xl" aria-live="polite">
            <h2 className="text-2xl font-semibold">{hits.length ? `Results for “${q}”` : 'Nothing found'}</h2>
            {!hits.length && <p className="mt-2 max-w-[60ch] text-soft">No case in our library matches “{q}”. The library is only part of the Supreme Court&apos;s work, so the case may still exist. <Link className="link" href="/check">Check a citation</Link> against all volumes instead.</p>}
            <ol className="mt-4 divide-y divide-line border-y border-line">
              {hits.map(({ info: c, passage: s }) => (
                <li key={c.id} className="py-5">
                  <Link href={`/cases/${c.id}`} className="font-body text-xl leading-snug font-semibold hover:underline">{c.name}</Link>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-soft">{c.cite} ({c.year}) <LaterTag later={c.later} /></p>
                  {s && <><p className="reading mt-3 text-[1.02rem]"><Snippet text={s.text} q={q} /></p>
                    <p className="mt-2 flex flex-wrap items-center gap-3 text-[15px]"><OpinionTag type={s.type} /><span className="text-soft">{nice(s.author)}</span><Link className="link" href={`/cases/${c.id}#p${s.page}`}>Read at page {s.page}</Link></p></>}
                </li>
              ))}
            </ol>
          </section>
        ) : (
          <section className="mt-10"><h2 className="text-2xl font-semibold">All cases, A to Z</h2>
            <ul className="mt-3 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">{allCases().map((c) => <li key={c.id} className="border-t border-line"><CaseLine c={c} /></li>)}</ul></section>
        )}
      </div>
    </>
  );
}
