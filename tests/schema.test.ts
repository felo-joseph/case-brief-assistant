import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';

const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b';
const db = new PGlite();
const as = async (who: string | null, sql: string) => {
  await db.exec(`select set_config('test.uid', '${who ?? ''}', false); set role ${who ? 'authenticated' : 'anon'};`);
  try { return await db.query<Record<string, unknown>>(sql); } finally { await db.exec('reset role'); }
};
beforeAll(async () => {
  // The parts of Supabase the script relies on.
  await db.exec(`create role anon; create role authenticated; create schema auth; grant usage on schema auth, public to anon, authenticated;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    alter default privileges in schema public grant all on tables to anon, authenticated;`);
  const sql = fs.readFileSync('supabase/schema.sql', 'utf8');
  await db.exec(sql); await db.exec(sql); // safe to run twice
  await db.exec(`insert into auth.users values ('${A}', 'a@school.test', '{"full_name":"Ada"}'), ('${B}', 'b@school.test', '{}')`);
});
describe('account database', () => {
  it('makes a profile at sign-up with email turned off', async () => expect((await as(A, 'select id, email, name, role, wants_email from public.profiles')).rows).toEqual([{ id: A, email: 'a@school.test', name: 'Ada', role: null, wants_email: false }]));
  it('hides everything from visitors', async () => { await expect(as(null, 'select * from public.profiles')).rejects.toThrow(/permission denied/); await expect(as(null, 'select public.delete_my_account()')).rejects.toThrow(/permission denied/); });
  it('lets people change only their own row', async () => {
    expect((await as(A, "update public.profiles set role = 'law'")).affectedRows).toBe(1);
    expect((await db.query(`select role from public.profiles where id = '${B}'`)).rows).toEqual([{ role: null }]);
  });
  it('does not let people edit their email, id or consent date', async () => { for (const c of ["email = 'x@x.test'", `id = '${B}'`, 'wants_email_at = now()']) await expect(as(A, `update public.profiles set ${c}`)).rejects.toThrow(/permission denied/); });
  it('rejects a made-up role', async () => { await expect(as(A, "update public.profiles set role = 'admin'")).rejects.toThrow(/check constraint/); });
  it('records when someone says yes to email, and clears it on no', async () => {
    const when = async () => (await db.query<{ wants_email_at: Date | null }>(`select wants_email_at from public.profiles where id = '${A}'`)).rows[0].wants_email_at;
    await as(A, 'update public.profiles set wants_email = true'); expect(await when()).toBeInstanceOf(Date);
    await as(A, 'update public.profiles set wants_email = false'); expect(await when()).toBeNull();
  });
  it('takes reports only in your own name, and at most 20 a day', async () => {
    await expect(as(A, `insert into public.reports (user_id, message) values ('${B}', 'pretending to be B')`)).rejects.toThrow(/row-level security/);
    for (let i = 0; i < 20; i++) await as(A, `insert into public.reports (user_id, message) values ('${A}', 'page 5 has a typo')`);
    await expect(as(A, `insert into public.reports (user_id, message) values ('${A}', 'page 6 has a typo')`)).rejects.toThrow(/too many/);
    await expect(as(A, 'select * from public.reports')).rejects.toThrow(/permission denied/);
  });
  it('keeps history and notes private to each person', async () => {
    const save = (who: string | null, ref: string) => as(who, `select public.remember('case', 'Case ${ref}', '${ref}') ok`);
    expect((await save(A, 'us-1-1')).rows).toEqual([{ ok: true }]); await save(A, 'us-1-1'); await save(B, 'us-2-2');
    await as(A, "select public.save_note('us-1-1', 'first')"); await as(A, "select public.save_note('us-1-1', 'second')"); await as(B, "select public.save_note('us-1-1', 'mine')");
    expect((await as(A, 'select ref from public.history')).rows).toEqual([{ ref: 'us-1-1' }]);
    expect((await as(A, 'select body from public.notes')).rows).toEqual([{ body: 'second' }]);
    expect((await as(A, `delete from public.history where user_id = '${B}'`)).affectedRows).toBe(0);
    expect((await as(A, `delete from public.notes where user_id = '${B}'`)).affectedRows).toBe(0);
    for (const q of ['select * from public.history', 'select * from public.notes', "select public.save_note('us-1-1', 'x')"]) await expect(as(null, q)).rejects.toThrow(/permission denied/);
    await expect(save(null, 'us-3-3')).rejects.toThrow(/permission denied/);
    await expect(as(A, `insert into public.history (user_id, kind, title) values ('${A}', 'case', 'x')`)).rejects.toThrow(/permission denied/);
    await expect(as(A, "update public.notes set body = 'x'")).rejects.toThrow(/permission denied/);
    await as(B, "select public.save_note('us-1-1', '  ')"); expect((await as(B, 'select * from public.notes')).rows).toEqual([]);
    await as(B, "select public.save_note('us-1-1', 'mine')");
  });
  it('skips cases and checks while paused, but keeps what people save themselves', async () => {
    await as(A, 'update public.profiles set save_history = false');
    expect((await as(A, "select public.remember('check', 'A check') ok")).rows).toEqual([{ ok: false }]);
    expect((await as(A, "select public.remember('reading', 'essay.pdf') ok")).rows).toEqual([{ ok: true }]);
    await as(A, 'update public.profiles set save_history = true');
  });
  it('keeps the newest 300 items and rejects oversized ones', async () => {
    await as(A, "select public.remember('check', 'Check ' || n) from generate_series(1, 310) n");
    expect((await as(A, 'select count(*)::int n from public.history')).rows).toEqual([{ n: 300 }]);
    expect((await as(A, "select title from public.history where title in ('Check 310', 'Check 1')")).rows).toEqual([{ title: 'Check 310' }]);
    expect((await as(B, 'select ref from public.history')).rows).toEqual([{ ref: 'us-2-2' }]);
    await expect(as(A, "select public.remember('reading', 'big', null, to_jsonb(repeat('x', 200001)))")).rejects.toThrow(/check constraint/);
    await expect(as(A, "select public.save_note('us-1-1', repeat('x', 10001))")).rejects.toThrow(/check constraint/);
  });
  it('counts lookups per person and per month, and hides the count', async () => {
    const ask = async (who: string | null) => (await as(who, 'select public.start_ask() r')).rows[0].r;
    for (let i = 0; i < 8; i++) expect(await ask(A)).toBe('ok');
    expect(await ask(A)).toBe('day'); expect(await ask(B)).toBe('ok');
    await expect(ask(null)).rejects.toThrow(/permission denied/);
    for (const q of ['select * from public.ask_log', 'delete from public.ask_log']) await expect(as(A, q)).rejects.toThrow(/permission denied/);
    await db.exec("insert into public.ask_log (asked_at) select date_trunc('month', now()) from generate_series(1, 151)");
    expect(await ask(B)).toBe('month');
    await db.exec("update public.ask_log set asked_at = now() - interval '32 days'"); expect(await ask(A)).toBe('ok');
    const find = async (who: string | null) => (await as(who, 'select public.start_precedent() r')).rows[0].r;
    for (let i = 0; i < 5; i++) expect(await find(A)).toBe('ok');
    expect(await find(A)).toBe('day'); expect(await ask(B)).toBe('ok'); await expect(find(null)).rejects.toThrow(/permission denied/);
    await db.exec("insert into public.ask_log (asked_at, kind) select date_trunc('month', now()), 'precedent' from generate_series(1, 195)"); expect(await find(B)).toBe('month'); expect(await ask(B)).toBe('ok');
    await as(A, "select public.remember('precedent', 'Can a school do this?')");
    await as(A, "select public.remember('ask', 'What is a jury?', 'ask-jury')");
  });
  it('deletes only the person who asked, and everything tied to them', async () => {
    await as(A, 'select public.delete_my_account()');
    expect((await db.query('select id from auth.users')).rows).toEqual([{ id: B }]);
    expect((await db.query('select id from public.profiles')).rows).toEqual([{ id: B }]);
    expect((await db.query('select count(*)::int n from public.reports')).rows).toEqual([{ n: 0 }]);
    for (const t of ['history', 'notes']) expect((await db.query(`select distinct user_id from public.${t}`)).rows).toEqual([{ user_id: B }]);
  });
});
