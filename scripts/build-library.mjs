// Builds data/library.db: the case library, its search index, and an index of
// every U.S. Supreme Court citation we can check. Run: npm run library:build
// Downloads are cached in .cache/ so a second run takes about a minute.
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants } from 'node:zlib';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { INCOMPLETE, LABELS, LANDMARKS, LOST_PAGES, NAMES, RECENT, RECORD_DATES, SCAN_FIXES, SIGNED } from './landmarks.mjs';
import { MORE, MORE_RECENT, OTHER, OTHER_NAMES, SKIP } from './more-cases.mjs';
import { TREATMENTS } from './treatments.mjs';
import { splitOther } from './lib/other-courts.mjs';
import { parseCap, decode } from './lib/cap-html.mjs';
import { openPdf, readPage } from './lib/scotus-pdf.mjs';
import { findStart, parseOpinions, pageLines, headerPage } from './lib/scotus-opinions.mjs';
import { splitOpinions } from './lib/split.mjs';
import { loadScdb } from './lib/scdb.mjs';
import { plain } from '../lib/marks.mjs';

const CACHE = '.cache';
const CAP = 'https://static.case.law/us';
const COURT = 'https://www.supremecourt.gov/opinions';
const CAP_TOTAL = 960;
const FIRST_VOL = 2;
const LAST_CAP_VOL = 572;
// From here on, Harvard's page numbers come from a different set of books.
const FIRST_COURT_VOL = 569;
const VOLUMES = [
  ...Array.from({ length: 19 }, (_, i) => ({ file: `${569 + i}`, url: `${COURT}/boundvolumes/${569 + i}BV.pdf` })),
  ...['588US1PP_final', '588US2PP_final', '589US1PP_web', '589US2PP_final', '590US1PP_web', '590US2PP_web', '591US1PP_web', '591US2PP_web', '592US1PP_web', '592US2PP', '593US1PP_Web', '593US2PP_Web']
    .map((n) => ({ file: `${n.slice(0, 3)}-${n[5]}`, url: `${COURT}/preliminaryprint/${n}.pdf` })),
];
const TERMS = [20, 21, 22, 23, 24, 25];

