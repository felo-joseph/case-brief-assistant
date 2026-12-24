// Step 2 of the wide library. Run scripts/wide-scan.mjs first, then:
//   node --max-old-space-size=9000 scripts/build-wide.mjs choose    picks the cases
//   node --max-old-space-size=9000 scripts/build-wide.mjs read      reads each one from Harvard and keeps its words (safe to stop and restart)
//   node --max-old-space-size=9000 scripts/build-wide.mjs pack      writes data/wide.db
// The file holds who, where and when, plus which words matter in each case. The opinions stay at Harvard and are read when someone needs them.
import fs from 'node:fs';
import readline from 'node:readline';
import { DatabaseSync } from 'node:sqlite';
import { plain } from '../lib/marks.mjs';
import { readCase, termsOf } from '../lib/wide-text.mjs';
import { BASE, DIR, pool } from './wide-scan.mjs';
import { openPdf, readPage } from './lib/scotus-pdf.mjs';

const step = process.argv[2], lines = (f) => readline.createInterface({ input: fs.createReadStream(f) });
const REPORTERS = JSON.parse(fs.readFileSync('lib/reporters.json', 'utf8'));
const lib = new DatabaseSync('data/library.db', { readOnly: true });
const names = (n) => n.toLowerCase().replace(/[^a-z ]/g, '').split(' v ').map((p) => p.trim().split(' ')[0]).join('|');

if (step === 'choose') {
  // How many cases from each place, and how they spread over time. Newer cases have had less time to be cited, so each decade gets its own share.
  const MOST = { us: 8500, appeals: 36000, trial: 15000, big: 2600, state: 1350 };
  const BIG = new Set(['California', 'New York', 'Texas', 'Florida', 'Illinois', 'Pennsylvania', 'Ohio', 'Georgia', 'Massachusetts', 'New Jersey']);
  const share = (y) => (y < 1880 ? 0.02 : y < 1920 ? 0.05 : y < 1950 ? 0.1 : y < 1960 ? 0.07 : y < 1970 ? 0.12 : y < 1980 ? 0.17 : y < 1990 ? 0.17 : y < 2000 ? 0.13 : y < 2010 ? 0.1 : 0.07);
  const era = (y) => (y < 1880 ? 1 : y < 1920 ? 2 : y < 1950 ? 3 : Math.min(201, Math.floor(y / 10)));
  const have = new Set(lib.prepare('SELECT id FROM cases').all().map((r) => r.id));
  const twins = new Set(lib.prepare('SELECT name, date, place FROM cases').all().map((r) => `${r.place === 'U.S.' ? 'United States' : r.place}|${r.date}|${names(r.name)}`));
  const groups = new Map();
  for await (const l of lines(`${DIR}/meta.jsonl`)) {
    const r = JSON.parse(l), [book, vol] = r[0].split('/'), y = +r[4].slice(0, 4);
    if (!/^\d+$/.test(vol) || r[9] < 900 || !r[2] || !/^\d{4}-\d{2}-\d{2}$/.test(r[4]) || !r[3] || have.has(`${book}-${vol}-${r[7]}`) || `${book}-${vol}-${r[1]}`.length > 24) continue;
    const g = book === 'us' ? 'us' : /^f\dd$/.test(book) ? 'appeals' : /^f-supp/.test(book) ? 'trial' : r[6];
    (groups.get(g) ?? groups.set(g, new Map()).get(g)); const eras = groups.get(g); (eras.get(era(y)) ?? eras.set(era(y), []).get(era(y))).push(r);
  }
  const out = [], tally = {};
  for (const [g, eras] of groups) {
    const most = MOST[g] ?? (BIG.has(g) ? MOST.big : MOST.state), rest = [];
    let n = 0;
    const take = (r) => { const t = `${r[6]}|${r[4]}|${names(r[2])}`; if (twins.has(t)) return; twins.add(t); out.push(r); n++; };
    for (const list of eras.values()) { list.sort((a, b) => b[10] - a[10] || b[9] - a[9]); const y = +list[0][4].slice(0, 4), room = Math.round(most * share(y)); list.slice(0, room).forEach(take); rest.push(...list.slice(room).map((r, i) => [i / list.length, r])); }
    rest.sort((a, b) => a[0] - b[0]); for (const [, r] of rest) { if (n >= most) break; take(r); }
    tally[g] = n;
  }
  fs.writeFileSync(`${DIR}/chosen.jsonl`, out.map((r) => JSON.stringify(r)).join('\n'));
  console.log(out.length, tally);
}

