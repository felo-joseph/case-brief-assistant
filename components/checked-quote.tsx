import Link from 'next/link';
import { OpinionTag } from './ui';
import { findQuote, getInfo } from '@/lib/db';
import { nice } from '@/lib/marks-view';
import type { Quote } from '@/lib/samples';

/** Shows a quote only if those exact words are in the case. */
export function CheckedQuote({ q }: { q: Quote }) {
  const c = getInfo(q.id);
  const at = c && findQuote(q.id, q.text);
  if (!c || !at) return <p className="mt-2 text-[15px] text-oxblood">We removed a quote here because we could not find it in the case.</p>;
  return (
    <figure className="mt-3">
      <blockquote className="reading text-[1.05rem]">“{q.text}”</blockquote>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]"><OpinionTag type={at.type} /><span>{nice(at.author)}, <Link className="link" href={`/cases/${c.id}#p${at.page}`}>{c.name}, {c.cite}, page {at.page} ({c.year})</Link></span></figcaption>
    </figure>
  );
}
