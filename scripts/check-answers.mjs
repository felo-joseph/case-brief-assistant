// Opens every source behind the prepared answers and looks for the exact quote.
import { READY as ANSWERS } from '../lib/answers.ts';
import { SAMPLE_GUIDE } from '../lib/guidance-sample.ts';
const READY = [...ANSWERS, { id: 'sample-guide', sources: SAMPLE_GUIDE.sources }];
const tidy = (t) => t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const names = { amp: '&', nbsp: ' ', quot: '"', lt: '<', gt: '>', rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', ndash: '–', mdash: '—' };
const text = (h) => tidy(h.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&(\w+);/g, (m, n) => names[n] ?? m)).replace(/ ([,.;:?])/g, '$1');
const urls = [...new Set(READY.flatMap((r) => r.sources.map((s) => s.url)))];
const pages = new Map(await Promise.all(urls.map(async (u) => { try { const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (link check)' }, signal: AbortSignal.timeout(20000) }); return [u, r.ok ? text(await r.text()) : `status ${r.status}`]; } catch (e) { return [u, `error ${e.name}`]; } })));
let bad = 0, n = 0;
for (const r of READY) for (const s of r.sources) { n++; if (!pages.get(s.url).includes(tidy(s.quote))) { bad++; console.log(`MISSING ${r.id}: ${s.url}\n  ${s.quote}\n  ${pages.get(s.url).slice(0, 60)}`); } }
console.log(`${READY.length} answers, ${n - bad} of ${n} quotes found on ${urls.length} pages`);
process.exit(bad ? 1 : 0);
