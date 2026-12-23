// Runs the real supabase/schema.sql on this computer, so tests meet the same limits and privacy rules as the live site.
import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
export async function realRules() {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; grant usage on schema auth, public to anon, authenticated, service_role;
    create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    alter default privileges in schema public grant all on tables to anon, authenticated;`);
  await db.exec(fs.readFileSync('supabase/schema.sql', 'utf8'));
  return db;
}
const name = (s) => { if (!/^[a-z_]+$/.test(s)) throw new Error(`odd name ${s}`); return s; };
/** The few kinds of request the site makes, turned into SQL and run as that person. */
export async function rest(db, req, u, body, who) {
  const what = u.pathname.replace('/rest/v1/', ''), args = [], q = u.searchParams, put = (v) => `$${args.push(v)}`;
  const where = () => { const w = [...q].filter(([k]) => !['select', 'order', 'limit', 'columns', 'on_conflict'].includes(k)).map(([k, v]) => { if (v.startsWith('in.(')) return `${name(k)}::text in (${v.slice(4, -1).split(',').map(put)})`; const [, op, x] = /^(eq|neq)\.(.*)$/s.exec(v) ?? []; if (!op) throw new Error(`odd filter ${v}`); return `${name(k)}::text ${op === 'eq' ? '=' : '<>'} ${put(x)}`; }); return w.length ? ` where ${w.join(' and ')}` : ''; };
  const cols = Object.keys(body), rpc = what.startsWith('rpc/');
  let sql;
  if (rpc) sql = `select public.${name(what.slice(4))}(${cols.map((k) => `${name(k)} => ${put(body[k])}`).join(', ')}) as out`;
  else if (req.method === 'POST') sql = `insert into public.${name(what)} (${cols.map(name)}) values (${cols.map((k) => put(body[k]))})${/merge-duplicates/.test(req.headers.prefer ?? '') ? ` on conflict (user_id) do update set ${cols.map((k) => `${k} = excluded.${k}`)}` : ''}`;
  else if (req.method === 'PATCH') sql = `update public.${name(what)} set ${cols.map((k) => `${name(k)} = ${put(body[k])}`)}${where()}${q.has('select') ? ` returning ${q.get('select').split(',').map(name)}` : ''}`;
  else if (req.method === 'DELETE') sql = `delete from public.${name(what)}${where()}`;
  else { const [by, way] = (q.get('order') ?? '').split('.'); sql = `select ${q.get('select') === '*' ? '*' : q.get('select').split(',').map(name)} from public.${name(what)}${where()}${by ? ` order by ${name(by)} ${way === 'desc' ? 'desc' : 'asc'}` : ''}${q.has('limit') ? ` limit ${Number(q.get('limit'))}` : ''}`; }
  try {
    const rows = await db.transaction(async (tx) => {
      await tx.query("select set_config('test.uid', $1, true)", [who && who !== 'service' ? who : '']);
      await tx.exec(`set local role ${who === 'service' ? 'service_role' : who ? 'authenticated' : 'anon'}`);
      return (await tx.query(sql, args)).rows;
    });
    return [200, rpc ? rows[0].out || rows[0].out === false ? rows[0].out : null : rows];
  } catch (e) { return [/permission denied|row-level/.test(e.message) ? 403 : 400, { code: e.code, message: e.message }]; }
}
