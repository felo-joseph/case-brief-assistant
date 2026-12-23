import Link from 'next/link';
import { PACK_PRICE } from '@/lib/plans';
export type Trouble = { error: string; upgrade?: boolean; pack?: boolean };
/** One look for anything that went wrong. Points to Pro only when a personal limit was reached. */
export function Problem({ p }: { p: Trouble }) {
  return <div role="alert" className={`max-w-4xl rounded-xl border-2 p-5 ${p.upgrade || p.pack ? 'border-sun bg-[#fdf6e3]' : 'border-other bg-[#fbe9e9]'}`}><p>{p.error}</p>{p.upgrade && <p className="mt-3"><Link prefetch={false} className="btn bg-ink!" href="/pricing">See what Pro includes</Link></p>}{p.pack && <p className="mt-3"><Link prefetch={false} className="btn bg-ink!" href="/account#more">Add more for ${PACK_PRICE}</Link></p>}</div>;
}
/** Sends JSON to one of our own routes. Always comes back with an answer or a problem to show. */
export async function post<T>(url: string, body: object, fallback: string): Promise<{ ok: T } | { bad: Trouble }> {
  try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => null);
    return r.ok && j ? { ok: j as T } : { bad: { error: j?.error ?? fallback, upgrade: j?.upgrade === true, pack: j?.pack === true } };
  } catch { return { bad: { error: 'We could not reach the server. Check your connection and try again.' } }; }
}
