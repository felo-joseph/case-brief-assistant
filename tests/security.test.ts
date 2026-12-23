import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { expect, it } from 'vitest';
import { tooFast } from '../lib/brake';
import { safeCookie } from '../lib/auth-config';
import { securityHeaders } from '../lib/security-headers';

it('has no secret keys in any file git tracks', () => {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' }).trim().split('\n').filter((f) => !/\.(db|jpg|png|webp|woff2?|ico|pdf)$/.test(f) && fs.existsSync(f));
  const KEY = /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{16,}|\bwhsec_[A-Za-z0-9+/]{24,}|\bsk-ant-[\w-]{20,}|\bsb_secret_[\w-]{16,}|\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{16,}|\bgh[pousr]_[A-Za-z0-9]{30,}|\bAKIA[A-Z0-9]{16}\b|-----BEGIN [A-Z ]*PRIVATE KEY/;
  expect(files.length).toBeGreaterThan(50);
  expect(files.filter((f) => KEY.test(fs.readFileSync(f, 'utf8')))).toEqual([]);
});
it('never sends a server secret to the browser', () => {
  const files = ['app', 'components', 'lib'].flatMap((d) => fs.readdirSync(d, { recursive: true }).map((f) => `${d}/${f}`)).filter((f) => /\.tsx?$/.test(f));
  for (const f of files) { const s = fs.readFileSync(f, 'utf8'); if (/^['"]use client/.test(s)) expect(/process\.env\.(?!NEXT_PUBLIC_|NODE_ENV)/.test(s), f).toBe(false); }
  expect(files.filter((f) => /NEXT_PUBLIC_\w*(SECRET|PRIVATE|SERVICE)/.test(fs.readFileSync(f, 'utf8')))).toEqual([]);
});
it('every API route checks who is asking', () => {
  for (const f of fs.readdirSync('app/api', { recursive: true }).map((x) => `app/api/${x}`).filter((x) => x.endsWith('route.ts'))) expect(/viewer\(\)|readEvent\(/.test(fs.readFileSync(f, 'utf8')), f).toBe(true);
});
it('slows down one person without slowing the rest, and lets them back in', () => {
  const t = 1_000_000; for (let i = 0; i < 5; i++) expect(tooFast('a', 5, t + i)).toBe(false);
  expect(tooFast('a', 5, t + 9)).toBe(true); expect(tooFast('b', 5, t + 9)).toBe(false); expect(tooFast('a', 5, t + 60_001)).toBe(false);
});
it('locks down pages and cookies', () => {
  const h = new Map(securityHeaders({ dev: false, hosted: true, supabase: 'https://x.supabase.co/' }).map((x) => [x.key, x.value]));
  expect(h.get('Content-Security-Policy')).toContain("object-src 'none'"); expect(h.get('Content-Security-Policy')).not.toContain('unsafe-eval'); expect(h.get('Content-Security-Policy')).toMatch(/form-action [^;]*https:\/\/x\.supabase\.co(;|$)/);
  expect(h.get('Strict-Transport-Security')).toMatch(/max-age=63072000/); expect(safeCookie({ httpOnly: false, path: '/' })).toMatchObject({ httpOnly: true, path: '/' });
});
