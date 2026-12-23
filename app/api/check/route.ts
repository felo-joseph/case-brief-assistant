import { badRequest, json, say } from '@/lib/api';
import { viewer } from '@/lib/auth';
import { checkAll } from '@/lib/check';
import { tooFast } from '@/lib/brake';
import { reporterInfo, type FoundCite } from '@/lib/cite-parse';

export const maxDuration = 60;
const MAX = 40;
const bad = (status: number, error: string) => say(status, { error });

const int = (n: unknown, max: number) => (Number.isInteger(n) && (n as number) > 0 && (n as number) <= max ? (n as number) : null);

export async function POST(req: Request) {
  if (badRequest(req)) return bad(403, 'We could not read that request.');
  const { full, user } = await viewer();
  if (!full) return bad(401, 'Log in to check citations.');
  if (tooFast(`check:${user?.id ?? 'local'}`, 40)) return bad(429, 'That is a lot of checks in one minute. Wait a moment and try again.');
  const list = (await json(req, 20_000))?.cites;
  if (!Array.isArray(list) || !list.length) return bad(400, 'No citations to check.');
  if (list.length > MAX) return bad(400, `Check up to ${MAX} citations at a time.`);
  const cites: FoundCite[] = [];
  for (const c of list) {
    const vol = int(c?.vol, 9999), page = int(c?.page, 99999);
    const info = typeof c?.reporter === 'string' && c.reporter.length < 40 ? reporterInfo(c.reporter) : null;
    if (!vol || !page || !info) return bad(400, 'One of those citations is not in a form we can check.');
    cites.push({ raw: `${vol} ${info.label} ${page}`, vol, page, reporter: info.label, name: typeof c.name === 'string' ? c.name.slice(0, 200) : null, year: int(c.year, 2100) });
  }
  return say(200, { results: await checkAll(cites) });
}