async function pool(items, size, fn) {
  const out = [];
  let i = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); } }));
  return out;
}
async function cached(file, url) {
  const p = path.join(CACHE, file);
  if (fs.existsSync(p) && fs.statSync(p).size) return p;
  fs.mkdirSync(path.dirname(p), { recursive: true });
  for (let t = 0; ; t++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(280000) });
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      fs.writeFileSync(p, Buffer.from(await r.arrayBuffer()));
      return p;
    } catch (e) { if (t === 2) throw e; }
  }
}
const cite = (v, p) => `${v} U.S. ${p}`;
const slug = (v, p) => `us-${v}-${p}`;
const tidy = (s) => s.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();
const problems = [];
// Lets people search for NLRB, FCC, NAACP and so on.
const acronyms = (name) => name.split(' v. ').map((p) => p.split(/[ -]/).filter((w) => /^[A-Z]/.test(w)).map((w) => w[0]).join('')).filter((a) => a.length > 2).join(' ');
// Running heads are in capitals, so rebuild ordinary case for display.
const SMALL = new Set(['v.', 'of', 'the', 'and', 'for', 'in', 'on', 'ex', 'rel.', 'to', 'et', 'al.']);
const titleCase = (s) => s.replace(/\bM c /g, 'MC').split(' ').map((w, i) => {
  if (i && SMALL.has(w.toLowerCase())) return w.toLowerCase();
  if (/^([A-Z]\.)+,?$|^(LLC|LLP|LP|NLRB|FTC|FCC|FERC|SEC|EPA|EEOC|II|III|IV|USA)[.,]?$/.test(w)) return w;
  return w.toLowerCase().replace(/(^|[-(&.])([a-z])/g, (_, p, c) => p + c.toUpperCase()).replace(/^Mc([a-z])/, (_, c) => 'Mc' + c.toUpperCase());
}).join(' ');

// 1. Every case Harvard lists, used both to choose cases and to check citations.
console.time('index');
const volumes = Array.from({ length: LAST_CAP_VOL - FIRST_VOL + 1 }, (_, i) => FIRST_VOL + i);
const index = [];
const all = [];
const gaps = [];
await pool(volumes, 8, async (v) => {
  const list = JSON.parse(fs.readFileSync(await cached(`meta/${v}.json`, `${CAP}/${v}/CasesMetadata.json`), 'utf8'));
  const spans = [];
  for (const c of list) {
    const official = c.citations.find((x) => x.type === 'official' && /^\d+ U\.S\. \d+$/.test(x.cite));
    if (!official) continue;
    const page = +official.cite.split(' ')[2];
    const row = { v, page, last: +c.last_page || page, name: tidy(c.name_abbreviation), year: +c.decision_date.slice(0, 4), file: c.file_name };
    index.push(row);
    spans.push([page, row.last]);
    all.push({ ...row, full: tidy(c.name), date: c.decision_date, words: c.analysis?.word_count ?? 0, rank: c.analysis?.pagerank?.raw ?? 0, pct: c.analysis?.pagerank?.percentile ?? 0 });
  }
  spans.sort((a, b) => a[0] - b[0]);
  let end = 0;
  for (const [a, b] of spans) { if (a - end > 12) gaps.push([v, end + 1, a - 1]); end = Math.max(end, b); }
  gaps.push([v, end + 1, 99999]);
});
console.timeEnd('index');

// 2. Choose: the landmark list first, then the most cited cases.
const chosen = new Map();
const pick = (c) => chosen.set(slug(c.v, c.page), c);
for (const l of [...LANDMARKS, ...MORE]) {
  const [v, , p] = l.cite.split(' ');
  const hit = all.filter((c) => c.v === +v && c.page === +p && `${c.name} ${c.full}`.toLowerCase().includes(l.must.toLowerCase())).sort((a, b) => b.words - a.words)[0];
  if (hit) pick(hit); else problems.push(`Listed case not in Harvard's files: ${l.cite} (${l.must})`);
}
for (const c of all.filter((c) => c.words > 1000 && c.v < FIRST_COURT_VOL && !INCOMPLETE.includes(cite(c.v, c.page)) && !SKIP.includes(cite(c.v, c.page))).sort((a, b) => b.rank - a.rank)) { if (chosen.size >= CAP_TOTAL - SKIP.length) break; if (!chosen.has(slug(c.v, c.page))) pick(c); }

// An outside record of every decision, used for dates, votes and labels.
const known = loadScdb();
const year = (d) => +d.slice(0, 4);
let redated = 0;
for (const r of index) {
  const k = known(cite(r.v, r.page), r.name);
  // Harvard often gives the year the Court's term began, not the decision's.
  if (k && k.score > 0 && year(k.date) !== r.year) { r.year = year(k.date); redated++; }
}

/** Splits text at pages missing from the scan and says so on the page. */
function markLost(opinions, lost) {
  const k = opinions.findIndex((o) => o.paras.some((p) => p.text.includes(`\uE000${lost.last + 1}\uE001`)));
  const o = opinions[k];
  const i = o.paras.findIndex((p) => p.text.includes(`\uE000${lost.last + 1}\uE001`));
  const [before, after] = o.paras[i].text.split(`\uE000${lost.last + 1}\uE001`);
  const gap = (page) => ({ page: String(page), gap: true, text: `Pages ${lost.first} and ${lost.last} are missing from Harvard's scan, so part of this opinion is not shown here. Read those pages in an official copy.` });
  const rest = [{ ...o.paras[i], page: String(lost.last + 1), text: `\uE000${lost.last + 1}\uE001${after}` }, ...o.paras.slice(i + 1)];
  const uses = new Set(rest.flatMap((p) => [...p.text.matchAll(/\uE002([^\uE003]*)\uE003/g)].map((m) => m[1])));
  const mine = { ...o, paras: [...o.paras.slice(0, i), ...(before.trim() ? [{ ...o.paras[i], text: before.trim() }] : []), gap(lost.first)], notes: o.notes.filter((n) => !uses.has(n.label)) };
  opinions.splice(k, 1, mine, { type: lost.type, author: lost.author, paras: [gap(lost.last), ...rest], notes: o.notes.filter((n) => uses.has(n.label)) });
}

console.time('harvard');
const cases = [];
await pool([...chosen.values()], 8, async (c) => {
  const url = `${CAP}/${c.v}/html/${c.file}.html`;
  const opinions = parseCap(fs.readFileSync(await cached(`cap/${c.v}-${c.file}.html`, url), 'utf8'), c.page, c.last > c.page ? c.last : Infinity);
  if (!opinions.length) { problems.push(`No opinion text: ${cite(c.v, c.page)} ${c.name}`); return; }
  const id = cite(c.v, c.page);
  const k = known(id, `${NAMES[id] ?? ''} ${c.name} ${c.full}`);
  if (!k?.score) problems.push(`No outside record: ${id} ${c.name}`);
  for (const [from, to] of SCAN_FIXES[id] ?? []) for (const p of opinions.flatMap((o) => o.paras)) if (plain(p.text).trim() === from) p.text = (p.text.match(/^\uE000[^\uE001]*\uE001/)?.[0] ?? '') + to;
  if (LOST_PAGES[id]) markLost(opinions, LOST_PAGES[id]);
  const split = splitOpinions(opinions, k?.bench);
  for (const o of split) o.type = LABELS[id]?.[o.author] ?? o.type;
  const lead = split.find((o) => /majority|plurality/.test(o.type));
  const wrote = k?.bench.find((b) => b.lead);
  if (SIGNED[id]) lead.author = SIGNED[id];
  else if (wrote && /^(the court)?$/i.test(lead.author)) lead.author = `${wrote.chief ? 'Chief ' : ''}Justice ${wrote.who}`;
  // Older files give only a month or a term.
  const date = k && (RECORD_DATES.includes(id) || c.date.length < 10 || year(k.date) !== year(c.date)) ? k.date : c.date;
  const last = Math.max(c.last, ...split.flatMap((o) => o.paras.map((p) => +p.page)));
  cases.push({ v: c.v, page: c.page, last, name: NAMES[id] ?? c.name, full: c.full, date, source: 'harvard', url, rank: c.rank, opinions: split });
});
console.timeEnd('harvard');

// 3. Newer decisions, from the Supreme Court's own files.
console.time('court');
const slips = [];
await pool(TERMS, 6, async (t) => {
  const html = fs.readFileSync(await cached(`terms/${t}.html`, `${COURT}/slipopinion/${t}`), 'utf8');
  for (const r of html.split(/<tr>/i)) {
    const l = r.match(/href=['"](\/opinions\/\d+pdf\/[^'"]+\.pdf)['"][^>]*?title=(["'])([\s\S]*?)\2\s*>([\s\S]*?)<\/a>/);
    // The summary can cite older cases, so take the last citation in the row.
    const c = [...r.replace(/title=("[^"]*"|'[^']*')/g, '').matchAll(/(\d{3}) U\.\s?S\.\s*(\d+)/g)].at(-1);
    const d = r.match(/>\s*(\d+)\/(\d+)\/(\d+)\s*</);
    if (l && c && d) slips.push({ v: +c[1], page: +c[2], url: `https://www.supremecourt.gov${l[1]}`, summary: tidy(decode(l[3])), name: tidy(decode(l[4].replace(/<[^>]+>/g, ''))), date: `20${d[3]}-${d[1].padStart(2, '0')}-${d[2].padStart(2, '0')}` });
  }
});
const inSlips = new Set(slips.map((s) => s.v));
for (const s of slips) index.push({ v: s.v, page: s.page, last: s.page, name: s.name, year: +s.date.slice(0, 4), url: s.url });

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const docs = new Map();
const openVolume = async (vol) => { if (!docs.has(vol.file)) docs.set(vol.file, openPdf(await cached(`pdf/${vol.file}.pdf`, vol.url))); return docs.get(vol.file); };
console.timeEnd('court');

// 4. Volumes 573 to 591 have no list, so read the first page of each opinion.
console.time('volume index');
await pool(VOLUMES.filter((x) => +x.file.slice(0, 3) > LAST_CAP_VOL && !inSlips.has(+x.file.slice(0, 3))), 4, async (vol) => {
  const save = path.join(CACHE, `index/${vol.file}.json`);
  let rows;
  if (fs.existsSync(save)) rows = JSON.parse(fs.readFileSync(save, 'utf8'));
  else {
    rows = [];
    const { pdf } = await openVolume(vol);
    const v = +vol.file.slice(0, 3);
    let open = null;
    for (let n = 1; n <= pdf.numPages; n++) {
      const items = (await (await pdf.getPage(n)).getTextContent()).items.filter((i) => i.str?.trim() && Math.hypot(i.transform[2], i.transform[3]) < 15);
      const lines = [];
      for (const i of items) { const y = i.transform[5]; const l = lines.at(-1); if (l && Math.abs(l.y - y) < 2.5) l.t += ` ${i.str.trim()}`; else { if (lines.length > 60) break; lines.push({ y, t: i.str.trim() }); } }
      const us = headerPage(lines[0]?.t.replace(/\s+/g, ' '));
      if (us === null) continue;
      const text = lines.map((l) => l.t).join(' ').replace(/\s+/g, ' ');
      const d = text.match(new RegExp(`Decided (?:${MONTHS.join('|')}) \\d{1,2}, (\\d{4})`));
      if (/OCTOBER TERM/.test(lines[0].t)) { if (open) open.last = us - 1; open = d ? { v, page: us, last: us, name: '', year: +d[1], url: `${vol.url}#page=${n}` } : null; if (open) rows.push(open); }
      else if (/\bORDERS\b/.test(lines[0].t)) open = null;
      else if (open) { open.last = us; const h = lines[0].t.replace(/\s+/g, ' ').match(/^\d+ (.+? v\. .+|(?:IN RE|EX PARTE) .+)$/i); if (h && !open.name) open.name = tidy(h[1]); }
    }
    fs.mkdirSync(path.dirname(save), { recursive: true });
    fs.writeFileSync(save, JSON.stringify(rows));
  }
  index.push(...rows.filter((r) => r.name).map((r) => ({ ...r, name: titleCase(r.name) })));
});
console.timeEnd('volume index');

console.time('newer cases');
// Parsed cases are saved until the parser changes, because PDFs are slow to read.
const parserId = createHash('sha1').update(fs.readFileSync('scripts/lib/scotus-pdf.mjs')).update(fs.readFileSync('scripts/lib/scotus-opinions.mjs')).digest('hex').slice(0, 10);
await pool([...RECENT, ...MORE_RECENT], 4, async (r) => {
  const [v, , p] = r.cite.split(' ').map((x) => +x || x);
  const save = path.join(CACHE, `parsed/${parserId}/${v}-${p}.json`);
  if (fs.existsSync(save)) { cases.push({ ...JSON.parse(fs.readFileSync(save, 'utf8')), name: r.name, full: r.name }); return; }
  const slip = slips.find((s) => s.v === v && s.page === p);
  const sources = slip ? [{ file: `slip/${v}-${p}.pdf`, url: slip.url }] : VOLUMES.filter((x) => +x.file.slice(0, 3) === v).map((x) => ({ vol: x, url: x.url }));
  for (const s of sources) {
    const doc = s.vol ? await openVolume(s.vol) : await openPdf(await cached(s.file, s.url));
    const known = index.find((x) => x.v === v && x.page === p && x.url?.startsWith(`${s.url}#page=`));
    const start = known ? +known.url.split('#page=')[1] : await findStart(doc, p);
    if (!start) continue;
    const got = await parseOpinions(doc, start, p);
    const front = (await pageLines(doc, start)).lines.map((l) => l.text).join(' ');
    const d = front.match(new RegExp(`Decided (${MONTHS.join('|')}) (\\d{1,2}), (\\d{4})`));
    const date = slip?.date ?? (d ? `${d[3]}-${String(MONTHS.indexOf(d[1]) + 1).padStart(2, '0')}-${d[2].padStart(2, '0')}` : null);
    const lead = tidy(r.name).split(/ v\. /)[0].split(/[ ,]/)[0].toLowerCase().replace('nlrb', 'national labor');
    if (!got.opinions.length || got.missing.length || got.unknown.length || !date || !tidy(front).toLowerCase().includes(lead)) {
      problems.push(`Could not read cleanly: ${r.cite} ${r.name} ${JSON.stringify({ opinions: got.opinions.length, missing: got.missing, unknown: got.unknown, date, lead })}`);
      return;
    }
    const parsed = { v, page: p, last: got.last, name: r.name, full: r.name, date, source: 'court', url: s.vol ? `${s.url}#page=${start}` : s.url, rank: 0, summary: slip?.summary, opinions: got.opinions };
    fs.mkdirSync(path.dirname(save), { recursive: true });
    fs.writeFileSync(save, JSON.stringify(parsed));
    cases.push(parsed);
    return;
  }
  problems.push(`Not found in the Court's files: ${r.cite} ${r.name}`);
});
console.timeEnd('newer cases');

// Short separate opinions can share a page with the one before, and the page
// headers miss those.
for (const c of cases) if (c.source === 'court') {
  const k = known(cite(c.v, c.page), c.name, c.date);
  if (k?.score) c.opinions = splitOpinions(c.opinions, k.bench, 'court'); else problems.push(`No outside record: ${cite(c.v, c.page)} ${c.name}`);
}

// Federal appeals and trial courts, and state courts, from Harvard's files.
// Each must match our list on name and year, or it is left out.
console.time('other courts');
const others = [];
await pool(OTHER, 6, async (o) => {
  const base = `https://static.case.law/${o.slug}/${o.vol}`;
  const list = JSON.parse(fs.readFileSync(await cached(`meta/${o.slug}-${o.vol}.json`, `${base}/CasesMetadata.json`), 'utf8'));
  const hits = list.filter((c) => c.first_page === o.page && `${c.name} ${c.name_abbreviation}`.replace(/[’‘]/g, "'").toLowerCase().includes(o.must.toLowerCase()));
  const c = hits.sort((a, b) => (b.analysis?.word_count ?? 0) - (a.analysis?.word_count ?? 0))[0];
  const id = `${o.vol} ${o.book} ${o.page}`;
  if (!c) { problems.push(`Other court, no match: ${id} (${o.must}). That page has: ${list.filter((x) => x.first_page === o.page).map((x) => x.name_abbreviation).join('; ') || 'nothing'}`); return; }
  if (c.decision_date.slice(0, 4) !== o.year) { problems.push(`Other court, wrong year: ${id} ${c.name_abbreviation} is ${c.decision_date}, list says ${o.year}`); return; }
  const url = `${base}/html/${c.file_name}.html`;
  const ops = parseCap(fs.readFileSync(await cached(`cap/${o.slug}-${o.vol}-${c.file_name}.html`, url), 'utf8'), +c.first_page, +c.last_page > +c.first_page ? +c.last_page : Infinity);
  const got = splitOther(ops);
  if (got.problem) { problems.push(`Other court, ${got.problem}: ${id} ${c.name_abbreviation}`); return; }
  const key = `${o.slug}-${o.vol}-${o.page}`;
  others.push({ id: key, cite: id, v: +o.vol, page: +o.page, last: Math.max(+c.last_page || +c.first_page, ...got.opinions.flatMap((x) => x.paras.map((p) => +p.page))), name: OTHER_NAMES[key] ?? tidy(c.name_abbreviation), full: tidy(c.name), date: c.decision_date, source: 'harvard', url, rank: 0, court: tidy(c.court.name).replace(/the Six Circuit$/, 'the Sixth Circuit').replace(/the Ninth$/, 'the Ninth Circuit').replace(/^United States Court of Appeals for the District of Columbia$/, 'Court of Appeals of the District of Columbia'), place: /^(f|f2d|f3d|f-supp|f-supp-2d|frd|f-cas)$/.test(o.slug) ? 'U.S.' : tidy(c.jurisdiction.name_long), opinions: got.opinions });
});
console.timeEnd('other courts');

// 5. Overruled warnings: the government's own table, then the hand-checked list.
const treatments = new Map();
const add = (id, t) => { const l = treatments.get(id) ?? []; if (t.source === 'checked' || !l.some((x) => x.source === 'checked')) l.push(t); treatments.set(id, l); };
const byId = new Map(cases.map((c) => [slug(c.v, c.page), c]));
for (const t of TREATMENTS) {
  if (t.id) { const by = others.find((c) => c.id === t.byId) ?? byId.get(t.byId); const text = by?.opinions.filter((o) => /majority|plurality/.test(o.type)).flatMap((o) => o.paras).map((x) => plain(x.text)).join(' ').replace(/[’‘]/g, "'"); if (!text?.includes(t.proof)) { problems.push(`Later-history proof not found: ${t.id} by ${t.byId}: "${t.proof}"`); continue; } add(t.id, { kind: t.kind, ...(t.note ? { note: t.note } : {}), by: `${by.name}, ${by.cite ?? cite(by.v, by.page)} (${by.date.slice(0, 4)})`, byId: t.byId, source: 'checked' }); continue; }
  const [v, , p] = t.cite.split(' ');
  const [bv, bp] = t.by.split(' U.S. ');
  if (t.name) {
    const html = fs.readFileSync(await cached(`later/${bv}-${bp}.html`, `${CAP}/${bv}/html/${bp.padStart(4, '0')}-01.html`), 'utf8');
    const said = decode(html.replace(/<[^>]+>/g, ' ')).replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
    const year = index.find((r) => r.v === +bv && r.page === +bp)?.year;
    if (!said.includes(t.proof) || !year) { problems.push(`Later-history proof not found: ${t.cite} by ${t.by}: "${t.proof}"`); continue; }
    add(slug(v, p), { kind: t.kind, note: t.note, by: `${t.name}, ${t.by} (${year})`, source: 'checked' });
    continue;
  }
  const by = byId.get(slug(bv, bp));
  const text = by?.opinions.filter((o) => /majority|plurality/.test(o.type)).flatMap((o) => o.paras).map((x) => plain(x.text)).join(' ').replace(/[’‘]/g, "'");
  if (!text?.includes(t.proof)) { problems.push(`Later-history proof not found: ${t.cite} by ${t.by}: "${t.proof}"`); continue; }
  add(slug(v, p), { kind: t.kind, ...(t.note ? { note: t.note } : {}), by: `${by.name}, ${t.by} (${by.date.slice(0, 4)})`, byId: slug(by.v, by.page), source: 'checked' });
}
const TABLE = 'https://www.govinfo.gov/content/pkg/GPO-CONAN-REV-2016/pdf/GPO-CONAN-REV-2016-13.pdf';
{
  const doc = await openPdf(await cached('gov/overruled.pdf', TABLE));
  let left = '', right = '';
  const flush = () => {
    const by = tidy(left).replace(/^\*?\s*\d+\.\s*/, '').replace(/([a-z])- ([a-z])/g, '$1$2').replace(/,? (\d{1,3} U\.S\.)/, ', $1').replace(/^(.*?\(\d{4}\)).*$/, '$1');
    for (const m of right.matchAll(/(\d{1,3}) U\.\s?S\. (\d+)/g)) add(slug(m[1], m[2]), { kind: 'overruled', by, source: 'table' });
    left = right = '';
  };
  for (let n = 2; n <= doc.pdf.numPages; n++) for (const l of (await readPage(doc, n)).lines) {
    if (/DECISIONS OVERRULED|Overruling Case|^\d{4}$/.test(l.text)) continue;
    if (l.x < 290 && /^\*?\s*\d+\. /.test(l.text)) flush();
    if (l.x < 290) left += ` ${l.text}`; else right += ` ${l.text}`;
  }
  flush();
}

// 6. Write the database.
fs.mkdirSync('data', { recursive: true });
fs.rmSync('data/library.db', { force: true });
const db = new DatabaseSync('data/library.db');
db.exec(`PRAGMA page_size=4096; PRAGMA journal_mode=OFF; PRAGMA synchronous=OFF;
CREATE TABLE cases(id TEXT PRIMARY KEY, cite TEXT, vol INT, page INT, last INT, name TEXT, full TEXT, date TEXT, year INT, source TEXT, url TEXT, words INT, rank REAL, summary TEXT, later TEXT, body BLOB, court TEXT, place TEXT);
CREATE TABLE passages(id INTEGER PRIMARY KEY, case_id TEXT, op INT, a INT, b INT);
CREATE VIRTUAL TABLE passage_fts USING fts5(text, content='', tokenize='porter unicode61', detail=full);
CREATE VIRTUAL TABLE name_fts USING fts5(id UNINDEXED, name, tokenize='unicode61');
CREATE TABLE us(vol INT, page INT, seq INT, last INT, year INT, name TEXT, url TEXT, PRIMARY KEY(vol, page, seq)) WITHOUT ROWID;
CREATE TABLE gaps(vol INT, a INT, b INT);
CREATE TABLE meta(k TEXT PRIMARY KEY, v TEXT);`);
// Word counts go into the saved text, and compressing runs on several cores.
const bodies = new Map();
const count = (o) => o.paras.reduce((n, p) => n + (p.gap ? 0 : plain(p.text).split(/\s+/).length), 0);
await pool([...cases, ...others], 8, async (c) => {
  for (const o of c.opinions) o.words = count(o);
  bodies.set(c, await promisify(brotliCompress)(JSON.stringify(c.opinions), { params: { [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 22 } }));
});
db.exec('BEGIN');
const insCase = db.prepare('INSERT INTO cases VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
const insPass = db.prepare('INSERT INTO passages VALUES(?,?,?,?,?)');
const insFts = db.prepare('INSERT INTO passage_fts(rowid,text) VALUES(?,?)');
const insName = db.prepare('INSERT INTO name_fts VALUES(?,?)');
let pid = 0;
cases.sort((a, b) => a.v - b.v || a.page - b.page);
others.sort((a, b) => a.id.localeCompare(b.id));
for (const c of [...cases, ...others]) {
  const id = c.id ?? slug(c.v, c.page);
  let words = 0;
  c.opinions.forEach((o, oi) => {
    words += o.words;
    let a = 0, buf = '';
    o.paras.forEach((p, i) => {
      if (p.gap && !buf) { a = i + 1; return; }
      if (!p.gap) buf += ` ${plain(p.text)}`;
      if (buf.length > 500 || i === o.paras.length - 1 || o.paras[i + 1]?.gap) { insPass.run(++pid, id, oi, a, i); insFts.run(pid, buf); a = i + 1; buf = ''; }
    });
  });
  insCase.run(id, c.cite ?? cite(c.v, c.page), c.v, c.page, c.last, c.name, c.full, c.date, +c.date.slice(0, 4), c.source, c.url, words, c.rank, c.summary ?? null, JSON.stringify(treatments.get(id) ?? []), bodies.get(c), c.court ?? 'U.S. Supreme Court', c.place ?? 'U.S.');
  insName.run(id, `${c.name} ${c.full === c.name ? '' : c.full} ${acronyms(c.name)}`);
}
const insUs = db.prepare('INSERT INTO us VALUES(?,?,?,?,?,?,?)');
const seq = {};
index.sort((a, b) => a.v - b.v || a.page - b.page || (a.file ?? '').localeCompare(b.file ?? ''));
for (const r of index) {
  const k = `${r.v}-${r.page}`;
  seq[k] = (seq[k] ?? 0) + 1;
  const usual = r.file === `${String(r.page).padStart(4, '0')}-${String(seq[k]).padStart(2, '0')}`;
  insUs.run(r.v, r.page, seq[k], r.last === r.page ? null : r.last, r.year, r.name, r.url ?? (usual ? null : r.file));
}
const insGap = db.prepare('INSERT INTO gaps VALUES(?,?,?)');
for (const g of gaps) insGap.run(...g);
db.prepare('INSERT INTO meta VALUES(?,?)').run('built', new Date().toISOString().slice(0, 10));
db.prepare('INSERT INTO meta VALUES(?,?)').run('table', TABLE);
db.exec("COMMIT; INSERT INTO passage_fts(passage_fts) VALUES('optimize'); VACUUM;");
db.close();
const flagged = cases.filter((c) => treatments.has(slug(c.v, c.page)));
console.log(`${redated} decision years corrected`);
console.log(`${cases.length} Supreme Court cases and ${others.length} from other courts, ${pid} passages, ${index.length} citations, ${(fs.statSync('data/library.db').size / 1e6).toFixed(1)} MB`);
console.log(`With later history (${flagged.length}):\n` + flagged.map((c) => `  ${c.name}, ${cite(c.v, c.page)} <- ${treatments.get(slug(c.v, c.page)).map((t) => `${t.kind} by ${t.by} [${t.source}]`).join('; ')}`).join('\n'));
if (problems.length) console.log(`\nLeft out or needs attention (${problems.length}):\n  ${problems.join('\n  ')}`);
