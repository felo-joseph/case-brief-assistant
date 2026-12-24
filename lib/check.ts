import { byCite, db } from './db';
import { wideInfo } from './wide';
import { compareNames, reporterInfo, type FoundCite } from './cite-parse';

export type CheckStatus = 'found' | 'mismatch' | 'notfound' | 'unchecked';
export type CheckResult = { cite: string; name: string | null; status: CheckStatus; message: string; actual?: { name: string; cite: string; year: number; url: string; inLibrary: string | null }; warning?: string; search: string };
type Row = { page: number; last: number; year: number; name: string; url: string };
type Volume = { rows: Row[]; gaps: [number, number][] } | 'missing' | 'error';

const CAP = 'https://static.case.law';
export const searchLink = (c: Pick<FoundCite, 'raw' | 'name'>) => `https://www.courtlistener.com/?q=${encodeURIComponent(`"${c.raw}"`)}`;

function usVolume(vol: number): Volume {
  const rows = db().prepare('SELECT page, seq, last, year, name, url FROM us WHERE vol = ? ORDER BY page').all(vol);
  if (!rows.length) return 'missing';
  const pad = (n: unknown, l: number) => String(n).padStart(l, '0');
  return {
    rows: rows.map((r) => ({ page: r.page as number, last: (r.last ?? r.page) as number, year: r.year as number, name: r.name as string, url: (r.url as string)?.startsWith('http') ? (r.url as string) : `${CAP}/us/${vol}/html/${r.url ?? `${pad(r.page, 4)}-${pad(r.seq, 2)}`}.html` })),
    gaps: vol >= 573 ? [[0, 99999]] : (db().prepare('SELECT a, b FROM gaps WHERE vol = ?').all(vol).map((g) => [g.a, g.b]) as [number, number][]),
  };
}

// Other courts are looked up in Harvard's public files when asked for. Only a
// volume number is sent, never the reader's text.
const cache = new Map<string, Promise<Volume>>();
function remoteVolume(slug: string, vol: number): Promise<Volume> {
  const k = `${slug}/${vol}`;
  const old = cache.get(k);
  if (old) return old;
  const load = (async (): Promise<Volume> => {
    try {
      const r = await fetch(`${CAP}/${k}/CasesMetadata.json`, { signal: AbortSignal.timeout(20000), cache: 'no-store' });
      if (r.status === 404) return 'missing';
      if (!r.ok) return 'error';
      const list = (await r.json()) as { name_abbreviation: string; decision_date: string; first_page: string; last_page: string; file_name: string }[];
      const rows = list.filter((c) => /^\d+$/.test(c.first_page)).map((c) => ({ page: +c.first_page, last: +c.last_page || +c.first_page, year: +c.decision_date.slice(0, 4), name: c.name_abbreviation, url: `${CAP}/${k}/html/${c.file_name}.html` })).sort((a, b) => a.page - b.page);
      if (!rows.length) return 'missing';
      const gaps: [number, number][] = [];
      let end = rows[0].page - 1;
      if (end > 12) gaps.push([1, end]);
      for (const x of rows) { if (x.page - end > 4) gaps.push([end + 1, x.page - 1]); end = Math.max(end, x.last); }
      gaps.push([end + 1, 99999]);
      return { rows, gaps };
    } catch { return 'error'; }
  })();
  cache.set(k, load);
  if (cache.size > 24) cache.delete(cache.keys().next().value!);
  load.then((v) => { if (v === 'error') cache.delete(k); });
  return load;
}

