// Compares every case in data/library.db with the Supreme Court Database
// (Penn State, https://scdb.la.psu.edu), an independent record of names, dates,
// votes and writers. Run: npm run library:check
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { brotliDecompressSync } from 'node:zlib';
import { loadScdb, readNames } from './lib/scdb.mjs';
import { plain } from '../lib/marks.mjs';

// Read by hand and right as they are. Each says why it differs.
const EXPLAINED = {
  '387 U.S. 136': 'The Clark and Fortas opinions are printed with a companion case, and our page says where.',
  '388 U.S. 218': 'Chief Justice Warren joined an opinion written by Justice Fortas.',
  '388 U.S. 263': 'Chief Justice Warren joined an opinion written by Justice Fortas.',
  '391 U.S. 123': 'Justice Harlan joined an opinion written by Justice White.',
  '403 U.S. 15': "Justice White joined part of Justice Blackmun's dissent.",
  '403 U.S. 443': "Justice Blackmun joined part of Justice Black's opinion.",
  '570 U.S. 529': "Justice Sotomayor joined Justice Ginsburg's dissent.",
  '418 U.S. 323': 'The opinions are headed "dissenting", so we say so.',
  '542 U.S. 507': 'The opinion is headed "dissenting", so we say so.',
  '472 U.S. 511': 'The opinion is headed "concurring in the judgment", so we say so.',
  '504 U.S. 555': 'The opinion is headed "concurring in the judgment", so we say so.',
  '543 U.S. 220': 'Two Justices each wrote part of the opinion of the Court.',
  '600 U.S. 181': 'Justice Jackson took part in only one of the two cases decided together.',
  '358 U.S. 1': 'All nine Justices signed the opinion.',
  '438 U.S. 265': 'The printed opinion says June 28, 1978.',
  '443 U.S. 307': 'The printed opinion says June 28, 1979.',
  '475 U.S. 574': 'The printed opinion says March 26, 1986.',
  '487 U.S. 654': 'The printed opinion says June 29, 1988.',
};
const COMMON = /^(united|states?|company|corp|board|education|city|county|commission|commissioner|department|election|federal)$/;
const words = (s) => s.toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter((w) => w.length > 3 && !COMMON.test(w));

const db = new DatabaseSync('data/library.db', { readOnly: true });
const find = loadScdb();
const issues = [];
let opinions = 0;
const cases = db.prepare('SELECT * FROM cases ORDER BY vol, page').all();
for (const c of cases) {
  const say = (what) => issues.push({ cite: c.cite, name: c.name, what });
  const k = find(c.cite, `${c.name} ${c.full}`, c.date);
  if (!k?.score) { say('no matching record'); continue; }
  const theirs = words(k.name);
  const ours = words(`${c.name} ${c.full}`);
  if (theirs.length && !theirs.some((w) => ours.some((o) => o.startsWith(w.slice(0, 4))))) say(`name: record says ${k.name}`);
  if (k.date !== c.date) say(`date: ours ${c.date}, record ${k.date}`);
  const seen = new Set();
  const ops = JSON.parse(brotliDecompressSync(c.body));
  for (const o of ops) {
    if (o.type === 'votes') { const t = o.paras.map((p) => plain(p.text)).join(' '); for (const b of k.bench) if (new RegExp(`${b.who.slice(0, 4)}|${b.who.slice(-5)}`, 'i').test(t)) seen.add(b.who); continue; }
    opinions++;
    if (o.author === 'Per Curiam') continue;
    const who = readNames(o.author.replace(/^Justices /, 'Justice '), k.bench);
    if (!who) { say(`writer not recognized: ${o.author || 'none'}`); continue; }
    who.forEach((b) => seen.add(b.who));
    const v = who[0].vote;
    if ((o.type === 'dissent' && ![2, 6, 7].includes(v)) || (/concurrence|majority/.test(o.type) && v === 2)) say(`label: ours ${o.type} for ${who[0].who}, vote code ${v}`);
  }
  const lead = k.bench.find((b) => b.lead);
  if (lead && !ops.some((o) => /majority|plurality/.test(o.type) && readNames(o.author, k.bench)?.includes(lead))) say(`main writer: record says ${lead.who}`);
  for (const b of k.bench) if (b.wrote && !b.lead && !seen.has(b.who)) say(`opinion by ${b.who} not shown on its own`);
}
const open = issues.filter((i) => !EXPLAINED[i.cite]);
const report = { checked: new Date().toISOString().slice(0, 10), cases: cases.length, opinions, open: open.length, explained: issues.length - open.length };
console.log(report);
for (const i of issues) console.log(`${EXPLAINED[i.cite] ? 'explained' : 'LOOK AT  '} ${i.cite} ${i.name}: ${i.what}`);
if (!open.length) fs.writeFileSync('data/check.json', JSON.stringify(report, null, 2) + '\n');
process.exitCode = open.length ? 1 : 0;
