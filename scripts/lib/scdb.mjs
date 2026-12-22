// An outside check on names, dates and labels: the Supreme Court Database
// (Penn State, https://scdb.la.psu.edu). Two files, kept in .cache and never
// shipped: "justice centered, by citation" for 1791-1945 and 1946 on.
import fs from 'node:fs';

const split = (line) => { const out = []; let c = '', q = false; for (const ch of line) { if (ch === '"') q = !q; else if (ch === ',' && !q) { out.push(c); c = ''; } else c += ch; } out.push(c); return out; };
const SPECIAL = { VanDevanter: 'Van Devanter', WODouglas: 'Douglas', OWHolmes: 'Holmes', OEllsworth: 'Ellsworth', LQCLamar: 'Lamar', JRLamar: 'Lamar' };
export const surname = (code) => {
  const s = code.replace(/\d+$/, '');
  if (SPECIAL[s] || /VanDevanter$/.test(s)) return SPECIAL[s] ?? 'Van Devanter';
  const m = s.match(/^[A-Z]*?((?:Mc|O'|O)?[A-Z][a-z]+)$/);
  return (m?.[1] ?? s).replace(/^OConnor$/, "O'Connor");
};
const iso = (d) => { const [m, day, y] = d.split('/'); return `${y}-${m.padStart(2, '0')}-${day.padStart(2, '0')}`; };
const key = (s) => s.toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter((w) => w.length > 3);

export function loadScdb(dir = '.cache/scdb') {
  const cases = new Map();
  for (const d of ['modern', 'legacy']) {
    if (!fs.existsSync(`${dir}/${d}`)) throw new Error(`Put the "Justice centered, by citation" CSV from https://scdb.la.psu.edu/data/ (${d === 'modern' ? '1946 to now' : 'legacy, 1791 to 1945'}) in ${dir}/${d}/ and run this again.`);
    const file = fs.readdirSync(`${dir}/${d}`).find((f) => f.endsWith('.csv'));
    const lines = fs.readFileSync(`${dir}/${d}/${file}`, 'latin1').split(/\r?\n/);
    const at = Object.fromEntries(split(lines[0]).map((h, i) => [h, i]));
    for (const l of lines.slice(1)) {
      if (!l) continue;
      const r = split(l);
      const id = r[at.caseId];
      if (!cases.has(id)) cases.set(id, { cite: r[at.usCite], name: r[at.caseName], date: iso(r[at.dateDecision]), chief: surname(r[at.chief]), docket: r[at.docket], kind: +r[at.decisionType], bench: [] });
      const c = cases.get(id);
      c.bench.push({ who: surname(r[at.justiceName]), vote: +r[at.vote], wrote: +r[at.opinion] >= 2, lead: !!r[at.majOpinWriter] && r[at.majOpinWriter] === r[at.justice] });
    }
  }
  for (const c of cases.values()) for (const b of c.bench) if (b.who === c.chief) b.chief = true;
  const byCite = new Map();
  for (const c of cases.values()) if (c.cite) byCite.set(c.cite, [...(byCite.get(c.cite) ?? []), c]);
  const list = [...cases.values()];
  return (cite, name, date) => {
    const want = new Set(key(name));
    const score = (c) => key(c.name).filter((w) => want.has(w)).length;
    const pool = byCite.get(cite) ?? (date === undefined ? [] : list.filter((c) => c.date === date && score(c)));
    const best = [...pool].sort((a, b) => score(b) - score(a) || b.bench.filter((x) => x.wrote).length - a.bench.filter((x) => x.wrote).length)[0];
    return best ? { ...best, score: score(best) } : null;
  };
}
const distance = (a, b) => { let row = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const next = [i]; for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; };
/** Which Justices on this bench does a (possibly misread) heading name? */
export function readNames(author, bench) {
  const parts = author.replace(/\b(?:delivered|announced|took no part|filed)[\s\S]*$/i, '').split(/\s+and\s+|,\s*/i).map((s) => s.replace(/^.*?(?:justice|jus-tice)\S*/i, '').replace(/,?\s*(?:C\.?\s*)?J\.?$/, '').replace(/[^A-Za-z]/g, '').toLowerCase()).filter((s) => s.length > 2);
  const found = [];
  for (const p of parts) {
    const best = bench.map((b) => ({ b, d: distance(p, b.who.toLowerCase().replace(/[^a-z]/g, '')) })).sort((a, b) => a.d - b.d)[0];
    if (best && best.d <= Math.max(1, Math.floor(best.b.who.length * 0.45))) found.push(best.b);
    else return null;
  }
  return found.length ? found : null;
}
