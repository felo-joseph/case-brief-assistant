import 'server-only';
import { after } from 'next/server';
import { storable } from './clean-text';
// Small helpers every form and tool on the server uses.
export const say = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export type Reply = { status: number; body: object };
const OURS = { status: 500, body: { error: 'Something went wrong on our side. Try again in a moment.' } };
/** For slow work. A quick reply goes out as usual. A slow one starts early and sends a space every few seconds, because phones and
 *  school networks hang up on a quiet connection. The work also finishes, and is saved, if the person leaves the page. */
export async function hold(work: Promise<Reply>): Promise<Response> {
  const safe = work.catch((e): Reply => { console.error('slow work failed', (e as Error).name); return OURS; });
  after(() => safe.then(() => {}));
  const quick = await Promise.race([safe, new Promise<null>((r) => setTimeout(() => r(null), 8000))]);
  if (quick) return say(quick.status, quick.body);
  const code = new TextEncoder();
  let beat: ReturnType<typeof setInterval> | undefined;
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      const put = (s: string) => { try { c.enqueue(code.encode(s)); } catch { clearInterval(beat); } };
      put(' '); beat = setInterval(() => put(' '), 5000);
      void safe.then((r) => { clearInterval(beat); put(JSON.stringify(r.body)); try { c.close(); } catch { /* they left */ } });
    },
    cancel() { clearInterval(beat); },
  });
  return new Response(body, { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no' } });
}
/** The number the page gives each try, so a finished result can be picked up later. */
export const runId = (v: unknown) => (typeof v === 'string' && /^run-[a-z0-9]{20,26}$/.test(v) ? v : null);
const ours = (req: Request) => { const from = req.headers.get('sec-fetch-site'); return !from || from === 'same-origin'; };
export const badRequest = (req: Request) => !ours(req) || !req.headers.get('content-type')?.startsWith('application/json');
export const badForm = (req: Request) => { const o = req.headers.get('origin'), h = req.headers.get('x-forwarded-host') ?? req.headers.get('host'); return !ours(req) || (o !== null && (!URL.canParse(o) || new URL(o).host !== h)); };
/** Reads what was sent, and stops as soon as it is too long, so nobody can make us hold a huge message. */
export async function read(req: Request, max: number): Promise<string | null> {
  const from = req.body?.getReader(), parts: Uint8Array[] = [];
  let size = 0;
  if (from) for (;;) {
    const { done, value } = await from.read();
    if (done) break;
    size += value.length;
    if (size > max * 4) { await from.cancel().catch(() => {}); return null; } // one character is at most 4 bytes
    parts.push(value);
  }
  const t = Buffer.concat(parts).toString('utf8');
  return t.length > max ? null : t;
}
export async function json(req: Request, max: number): Promise<Record<string, unknown> | null> {
  try { const v = JSON.parse((await read(req, max)) ?? '', (_, x) => (typeof x === 'string' ? storable(x) : x)); return v && typeof v === 'object' ? v : null; } catch { return null; }
}
/** One field from a posted form. A broken form counts as an empty one. */
export const field = async (req: Request, name: string) => { try { return (await req.formData()).get(name); } catch { return null; } };
