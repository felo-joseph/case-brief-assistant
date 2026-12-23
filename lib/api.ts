import 'server-only';
// Small helpers every form and tool on the server uses.
export const say = (status: number, body: object) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const ours = (req: Request) => { const from = req.headers.get('sec-fetch-site'); return !from || from === 'same-origin'; };
export const badRequest = (req: Request) => !ours(req) || !req.headers.get('content-type')?.startsWith('application/json');
export const badForm = (req: Request) => { const o = req.headers.get('origin'), h = req.headers.get('x-forwarded-host') ?? req.headers.get('host'); return !ours(req) || (o !== null && (!URL.canParse(o) || new URL(o).host !== h)); };
export async function json(req: Request, max: number): Promise<Record<string, unknown> | null> {
  const t = await req.text();
  if (t.length > max) return null;
  try { const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; } catch { return null; }
}
