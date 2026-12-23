import { describe, expect, it } from 'vitest';
import { isAuthCookie, safePath } from '@/lib/auth-config';

describe('where sign-in sends you', () => {
  it.each(['/cases/us-410-113', '/check?example=1', '/cases#p5'])('allows %s', (p) => expect(safePath(p)).toBe(p));
  it.each(['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '/login', '/auth/callback', '/signup?next=/x', '', null, ['x'], '/a\nb', '/.//evil.example/..//evil.example'])('refuses %s', (p) => { const r = safePath(p); expect(new URL(r, 'https://me.example').origin).toBe('https://me.example'); expect(r).not.toMatch(/^\/(login|auth|signup)|^\/\//); });
  it('spots only session cookies', () => { expect(isAuthCookie('sb-abc-auth-token.0')).toBe(true); expect(isAuthCookie('sb-abc-auth-token-code-verifier')).toBe(false); });
});
