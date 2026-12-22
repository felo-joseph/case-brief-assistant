import { checkAll } from '@/lib/check';
import { reporterInfo, type FoundCite } from '@/lib/cite-parse';

export const maxDuration = 60;
const MAX = 40;

// A light brake per server. The real per-person limits come with accounts.
const recent = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now();
  const list = (recent.get(ip) ?? []).filter((t) => now - t < 60_000);
  list.push(now);
  recent.delete(ip);
  recent.set(ip, list);
  if (recent.size > 2000) recent.delete(recent.keys().next().value!);
  return list.length > 20;
}
const fail = (status: number, error: string) => Response.json({ error }, { status });
const int = (n: unknown, max: number) => (Number.isInteger(n) && (n as number) > 0 && (n as number) <= max ? (n as number) : null);

export async function POST(req: Request) {
  if (tooMany(req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local')) return fail(429, 'That is a lot of checks in one minute. Wait a moment and try again.');
  const text = await req.text();
  if (text.length > 20_000) return fail(413, 'That is too much at once.');
  let list: unknown;
  try { list = JSON.parse(text)?.cites; } catch { return fail(400, 'We could not read that request.'); }
  if (!Array.isArray(list) || !list.length) return fail(400, 'No citations to check.');
  if (list.length > MAX) return fail(400, `Check up to ${MAX} citations at a time.`);
  const cites: FoundCite[] = [];
  for (const c of list) {
    const vol = int(c?.vol, 9999), page = int(c?.page, 99999);
    const info = typeof c?.reporter === 'string' && c.reporter.length < 40 ? reporterInfo(c.reporter) : null;
    if (!vol || !page || !info) return fail(400, 'One of those citations is not in a form we can check.');
    cites.push({ raw: `${vol} ${info.label} ${page}`, vol, page, reporter: info.label, name: typeof c.name === 'string' ? c.name.slice(0, 200) : null, year: int(c.year, 2100) });
  }
  return Response.json({ results: await checkAll(cites) }, { headers: { 'Cache-Control': 'no-store' } });
}