export function judge(c: FoundCite, v: Volume): CheckResult {
  const base = { cite: c.raw, name: c.name, search: searchLink(c) };
  const cannot = (message: string): CheckResult => ({ ...base, status: 'unchecked', message });
  if (v === 'error') return cannot("Harvard's case files did not answer in time. Try again in a minute.");
  if (v === 'missing') return cannot('This volume is not in the free collections we can check. Look it up in your library database.');
  const show = (r: Row) => {
    const at = r.url.match(/([a-z0-9-]+)\/(\d+)\/html\/([\d-]+)\.html$/), lib = byCite(c.reporter, c.vol, r.page) ?? (at && wideInfo(`${at[1]}-${at[2]}-${at[3]}`));
    return { name: lib?.name ?? r.name, cite: `${c.vol} ${c.reporter} ${r.page}`, year: r.year, url: r.url, inLibrary: lib ? lib.id : null, later: lib?.later[0] };
  };
  const strip = ({ later: _, ...a }: ReturnType<typeof show>) => a;
  const here = v.rows.filter((r) => r.page === c.page);
  if (here.length) {
    if (!c.name) {
      const a = show(here[0]);
      return { ...base, status: 'found', message: here.length > 1 ? `${here.length} cases start on this page. The first is shown. You did not give a case name, so make sure it is the one you mean.` : 'This citation is real. You did not give a case name, so make sure this is the case you mean.', actual: strip(a) };
    }
    const scored = here.map((r) => { const a = show(r); const s = [compareNames(c.name!, r.name), compareNames(c.name!, a.name)]; return { a, s: s.includes('both') ? 2 : s.includes('one') ? 1 : 0 }; }).sort((x, y) => y.s - x.s);
    const { a, s } = scored[0];
    if (s === 2) {
      const later = a.later;
      const verb = later && { overruled: 'overruled', partly: 'overruled in part', limited: 'limited', replaced: 'replaced' }[later.kind];
      const wrongYear = c.year && Math.abs(c.year - a.year) > 1 ? ` The year looks wrong: our source says ${a.year}, not ${c.year}.` : '';
      return { ...base, status: 'found', message: `The name and citation match a real case.${wrongYear}`, actual: strip(a), ...(later ? { warning: `Real, but later ${verb}${later.source === 'table' ? ' in whole or in part' : ''} by ${later.by}.` } : {}) };
    }
    return { ...base, status: 'mismatch', message: s === 1 ? 'Only part of the name matches the case at this citation. Check both.' : 'This citation belongs to a different case.', actual: strip(a) };
  }
  const inside = v.rows.find((r) => r.page < c.page && r.last >= c.page);
  if (inside) {
    const a = show(inside);
    const ok = c.name && compareNames(c.name, inside.name) === 'both';
    return { ...base, status: 'mismatch', message: ok ? `Right case, wrong starting page. It begins at page ${inside.page}.` : `No case starts on this page. It falls in the middle of the case below.`, actual: strip(a) };
  }
  if (v.gaps.some(([a, b]) => c.page >= a && c.page <= b)) return cannot('Our copy of this volume does not cover this page, so we cannot say either way.');
  return { ...base, status: 'notfound', message: 'We have this volume and no case starts at this page. That is a strong warning sign, but not proof that the case is fake. Look it up before you use it.' };
}

export async function checkAll(cites: FoundCite[]): Promise<CheckResult[]> {
  const vols = new Map<string, Promise<Volume>>();
  let remote = 0;
  const get = (c: FoundCite): Promise<Volume> | null => {
    const info = reporterInfo(c.reporter);
    if (!info) return null;
    const k = `${info.slugs[0]}/${c.vol}`;
    if (!vols.has(k)) {
      if (info.slugs[0] === 'us') vols.set(k, Promise.resolve(usVolume(c.vol)));
      else if (remote++ < 6) vols.set(k, (async () => {
        for (const s of info.slugs) { const v = await remoteVolume(s, c.vol); if (v !== 'missing') return v; }
        return 'missing' as const;
      })());
      else return null;
    }
    return vols.get(k)!;
  };
  return Promise.all(cites.map(async (c) => {
    const v = get(c);
    if (!v) return { cite: c.raw, name: c.name, status: 'unchecked' as const, message: 'Too many different books in one go. Check this one on its own.', search: searchLink(c) };
    return judge(c, await v);
  }));
}