const CITED = String.raw`(\d{1,4}) ((?:U\. ?S\.|F\. ?(?:Supp\.(?: ?[23]d)?|[23]d)|[A-Z][A-Za-z.]{0,8}(?: ?[A-Z][A-Za-z.]{0,6}){0,3}(?: ?(?:[234]d|4th|5th))?)) (\d{1,4})\b`;
// "X v. Y, 12 F.2d 34 (1950), overruled by ..." and "we overrule X v. Y, 12 F.2d 34". Anything another case speaks of this way is left out.
const AFTER = new RegExp(String.raw`${CITED}[^;.]{0,40}\([^)]{0,60}\d{4}\)[,;]? (?:overruled|abrogated|superseded|reversed|rev'd|vacated|modified)`, 'g');
const BEFORE = new RegExp(String.raw`\b(?:overrul(?:e|es|ed|ing)|abrogat(?:e|es|ed|ing)|disapprov(?:e|es|ed|ing)) [^.;]{0,20}?[A-Z][^;]{0,90}? v\. [^;]{0,80}?, ${CITED}`, 'g');
const slugs = (label) => { const k = label.toLowerCase().replace(/[^a-z0-9]/g, ''); return k === 'us' ? ['us'] : REPORTERS[k]?.slice(1) ?? []; };

if (step === 'read') {
  const file = `${DIR}/words.jsonl`, had = new Set();
  if (fs.existsSync(file)) for await (const l of lines(file)) had.add(l.slice(7, l.indexOf('"', 7)));
  const todo = fs.readFileSync(`${DIR}/chosen.jsonl`, 'utf8').split('\n').map((l) => JSON.parse(l)).filter((r) => !had.has(`${r[0].replace('/', '-')}-${r[1]}`));
  const out = fs.createWriteStream(file, { flags: 'a' }), why = {}, began = Date.now();
  let n = 0;
  await pool(todo, 28, async (r) => {
    const book = r[0].split('/')[0], id = `${r[0].replace('/', '-')}-${r[1]}`;
    let html = null;
    for (let t = 0; t < 4 && html === null; t++) try { const x = await fetch(`${BASE}/${r[0]}/html/${r[1]}.html`, { signal: AbortSignal.timeout(30_000) }); if (x.ok) html = await x.text(); else if (x.status === 404) break; else throw 0; } catch { await new Promise((k) => setTimeout(k, 800 * 2 ** t)); }
    if (++n % 5000 === 0) console.log(`${n}/${todo.length} in ${Math.round((Date.now() - began) / 1000)}s`, why);
    if (html === null) { why.missing = (why.missing ?? 0) + 1; return; }
    let got; try { got = readCase(book, html, r[7], r[8]); } catch { got = { problem: 'could not be read' }; }
    if (got.problem) { const k = got.problem.split(':')[0].replace(/\d+/, 'n'); why[k] = (why[k] ?? 0) + 1; out.write(`${JSON.stringify({ i: id })}\n`); return; }
    const text = got.opinions.filter((o) => o.type !== 'votes').flatMap((o) => [...o.paras.filter((p) => !p.gap), ...o.notes]).map((p) => plain(p.text)).join('\n');
    const tf = new Map(); let words = 0;
    for (const t of termsOf(text)) { tf.set(t, (tf.get(t) ?? 0) + 1); if (!t.includes('_')) words++; }
    const single = words < 1500, one = [], two = [];
    for (const [t, k] of tf) if (t.includes('_')) { if (k > 1) two.push([t, k]); } else if (k > 1 || single) one.push([t, k]);
    const flat = text.replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ');
    const bad = [...flat.matchAll(AFTER), ...flat.matchAll(BEFORE)].flatMap((m) => slugs(m[2]).map((s) => `${s}-${m[1]}-${m[3]}`));
    out.write(`${JSON.stringify({ i: id, w: words, t: [...one, ...two.sort((a, b) => b[1] - a[1]).slice(0, 90)].map(([t, k]) => `${t}:${k}`).join(' '), ...(bad.length ? { b: [...new Set(bad)] } : {}) })}\n`);
  });
  out.end(); console.log('read', n, why);
}

