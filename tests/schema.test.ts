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
  it('deletes only the person who asked, and everything tied to them', async () => {
    await as(A, 'select public.delete_my_account()');
    expect((await db.query('select id from auth.users')).rows).toEqual([{ id: B }]);
    expect((await db.query('select id from public.profiles')).rows).toEqual([{ id: B }]);
    expect((await db.query('select count(*)::int n from public.reports')).rows).toEqual([{ n: 0 }]);
  });
});
