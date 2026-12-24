import { afterEach, expect, it, vi } from 'vitest';
import { countWide, countWideCourts, loadWide, wideAt, wideFind, wideInfo, wideOpinions, widePassages, wideSearch } from '../lib/wide';
import { STATES } from '../lib/guidance-limits';
import { hold } from '../lib/api';
import { steady } from '../lib/claude';
vi.mock('server-only', () => ({}));
vi.mock('next/server', () => ({ after: (f: () => unknown) => void f() }));
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); vi.restoreAllMocks(); });

it('covers every state, the federal courts and the Supreme Court', () => {
  const by = countWideCourts();
  expect(countWide()).toBeGreaterThan(100_000); expect(by.us + by.fed + by.state).toBe(countWide());
  for (const place of STATES) expect(wideSearch(['negligence injury duty'], { place }).filter((h) => h.info.place === place).length, place).toBeGreaterThan(2);
});
it('always brings in the state the dispute is in, and keeps small old cases in reach', () => {
  const hits = wideSearch(['landlord failed repair stairs tenant injured'], { place: 'Georgia' }).map((h) => h.info);
  expect(hits).toHaveLength(12); expect(hits.filter((c) => c.place === 'Georgia').length).toBeGreaterThan(3); expect(new Set(hits.map((c) => c.id)).size).toBe(12); expect(hits.some((c) => c.year < 1930)).toBe(true);
  for (const c of hits) expect(wideInfo(c.id)).toEqual(c);
});
it('finds a case by name or page, and nothing for a made-up one', () => {
  expect(wideFind('Feld v. Merriam')[0]).toMatchObject({ id: 'pa-506-0383-01', cite: '506 Pa. 383', place: 'Pennsylvania' });
  expect(wideAt(['pa'], 506, 383)?.name).toBe('Feld v. Merriam'); expect(wideAt(['pa'], 506, 9999)).toBeNull();
  expect(wideFind('Zzyzx v. Qwertyuiop')).toEqual([]);
  for (const id of ['', 'nope', 'pa-506-9999-01', "pa-506-0383-01' OR 1=1", '../../etc-1-0001-01']) expect(wideInfo(id)).toBeNull();
  for (const q of ['%', '_ _', '" OR *', '\u0000', '!']) expect(() => wideFind(q)).not.toThrow();
});
it('shows nothing from a case whose text did not arrive', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const web = vi.fn(async () => { throw new Error('down'); }); vi.stubGlobal('fetch', web);
  await loadWide(['pa-506-0383-01', 'pa-506-0383-01', 'made-1-0001-01']);
  expect(web).toHaveBeenCalledTimes(2); expect(wideOpinions('pa-506-0383-01')).toBeNull(); expect(widePassages(['pa-506-0383-01'], 'landlord')).toEqual([]);
});
it('tries the AI again after a stall, but not after a request it will never accept', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  const seen: string[] = [], until = Date.now() + 60_000;
  expect(await steady('test', until, 9000, async (effort) => { seen.push(effort); if (seen.length < 3) throw new Error('timeout'); return 'done'; })).toBe('done');
  expect(seen).toEqual(['medium', 'low', 'low']);
  expect(await steady('test', until, 9000, async () => 'declined')).toBe('declined');
  const never = vi.fn(async () => 'done'); expect(await steady('test', Date.now() + 1000, 9000, never)).toBe('busy'); expect(never).not.toHaveBeenCalled();
});
it('keeps a slow reply alive and still sends the result, and hides why it failed', async () => {
  expect((await hold(Promise.resolve({ status: 402, body: { error: 'x' } }))).status).toBe(402);
  vi.useFakeTimers(); vi.spyOn(console, 'error').mockImplementation(() => {});
  const slow = (end: () => { status: number; body: object }) => new Promise<{ status: number; body: object }>((ok, no) => setTimeout(() => { try { ok(end()); } catch (e) { no(e); } }, 20_000));
  for (const [end, want] of [[() => ({ status: 200, body: { ok: 1 } }), { ok: 1 }], [() => { throw new Error('secret'); }, { error: expect.stringMatching(/went wrong/) }]] as const) {
    const r = hold(slow(end)); await vi.advanceTimersByTimeAsync(8001); const text = (await r).text(); await vi.advanceTimersByTimeAsync(20_000);
    const t = await text; expect(t).toMatch(/^ {3}\{/); expect(JSON.parse(t)).toEqual(want);
  }
});
