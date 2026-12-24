// Step 1 of the wide library: reads the list of cases in every volume of the main federal and state books from Harvard's
// free collection (case.law, no restrictions on use) and keeps one short line for each case. Safe to stop and start again.
import fs from 'node:fs';
export const BOOKS = 'us f2d f3d f-supp f-supp-2d f-supp-3d a2d a3d p2d p3d ne2d ne3d nw2d se2d so2d so3d sw2d sw3d ny ny-2d ny3d mass ill-2d ohio-st-2d ohio-st-3d cal-2d cal-3d cal-4th va nc ga sc w-va ind ariz ark cal cal-app-2d cal-app-3d cal-app-4th cal-5th conn conn-app haw idaho ill ill-app-3d iowa kan kan-app-2d md md-app mich mich-app minn mont neb nev nh nj nj-super njl nm or or-app pa tenn vt wash wash-2d wash-app wis wis-2d'.split(' ');
export const BASE = 'https://static.case.law', DIR = '.cache/wide';
export async function pool(items, size, fn) { let i = 0; await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) await fn(items[i++]); })); }
export async function get(url) { for (let t = 0; ; t++) { try { const r = await fetch(url, { signal: AbortSignal.timeout(60_000) }); if (r.status === 404) return null; if (r.ok) return await r.json(); throw new Error(String(r.status)); } catch (e) { if (t >= 4) throw new Error(`${url} ${e.message}`); await new Promise((r) => setTimeout(r, 1000 * 2 ** t)); } } }
if (process.argv[1].endsWith('wide-scan.mjs')) {
  fs.mkdirSync(DIR, { recursive: true });
  const out = `${DIR}/meta.jsonl`, seen = `${DIR}/done.txt`, had = new Set(fs.existsSync(seen) ? fs.readFileSync(seen, 'utf8').split('\n') : []);
  const vols = (await get(`${BASE}/VolumesMetadata.json`)).filter((v) => BOOKS.includes(v.reporter_slug)).map((v) => `${v.reporter_slug}/${v.volume_folder}`).filter((k) => !had.has(k));
  let n = 0, kept = 0; const failed = [];
  await pool(vols, 16, async (k) => {
    try {
      const list = (await get(`${BASE}/${k}/CasesMetadata.json`)) ?? [];
      const rows = list.filter((c) => c.analysis?.word_count >= 700 && c.analysis.word_count <= 25000 && /^\d+$/.test(c.first_page)).map((c) => JSON.stringify([k, c.file_name, c.name_abbreviation, c.citations.find((x) => x.type === 'official')?.cite ?? c.citations[0]?.cite, c.decision_date, c.court?.name, c.jurisdiction?.name_long, +c.first_page, +c.last_page || +c.first_page, c.analysis.word_count, c.analysis.pagerank?.raw ?? 0, c.analysis.ocr_confidence]));
      if (rows.length) fs.appendFileSync(out, rows.join('\n') + '\n'); fs.appendFileSync(seen, `${k}\n`); kept += rows.length;
    } catch (e) { failed.push(e.message); }
    if (++n % 500 === 0) console.log(`${n}/${vols.length} volumes, ${kept} cases`);
  });
  console.log(`done ${n} volumes, ${kept} cases, ${failed.length} failed`, failed.slice(0, 3));
}
