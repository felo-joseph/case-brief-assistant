import fs from 'node:fs';
import http from 'node:http';
import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { shape } from '@/lib/answer-shape';
import { findCites } from '@/lib/cite-parse';
import { cleanTopic, shapeGuide } from '@/lib/guidance-shape';
import { patient } from '@/lib/supabase/fetch';

describe('text built to freeze the site', () => {
  const N = 240_000, fill = (x: string) => x.repeat(Math.ceil(N / x.length)).slice(0, N);
  it.each(['1', '1 ', ' ', 'U.S. ', '1 U.S.', '393 U.S. ', 'A v. ', 'Aa ', '(', '§ ', '12 U.S.C. § ', '1.', 'In re ', '1 F.3d ', '_', 'A', '\n'])('%j repeated is read quickly', (x) => {
    const t = performance.now(); findCites(fill(x)); cleanTopic(fill(x)); expect(performance.now() - t).toBeLessThan(1500);
  });
  it('still finds statutes and cases', () => {
    const r = findCites('See 42 U.S.C. § 1983 and Tinker v. Des Moines, 393 U.S. 503 (1969).');
    expect(r.others.map((o) => o.raw)).toEqual(['42 U.S.C. § 1983']); expect(r.cites[0]).toMatchObject({ vol: 393, page: 503, year: 1969 });
  });
});
describe('an AI reply that went wrong', () => {
  const found = { type: 'web_search_tool_result' }, cite = [{ type: 'web_search_result_location', url: 'https://www.uscourts.gov/a', title: 'Courts', cited_text: 'x' }];
  it('never shows a wall of text', () => {
    const a = shape([found, { type: 'text', text: 'Short and true.', citations: cite }, { type: 'text', text: `\n\n${'y'.repeat(200_000)}${'\n\nmore'.repeat(500)}` }])!;
    expect(a.paras[0].text).toBe('Short and true.'); expect(JSON.stringify(a).length).toBeLessThan(31_000);
  });
  it('gives no guide rather than a broken one', () => expect(shapeGuide([found, { type: 'text', text: 'x'.repeat(200_000) }] as never, 'Being sued by a debt collector', 'Georgia', [])).toBeNull());
});
describe('a database that fails or goes quiet', () => {
  const serve = async (on: http.RequestListener, run: (url: string) => Promise<void>) => { const s = http.createServer(on).listen(0, '127.0.0.1'); await new Promise((r) => s.once('listening', r)); try { await run(`http://127.0.0.1:${(s.address() as { port: number }).port}`); } finally { s.closeAllConnections(); s.close(); } };
  it('tries a read once more, but never repeats a change', async () => {
    let n = 0; await serve((_, res) => { res.writeHead(++n === 1 ? 503 : 200); res.end(); }, async (u) => { expect((await patient(u)).status).toBe(200); expect(n).toBe(2); n = 0; expect((await patient(u, { method: 'POST' })).status).toBe(503); expect(n).toBe(1); });
  });
  it('gives up after five seconds, and sooner the next time', async () => {
    await serve(() => {}, async (u) => { let t = performance.now(); await expect(patient(u)).rejects.toThrow(); expect(performance.now() - t).toBeLessThan(6000); t = performance.now(); await expect(patient(u)).rejects.toThrow(); expect(performance.now() - t).toBeLessThan(2000); });
  }, 12_000);
});
describe('a use that came to nothing', () => {
  it('goes back to the person, still counts for the site, and only the server can do it', async () => {
    const db = new PGlite(), A = '00000000-0000-4000-8000-00000000000a';
    await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth, public to anon, authenticated, service_role; create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb); create function auth.uid() returns uuid language sql stable as $$ select '${A}'::uuid $$;`);
    await db.exec(fs.readFileSync('supabase/schema.sql', 'utf8')); await db.exec(`insert into auth.users values ('${A}', 'a@school.test', '{}')`);
    const one = async (role: string, sql: string) => { await db.exec(`set role ${role}`); try { return (await db.query<{ x: unknown }>(sql)).rows[0].x; } finally { await db.exec('reset role'); } };
    const use = () => one('authenticated', "select public.start_use('ask') x"), back = () => one('service_role', `select public.give_back('${A}', 'ask') x`);
    for (let i = 0; i < 8; i++) expect(await use()).toBe('ok');
    expect(await use()).toBe('mine'); await expect(one('authenticated', `select public.give_back('${A}', 'ask') x`)).rejects.toThrow(/permission denied/);
    expect(await back()).toBe(true); expect(await one('authenticated', "select public.my_usage()->'used'->>'ask' x")).toBe('7'); expect(await use()).toBe('ok'); expect(await use()).toBe('mine');
    expect(Number(await one('postgres', 'select count(*) x from public.ask_log'))).toBe(9);
    for (let i = 0; i < 9; i++) { expect(await back()).toBe(true); if (i < 8) await use(); } expect(await back()).toBe(false);
  });
});
