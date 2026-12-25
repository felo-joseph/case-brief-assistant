// A small stand-in for Supabase, for testing sign-in on this computer only.
import http from 'node:http';
import { rest } from './real-rules.mjs';
import { generateKeyPairSync, randomUUID, sign, createHash } from 'node:crypto';
const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'ES256', use: 'sig', key_ops: ['verify'] };
const b64 = (o) => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
export const state = { users: new Map(), profiles: new Map(), codes: new Map(), refresh: new Map(), reports: [], history: [], notes: [], uses: [], subs: new Map(), emails: new Map(), limit: 'ok', broken: false, down: '', ttl: 3600 };
const base = (port) => `http://127.0.0.1:${port}`;
// With a database, rows and limits follow the real supabase/schema.sql instead of the shortcuts below.
export function start(port, db) {
  const jwt = (u) => { const now = Math.floor(Date.now() / 1000); const h = `${b64({ alg: 'ES256', kid: 'k1', typ: 'JWT' })}.${b64({ sub: u.id, email: u.email, aud: 'authenticated', role: 'authenticated', iss: `${base(port)}/auth/v1`, iat: now, exp: now + state.ttl, is_anonymous: false })}`; return `${h}.${sign('sha256', Buffer.from(h), { key: privateKey, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`; };
  const session = (u) => { const r = randomUUID(); state.refresh.set(r, u.id); return { access_token: jwt(u), token_type: 'bearer', expires_in: state.ttl, expires_at: Math.floor(Date.now() / 1000) + state.ttl, refresh_token: r, user: pub(u) }; };
  const pub = (u) => ({ id: u.id, email: u.email, aud: 'authenticated', role: 'authenticated', app_metadata: {}, user_metadata: {}, identities: [], created_at: new Date().toISOString() });
  const make = (email, password, ok) => { const u = { id: randomUUID(), email, password, ok }; state.users.set(u.id, u); state.profiles.set(u.id, { id: u.id, email, name: null, role: null, school: null, wants_email: false, save_history: true, created_at: new Date().toISOString() }); return u; };
  const by = (email) => [...state.users.values()].find((u) => u.email === email);
  return http.createServer(async (req, res) => {
    if (state.down === 'cut') return req.socket.destroy();
    if (state.down === 'error') { res.writeHead(503, { 'Content-Type': 'application/json' }); return res.end('{"message":"x"}'); }
    if (state.down === 'hang') return;
    const u = new URL(req.url, base(port)); let raw = ''; for await (const c of req) raw += c; const body = raw ? JSON.parse(raw) : {};
    const send = (s, o) => { res.writeHead(s, { 'Content-Type': 'application/json', 'x-supabase-api-version': '2024-01-01' }); res.end(o === undefined ? '' : JSON.stringify(o)); };
    const sub = () => { try { return JSON.parse(Buffer.from(req.headers.authorization.split('.')[1], 'base64url')).sub; } catch { return null; } }; // like the real one, a deleted person's pass still works until it runs out
    const who = () => { try { return state.users.get(JSON.parse(Buffer.from(req.headers.authorization.split('.')[1], 'base64url')).sub); } catch { return null; } };
    const p = u.pathname;
    if (p === '/auth/v1/.well-known/jwks.json') return send(200, { keys: [jwk] });
    if (p === '/auth/v1/authorize') { const code = randomUUID(); state.codes.set(code, { challenge: u.searchParams.get('code_challenge'), email: u.searchParams.get('as') ?? 'google.user@school.test' }); const to = new URL(u.searchParams.get('redirect_to')); to.searchParams.set('code', code); res.writeHead(302, { Location: to.href }); return res.end(); }
    // Google itself: signs a pass and posts it back with a form, like the real one.
    if (p === '/google') { const q = u.searchParams, pass = `${b64({ alg: 'none' })}.${b64({ email: q.get('as') ?? / as=(\S+)/.exec(req.headers['user-agent'] ?? '')?.[1] ?? 'google.user@school.test', nonce: q.get('nonce'), aud: q.get('client_id') })}.x`; res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end(`<form method="post" action="${q.get('redirect_uri')}"><input name="state" value="${q.get('state')}"><input name="id_token" value="${pass}"></form><script>document.forms[0].submit()</script>`); }
    if (p === '/auth/v1/token') {
      const g = u.searchParams.get('grant_type');
      if (g === 'pkce') { const c = state.codes.get(body.auth_code); state.codes.delete(body.auth_code); if (!c || createHash('sha256').update(body.code_verifier).digest('base64url') !== c.challenge) return send(400, { code: 'bad_code_verifier', message: 'bad' }); const x = by(c.email) ?? make(c.email, null, true); if (db) await db.query('insert into auth.users values ($1, $2) on conflict do nothing', [x.id, x.email]); return send(200, session(x)); }
      if (g === 'id_token') { let c; try { c = JSON.parse(Buffer.from(body.id_token.split('.')[1], 'base64url')); } catch { return send(400, { code: 'bad_jwt', message: 'bad' }); } if (createHash('sha256').update(body.nonce ?? '').digest('hex') !== c.nonce) return send(400, { code: 'bad_nonce', message: 'bad' }); const x = by(c.email) ?? make(c.email, null, true); if (db) await db.query('insert into auth.users values ($1, $2) on conflict do nothing', [x.id, x.email]); return send(200, session(x)); }
      if (g === 'password') { const x = by(body.email); if (!x || x.password !== body.password) return send(400, { code: 'invalid_credentials', message: 'no' }); return x.ok ? send(200, session(x)) : send(400, { code: 'email_not_confirmed', message: 'no' }); }
      const x = state.users.get(state.refresh.get(body.refresh_token)); return x ? send(200, session(x)) : send(400, { code: 'refresh_token_not_found', message: 'no' });
    }
    if (p === '/auth/v1/signup') return send(200, pub(by(body.email) ?? make(body.email, body.password, false)));
    if (p === '/auth/v1/verify') { const x = by(body.token_hash); if (!x) return send(403, { code: 'otp_expired', message: 'no' }); x.ok = true; return send(200, session(x)); }
    if (p === '/auth/v1/recover') return send(200, {});
    if (p === '/auth/v1/logout') return send(204);
    if (p === '/auth/v1/user') { const x = who(); if (!x) return send(401, { message: 'no' }); if (req.method === 'PUT' && body.password) x.password = body.password; return send(200, pub(x)); }
    if (db && p.startsWith('/rest/')) { const [status, out] = await rest(db, req, u, body, req.headers.apikey === 'secret-db' ? 'service' : sub()); if (p.endsWith('delete_my_account') && status < 300) state.users.delete(sub()); return send(status, out); }
    if (p === '/rest/v1/subscriptions') {
      if (req.headers.apikey !== 'secret-db') return send(401, { message: 'no' });
      if (req.method === 'POST') { state.subs.set(body.user_id, body); return send(201); }
      const row = state.subs.get(u.searchParams.get('user_id')?.slice(3)); return send(200, row ? [row] : []);
    }
    if (p === '/rest/v1/billing_emails') { if (req.headers.apikey !== 'secret-db') return send(401, { message: 'no' }); if (req.method === 'POST') { state.emails.set(body.event, body); return send(201); } const row = state.emails.get(u.searchParams.get('event')?.slice(3)); return send(200, row ? [row] : []); }
    const me = who(); if (!me) return send(401, { message: 'no' });
    if (p === '/rest/v1/profiles') { const row = state.profiles.get(u.searchParams.get('id')?.slice(3)); if (!row || row.id !== me.id) return send(200, []); if (req.method === 'PATCH') Object.assign(row, body); return send(200, [row]); }
    if (p === '/rest/v1/reports') { state.reports.push(body); return send(201); }
    if (state.broken && /history|notes|remember|save_note|my_cases|marks|courses/.test(p)) return send(404, { code: 'PGRST205', message: 'no such table' });
    if (p === '/rest/v1/rpc/remember') {
      if (body.p_kind !== 'reading' && !state.profiles.get(me.id).save_history) return send(200, false);
      const old = body.p_ref && state.history.find((x) => x.user_id === me.id && x.ref === body.p_ref);
      if (old) old.seen_at = new Date().toISOString(); else state.history.push({ id: state.history.length + 1, user_id: me.id, kind: body.p_kind, ref: body.p_ref, title: body.p_title, data: body.p_data, seen_at: new Date().toISOString() });
      return send(200, true);
    }
    if (p === '/rest/v1/rpc/start_use') { if (state.limit === 'ok') state.uses.push({ kind: body.p_kind, fresh: body.p_new }); return send(200, state.limit); }
    if (p === '/rest/v1/rpc/my_usage') { const s = state.subs.get(me.id), used = {}; for (const x of state.uses) used[x.kind] = (used[x.kind] ?? 0) + 1; return send(200, { pro: ['active', 'past_due'].includes(s?.status) && Date.parse(s.until) > Date.now(), gift: false, until: s?.until ?? null, ending: s?.ending ?? false, billing: Boolean(s?.customer), told: Boolean(state.profiles.get(me.id).wants_pro_at), used }); }
    if (p === '/rest/v1/rpc/want_pro') { state.profiles.get(me.id).wants_pro_at = body.p_on ? 'now' : null; return send(204); }
    if (p === '/rest/v1/rpc/save_note') { state.notes = state.notes.filter((n) => n.user_id !== me.id || n.case_id !== body.p_case); if (body.p_body) state.notes.push({ user_id: me.id, case_id: body.p_case, body: body.p_body, updated_at: new Date().toISOString() }); return send(204); }
    if (p === '/rest/v1/marks' || p === '/rest/v1/case_courses') return send(200, []);
    if (p === '/rest/v1/rpc/my_cases') { const k = { courses: [], marks: 0, latest: [], note: '', brief: null }; return send(200, [...state.notes.filter((n) => n.user_id === me.id).map((n) => ({ ...k, case_id: n.case_id, note: n.body, at: n.updated_at })), ...state.history.filter((h) => h.user_id === me.id && h.kind === 'brief').map((h) => ({ ...k, case_id: h.ref.slice(6), brief: h.id, at: h.seen_at }))]); }
    if (p === '/rest/v1/history' || p === '/rest/v1/notes') {
      const t = p.slice(9); const hit = (x) => x.user_id === me.id && ['id', 'case_id', 'ref'].every((k) => !u.searchParams.has(k) || `eq.${x[k]}` === u.searchParams.get(k) || (/^in\.\((.*)\)$/.exec(u.searchParams.get(k))?.[1].split(',') ?? []).includes(String(x[k])));
      if (req.method === 'DELETE') { state[t] = state[t].filter((x) => !hit(x) || u.searchParams.get('kind') === `neq.${x.kind}`); return send(204); }
      return send(200, state[t].filter((x) => hit(x) && u.searchParams.get('kind') !== `neq.${x.kind}`));
    }
    if (p === '/rest/v1/rpc/delete_my_account') { state.users.delete(me.id); state.profiles.delete(me.id); return send(204); }
    send(404, { message: p });
  }).listen(port, '127.0.0.1');
}
