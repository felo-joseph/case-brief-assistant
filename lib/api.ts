import 'server-only';
import { storable } from './clean-text';
// Small helpers every form and tool on the server uses.
export const say = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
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
