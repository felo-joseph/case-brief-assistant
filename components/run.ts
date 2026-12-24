// For the slow tools. Each try gets its own number, and the server saves the finished result under it. If the connection drops,
// or the page reloads halfway, the result is picked up instead of lost.
import { post, type Sent } from './problem';

export type Tool = 'ask' | 'precedent' | 'guidance';
type Kept = { run: string; at: number };
const WAIT = 230_000, key = (t: Tool) => `run-${t}`;
const keep = (t: Tool, k: Kept | null) => { try { if (k) sessionStorage.setItem(key(t), JSON.stringify(k)); else sessionStorage.removeItem(key(t)); } catch { /* storage is off */ } };
/** A try from this tab that never showed its result. */
export function unfinished(t: Tool): Kept | null {
  try { const k = JSON.parse(sessionStorage.getItem(key(t)) ?? 'null') as Kept | null; if (k && typeof k.run === 'string' && Date.now() - k.at < WAIT) return k; keep(t, null); } catch { /* storage is off */ }
  return null;
}
/** Checks every few seconds until the result is there or it is too late. */
export async function pickUp<T>(t: Tool, k: Kept): Promise<(T & { title: string }) | null> {
  while (Date.now() - k.at < WAIT) {
    try {
      const r = await fetch(`/api/run?id=${k.run}`), j = await r.json();
      if (r.ok && j.data) { keep(t, null); return { ...j.data, title: j.title, saved: true } as T & { title: string }; }
      if (r.status === 401 || r.status === 400) break;
    } catch { /* still offline */ }
    await new Promise((r) => setTimeout(r, 4000));
  }
  keep(t, null);
  return null;
}
export async function work<T>(t: Tool, url: string, body: object, fallback: string): Promise<Sent<T>> {
  const k = { run: `run-${Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('')}`, at: Date.now() };
  keep(t, k);
  const r = await post<T>(url, { ...body, run: k.run }, fallback);
  if ('ok' in r || !r.lost) { keep(t, null); return r; }
  // A page that is reloading cuts its own connection first. Waiting a moment means a reload never gets to forget the try.
  const quick = Date.now() - k.at < 3000;
  await new Promise((r) => setTimeout(r, 1500));
  // A failure in the first moments of a page that is staying put means it never got there, so there is nothing to wait for.
  if (quick) { keep(t, null); return r; }
  const got = await pickUp<T>(t, k);
  return got ? { ok: got } : r;
}
