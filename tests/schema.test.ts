import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { LIMITS, PACK, PACK_PRICE } from '@/lib/plans';

const A = '00000000-0000-4000-8000-00000000000a', B = '00000000-0000-4000-8000-00000000000b';
const db = new PGlite();
const as = async (who: string | null, sql: string) => {
  await db.exec(`select set_config('test.uid', '${who ?? ''}', false); set role ${who ? 'authenticated' : 'anon'};`);
  try { return await db.query<Record<string, unknown>>(sql); } finally { await db.exec('reset role'); }
};
beforeAll(async () => {
  // The parts of Supabase the script relies on.
  await db.exec(`create role anon; create role authenticated; create schema auth; grant usage on schema auth, public to anon, authenticated;
    create role service_role;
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
  it('keeps marks, courses and saved cases private, and finds words in them', async () => {
    const brief = JSON.stringify({ brief: { facts: 'A student wore a black armband.', holding: 'Schools need proof of disruption.' } });
    for (const who of [A, B]) await as(who, `select public.remember('brief', 'Tinker v. Des Moines', 'brief-us-393-503', '${brief}')`);
    const mark = (who: string, id: string, style: string, note: string, at = 'us-393-503') => as(who, `select public.save_mark('${at}', ${id}, '${style}', 'black armband', 17, '${note}') id`);
    const id = String((await mark(A, 'null', 'yellow', '')).rows[0].id); const loose = String((await mark(A, 'null', 'yellow', '', 'us-9-9')).rows[0].id); expect((await as(A, `select brief_id from public.marks where id = ${loose}`)).rows).toEqual([{ brief_id: null }]); expect(((await as(A, 'select public.my_cases() c')).rows[0].c as { case_id: string }[]).map((c) => c.case_id)).toContain('us-9-9'); await as(A, `delete from public.marks where id = ${loose}`);
    expect((await mark(B, id, 'pink', 'stolen')).rows[0].id).toBeNull(); expect(String((await mark(A, id, 'green', 'ask about vests')).rows[0].id)).toBe(id);
    expect((await as(A, 'select style, note from public.marks')).rows).toEqual([{ style: 'green', note: 'ask about vests' }]); expect((await as(B, 'select * from public.marks')).rows).toEqual([]);
    expect((await as(B, 'delete from public.marks')).affectedRows).toBe(0); await expect(as(A, "update public.marks set note = 'x'")).rejects.toThrow(/permission denied/);
    await expect(mark(A, 'null', 'red', '')).rejects.toThrow(/check constraint/); await expect(mark(A, 'null', 'note', '')).rejects.toThrow(/check constraint/);
    const file = (who: string, c: string, n: string) => as(who, `select public.save_course('${c}', '${n}')`), courses = async (who: string) => (await as(who, 'select case_id, course from public.case_courses order by case_id, course')).rows;
    await expect(file(A, 'us-393-503', 'Con Law')).rejects.toThrow(/part of Pro/); await db.exec(`insert into public.subscriptions (user_id, status, until) values ('${A}', 'active', now() + interval '9 days'), ('${B}', 'active', now() + interval '9 days')`);
    await file(A, 'us-393-503', '  Con   Law '); await file(A, 'us-1-1', 'con law'); await file(A, 'us-393-503', 'Moot'); await file(B, 'us-393-503', 'Torts'); await expect(file(A, 'us-1-1', '  ')).rejects.toThrow(/check constraint/);
    expect(await courses(A)).toEqual([{ case_id: 'us-1-1', course: 'Con Law' }, { case_id: 'us-393-503', course: 'Con Law' }, { case_id: 'us-393-503', course: 'Moot' }]);
    await as(A, "select public.rename_course('Moot', 'CON LAW')"); expect((await courses(A)).map((r) => r.course)).toEqual(['Con Law', 'Con Law']); await as(A, "select public.rename_course('Con Law', 'Con Law I')"); expect((await courses(A)).map((r) => r.course)).toEqual(['Con Law I', 'Con Law I']); expect((await courses(B)).map((r) => r.course)).toEqual(['Torts']);
    await db.exec('delete from public.subscriptions'); await expect(file(A, 'us-1-1', 'New')).rejects.toThrow(/part of Pro/); await expect(as(A, "select public.rename_course('Con Law I', 'New')")).rejects.toThrow(/part of Pro/); expect(await courses(A), 'courses stay when Pro ends').toHaveLength(2);
    const mine = (await as(A, 'select public.my_cases() c')).rows[0].c as Record<string, unknown>[]; expect(mine.map((c) => c.case_id).sort()).toEqual(['us-1-1', 'us-393-503']); expect(mine.find((c) => c.case_id === 'us-393-503')).toMatchObject({ courses: ['Con Law I'], marks: 1, note: '', latest: [{ style: 'green', note: 'ask about vests', quote: 'black armband' }] });
    const find = async (who: string, q: string) => ((await as(who, `select public.search_mine('${q}') r`)).rows[0].r as { kind: string }[]).map((r) => r.kind).sort();
    expect(await find(A, 'ARMBAND')).toEqual(['brief', 'mark']); expect(await find(A, 'vests ask')).toEqual(['mark']); expect(await find(B, 'vests')).toEqual([]); expect(await find(A, 'second')).toEqual(['note']); expect(await find(A, 'holding')).toEqual([]); expect(await find(A, '%')).toEqual([]); expect(await find(A, ' ')).toEqual([]);
    for (const q of ['select public.my_cases()', "select public.search_mine('x')", 'select * from public.marks', 'select * from public.case_courses', 'select * from public.billing_emails']) await expect(as(null, q), q).rejects.toThrow(/permission denied/); await expect(as(A, 'select * from public.billing_emails')).rejects.toThrow(/permission denied/);
    await as(A, "select public.remember('check', 'More ' || n) from generate_series(1, 310) n"); expect((await as(A, 'select 1 from public.marks')).rows).toHaveLength(1); expect((await as(A, "select count(*)::int n from public.history where kind <> 'brief'")).rows).toEqual([{ n: 300 }]);
    const onBrief = (who: string, at: string) => as(who, `select public.save_brief_mark('${at}', 'pink', 'made on the brief', 0, '') id`);
    expect((await onBrief(A, 'us-9-9')).rows[0].id, 'no saved brief there').toBeNull(); const bm = String((await onBrief(A, 'us-393-503')).rows[0].id); expect((await as(A, `select brief_id is not null b from public.marks where id = ${bm}`)).rows).toEqual([{ b: true }]); expect(String((await mark(A, bm, 'blue', 'mine')).rows[0].id)).toBe(bm); await expect(onBrief(null as unknown as string, 'us-393-503')).rejects.toThrow(/permission denied/);
    await as(A, "delete from public.history where kind = 'brief'"); expect((await as(A, 'select quote from public.marks')).rows).toEqual([{ quote: 'black armband' }]);
    await db.query("insert into public.marks (user_id, case_id, style, quote, start_at) select $1, 'us-1-1', 'pink', 'x', n from generate_series(1, 500) n", [A]); await expect(mark(A, 'null', 'blue', '', 'us-1-1')).rejects.toThrow(/too many marks/); expect((await mark(A, 'null', 'blue', '')).rows[0].id).toBeTruthy();
  });
  const use = async (who: string | null, kind: string, fresh = true) => (await as(who, `select public.start_use('${kind}', ${fresh}) r`)).rows[0].r;
  it('uses the same limits as the site shows', async () => {
    for (const plan of ['free', 'pro'] as const) for (const [k, n] of Object.entries(LIMITS[plan])) expect((await db.query(`select public.plan_limit('${k}', '${plan}') n`)).rows, `${plan} ${k}`).toEqual([{ n }]);
    for (const [k, n] of Object.entries(PACK)) expect((await db.query(`select public.plan_limit('${k}', 'pack') n`)).rows, `pack ${k}`).toEqual([{ n }]);
  });
  it('keeps the judge to Pro', async () => { for (const k of ['practice', 'feedback']) expect(await use(B, k)).toBe('mine'); });
  it('charges more for a pack than it could ever cost', () => {
    const cents = { ask: 3, precedent: 1.5, brief: 1, practice: 1, feedback: 1, guidance: 4, sort: 1 };
    const cost = Object.entries(cents).reduce((a, [k, c]) => a + c * PACK[k as keyof typeof PACK], 0);
    expect(cost).toBeLessThan((PACK_PRICE * 0.971 - 0.3) * 100); // after Stripe's fee
  });
  it('keeps the free budget under $10 a month', async () => {
    const cents = { ask: 3, precedent: 1.5, brief: 1, practice: 0.5, feedback: 0.2, guidance: 4, sort: 0.2 };
    let sum = 0; for (const [k, c] of Object.entries(cents)) sum += c * (await db.query<{ n: number }>(`select public.plan_limit('${k}', 'site') n`)).rows[0].n;
    expect(sum).toBeLessThanOrEqual(1000);
  });
  it('counts each kind on its own, per person and for the whole site', async () => {
    for (let i = 0; i < 8; i++) expect(await use(A, 'ask')).toBe('ok');
    expect(await use(A, 'ask')).toBe('mine'); expect(await use(B, 'ask')).toBe('ok'); expect(await use(A, 'precedent')).toBe('ok');
    await expect(use(null, 'ask')).rejects.toThrow(/permission denied/); await expect(use(A, 'everything')).rejects.toThrow(/unknown kind/);
    for (const q of ['select * from public.ask_log', 'delete from public.ask_log', 'select * from public.subscriptions', `insert into public.subscriptions (user_id, status) values ('${A}', 'active')`, `select public.is_pro('${A}')`, "select public.plan_limit('ask', 'free')"]) await expect(as(A, q), q).rejects.toThrow(/permission denied/);
    expect((await as(A, 'select public.my_usage() u')).rows[0].u).toMatchObject({ pro: false, gift: false, billing: false, told: false, used: { ask: 8, precedent: 1 } });
    await db.exec("insert into public.ask_log (kind) select 'ask' from generate_series(1, 151)");
    expect(await use(B, 'ask')).toBe('site'); expect(await use(B, 'ask', false)).toBe('ok'); expect(await use(B, 'precedent')).toBe('ok');
  });
  it('gives Pro its own limits, and a paying member is not held back by the free budget', async () => {
    const plan = (row: string) => db.exec(`delete from public.subscriptions; insert into public.subscriptions (user_id, status, until, gift) values ('${A}', ${row})`);
    await plan("'active', now() + interval '9 days', false"); expect(await use(A, 'ask')).toBe('ok'); expect((await as(A, 'select public.my_usage() u')).rows[0].u).toMatchObject({ pro: true });
    await db.exec(`insert into public.ask_log (kind, user_id, on_us) select 'ask', '${A}', false from generate_series(1, 91)`); expect(await use(A, 'ask')).toBe('mine');
    await db.exec(`delete from public.ask_log where user_id = '${A}'`);
    await db.exec("insert into public.ask_log (kind) select 'ask' from generate_series(1, 8)"); await plan("'active', null, true"); expect(await use(A, 'ask')).toBe('site'); expect(await use(A, 'brief')).toBe('ok');
    for (const over of ["'active', now() - interval '1 minute', false", "'canceled', now() + interval '9 days', false", "'unpaid', now() + interval '9 days', false"]) { await plan(over); expect((await as(A, 'select public.my_usage() u')).rows[0].u, over).toMatchObject({ pro: false }); }
    await db.exec("update public.ask_log set asked_at = now() - interval '32 days'"); expect(await use(A, 'ask')).toBe('ok');
  });
  it('keeps practice purchases inside the free budget', async () => {
    await db.exec(`delete from public.ask_log; delete from public.subscriptions; insert into public.subscriptions (user_id, status, until, test) values ('${A}', 'active', now() + interval '9 days', true); insert into public.ask_log (kind) select 'ask' from generate_series(1, 160)`);
    expect((await as(A, 'select public.my_usage() u')).rows[0].u).toMatchObject({ pro: true }); expect(await use(A, 'ask')).toBe('site');
    await db.exec('delete from public.ask_log; delete from public.subscriptions');
  });
  it('uses a pack only after the month runs out, keeps the rest for later, and needs Pro', async () => {
    const extra = async () => ((await as(A, 'select public.my_usage() u')).rows[0].u as { used: Record<string, number>; extra: Record<string, number> });
    const pro = (on: boolean) => db.exec(`delete from public.subscriptions; ${on ? `insert into public.subscriptions (user_id, status, until, customer) values ('${A}', 'active', now() + interval '9 days', 'cus_p')` : ''}`);
    await pro(true); await db.exec(`insert into public.packs (session, user_id) values ('cs_a', '${A}'); insert into public.ask_log (kind, user_id, on_us) select 'guidance', '${A}', false from generate_series(1, 14)`);
    expect(await use(A, 'guidance')).toBe('ok'); expect(await extra()).toMatchObject({ used: { guidance: 15 }, extra: { guidance: 8, ask: 50 } });
    for (let i = 0; i < 3; i++) expect(await use(A, 'guidance')).toBe('ok'); expect(await extra()).toMatchObject({ used: { guidance: 15 }, extra: { guidance: 5 } });
    await db.query(`select public.give_back('${A}', 'guidance')`); expect(await extra()).toMatchObject({ extra: { guidance: 6 } });
    await pro(false); expect(await use(A, 'guidance')).toBe('mine'); await pro(true);
    await db.exec("update public.ask_log set asked_at = now() - interval '32 days'"); expect(await use(A, 'guidance')).toBe('ok'); expect(await extra()).toMatchObject({ used: { guidance: 1 }, extra: { guidance: 6 } });
    await db.exec(`insert into public.ask_log (kind, user_id, on_us) select 'guidance', '${A}', false from generate_series(1, 14)`);
    for (let i = 0; i < 6; i++) expect(await use(A, 'guidance')).toBe('ok'); expect(await use(A, 'guidance')).toBe('mine');
    await db.exec("update public.packs set refunded = true"); expect(await extra()).toMatchObject({ extra: { guidance: 0, ask: 0 } });
    for (const q of ['select * from public.packs', `insert into public.packs (session, user_id) values ('free', '${A}')`, `select public.pack_left('${A}', 'ask')`]) await expect(as(A, q), q).rejects.toThrow(/permission denied/);
    await db.exec('delete from public.packs; delete from public.ask_log; delete from public.subscriptions');
  });
  it('remembers who wants to hear about Pro, and forgets on request', async () => {
    const told = async () => ((await as(A, 'select public.my_usage() u')).rows[0].u as { told: boolean }).told;
    await as(A, 'select public.want_pro(true)'); expect(await told()).toBe(true); await as(A, 'select public.want_pro(false)'); expect(await told()).toBe(false);
    await expect(as(A, 'update public.profiles set wants_pro_at = now()')).rejects.toThrow(/permission denied/);
    for (const k of ['precedent', 'ask', 'brief', 'practice']) await as(A, `select public.remember('${k}', 'Can a school do this?')`);
  });
  it('gives Pro for a while with a code, once per person, and stops guessing', async () => {
    const code = async (who: string | null, c: string) => (await as(who, `select public.use_code('${c}') r`)).rows[0].r, mine = async (who: string) => (await as(who, 'select public.my_usage() u')).rows[0].u;
    await db.exec("delete from public.subscriptions; insert into public.promo_codes (code, days, most, ends, active) values ('testcode', 90, 1, null, true), ('oldcode', 90, 5, now() - interval '1 day', true), ('offcode', 90, 5, null, false)");
    await expect(code(null, 'testcode')).rejects.toThrow(/permission denied/);
    for (const t of ['promo_codes', 'promo_uses', 'promo_tries']) await expect(as(A, `select * from public.${t}`), t).rejects.toThrow(/permission denied/);
    expect([await code(A, 'nope'), await code(A, 'oldcode'), await code(A, 'offcode'), await code(A, '')]).toEqual(['bad', 'over', 'bad', 'bad']); expect(await mine(A)).toMatchObject({ pro: false });
    expect(await code(A, '  TestCode ')).toBe('ok'); expect(await mine(A)).toMatchObject({ pro: true, gift: true, billing: false });
    expect(Math.round((await db.query<{ d: number }>("select extract(epoch from until - now()) / 86400 d from public.subscriptions")).rows[0].d)).toBe(90);
    expect(await code(A, 'testcode')).toBe('used'); expect(await code(B, 'testcode')).toBe('over'); expect(await code(A, 'oldcode')).toBe('pro');
    await db.exec("update public.subscriptions set until = now() - interval '1 minute'"); expect(await mine(A)).toMatchObject({ pro: false }); expect(await code(A, 'testcode')).toBe('used');
    for (let i = 0; i < 2; i++) await code(A, 'guess'); expect(await code(A, 'guess')).toBe('slow');
    await db.exec('delete from public.subscriptions');
  });
  it('deletes only the person who asked, and everything tied to them', async () => {
    await as(A, 'select public.delete_my_account()');
    expect((await db.query('select id from auth.users')).rows).toEqual([{ id: B }]);
    expect((await db.query('select id from public.profiles')).rows).toEqual([{ id: B }]);
    expect((await db.query('select count(*)::int n from public.reports')).rows).toEqual([{ n: 0 }]);
    expect((await db.query('select * from public.subscriptions')).rows).toEqual([]);
    for (const t of ['history', 'notes', 'case_courses']) expect((await db.query(`select distinct user_id from public.${t}`)).rows).toEqual([{ user_id: B }]);
  });
});