if (step === 'pack') {
  const PER = 170, gone = new Set(), df = new Map(), ok = new Set();
  let total = 0, count = 0;
  // Decisions Congress's own table lists as overruled.
  if (!fs.existsSync('.cache/gov/overruled.pdf')) throw new Error('Run scripts/build-library.mjs first. It downloads the table of overruled decisions.');
  const doc = await openPdf('.cache/gov/overruled.pdf');
  for (let p = 2; p <= doc.pdf.numPages; p++) for (const l of (await readPage(doc, p)).lines) if (l.x >= 290) for (const m of l.text.matchAll(/(\d{1,3}) U\.\s?S\. (\d+)/g)) gone.add(`us-${m[1]}-${m[2]}`);
  const official = gone.size;
  for await (const l of lines(`${DIR}/words.jsonl`)) { const r = JSON.parse(l); for (const b of r.b ?? []) gone.add(b); if (!r.t || r.w < 200) continue; ok.add(r.i); total += r.w; count++; for (const x of r.t.split(' ')) { const t = x.slice(0, x.indexOf(':')); df.set(t, (df.get(t) ?? 0) + 1); } }
  const meta = new Map(); let dropped = 0;
  for (const l of fs.readFileSync(`${DIR}/chosen.jsonl`, 'utf8').split('\n')) { const r = JSON.parse(l), id = `${r[0].replace('/', '-')}-${r[1]}`; if (!ok.has(id)) continue; if (gone.has(`${r[0].replace('/', '-')}-${r[7]}`)) { dropped++; continue; } meta.set(id, r); }
  const size = meta.size, avg = total / count, idf = (t) => Math.log(1 + (size - df.get(t) + 0.5) / (df.get(t) + 0.5));
  // The most cited come first, so the number of a case is also its standing.
  const sorted = [...meta].sort((a, b) => b[1][10] - a[1][10]), num = new Map(sorted.map(([id], i) => [id, i + 1]));
  const posts = new Map();
  for await (const l of lines(`${DIR}/words.jsonl`)) {
    const r = JSON.parse(l), n = num.get(r.i); if (!n || !r.t) continue; num.delete(r.i);
    const best = r.t.split(' ').flatMap((x) => { const at = x.indexOf(':'), t = x.slice(0, at), k = +x.slice(at + 1), d = df.get(t); return d < (t.includes('_') ? 4 : 2) || d > size * 0.4 ? [] : [[t, (k * 2.2) / (k + 1.2 * (0.35 + 0.65 * (r.w / avg)))]]; }).map(([t, w]) => [t, w, w * idf(t)]).sort((a, b) => b[2] - a[2]).slice(0, PER);
    for (const [t, w] of best) { let p = posts.get(t); if (!p) posts.set(t, p = []); p.push(n * 8 + Math.min(7, Math.max(0, Math.round(w / 2.2 * 7)))); }
  }
  fs.rmSync('data/wide.db', { force: true });
  const db = new DatabaseSync('data/wide.db');
  db.exec(`PRAGMA page_size = 8192; PRAGMA journal_mode = OFF;
CREATE TABLE books(n INTEGER PRIMARY KEY, slug TEXT, label TEXT); CREATE TABLE courts(n INTEGER PRIMARY KEY, court TEXT, place TEXT);
CREATE TABLE cases(n INTEGER PRIMARY KEY, book INT, vol INT, page INT, last INT, file TEXT, name TEXT, date TEXT, court INT, words INT, cite TEXT);
CREATE TABLE terms(term TEXT PRIMARY KEY, df INT, docs BLOB) WITHOUT ROWID; CREATE TABLE meta(k TEXT PRIMARY KEY, v TEXT);`);
  const label = new Map(Object.values(REPORTERS).flatMap((v) => v.slice(1).map((s) => [s, v[0]]))); label.set('us', 'U.S.');
  const books = new Map(), courts = new Map(), id = (map, k) => map.get(k) ?? (map.set(k, map.size + 1), map.size);
  const tidy = (s) => s.replace(/\s+/g, ' ').trim();
  db.exec('BEGIN');
  const add = db.prepare('INSERT INTO cases VALUES (?,?,?,?,?,?,?,?,?,?,?)');
  sorted.forEach(([, r], i) => { const [b, vol] = r[0].split('/'), cite = `${vol} ${label.get(b)} ${r[7]}`; add.run(i + 1, id(books, b), +vol, r[7], r[8], r[1], tidy(r[2]).slice(0, 180), r[4], id(courts, `${tidy(r[5] ?? '')}\t${r[6] === 'United States' ? 'U.S.' : r[6]}`), r[9], cite === r[3] || label.get(b) ? null : r[3]); });
  for (const [k, n] of books) db.prepare('INSERT INTO books VALUES (?,?,?)').run(n, k, label.get(k) ?? null);
  for (const [k, n] of courts) db.prepare('INSERT INTO courts VALUES (?,?,?)').run(n, ...k.split('\t'));
  const put = db.prepare('INSERT INTO terms VALUES (?,?,?)');
  for (const [t, p] of posts) { p.sort((a, b) => a - b); const out = []; let was = 0; for (const x of p) { let v = ((x >> 3) - was) * 8 + (x & 7); was = x >> 3; while (v > 127) { out.push((v & 127) | 128); v = Math.floor(v / 128); } out.push(v); } put.run(t, p.length, Uint8Array.from(out)); }
  db.prepare('INSERT INTO meta VALUES (?,?)').run('cases', String(size)); db.prepare('INSERT INTO meta VALUES (?,?)').run('built', new Date().toISOString().slice(0, 10));
  db.exec('COMMIT; CREATE INDEX cases_at ON cases(book, vol, page); VACUUM;');
  console.log({ size, dropped, official, terms: posts.size, courts: courts.size, noLabel: [...books.keys()].filter((b) => !label.get(b)), mb: fs.statSync('data/wide.db').size / 1e6 });
}
