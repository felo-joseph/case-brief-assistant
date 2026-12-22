import { describe, expect, it } from 'vitest';
import { OPEN_CASES, PREVIEW_WORDS, opening } from '@/lib/access';
import { isAuthCookie, safePath } from '@/lib/auth-config';
import { allCases, getOpinions } from '@/lib/db';
import { BOTH_SIDES, FLIP } from '@/lib/samples';

describe('free preview', () => {
  it('shows only the start of the lead opinion, never a dissent on its own', () => {
    for (const c of allCases()) {
      const all = getOpinions(c.id)!;
      const { ops, locked } = opening(c.id, all);
      if (OPEN_CASES.has(c.id)) { expect(locked).toBe(false); continue; }
      if (!locked) { expect(ops, c.cite).toEqual(all); continue; }
      expect(ops, c.cite).toHaveLength(1);
      expect(ops[0].type, c.cite).toMatch(/majority|plurality/);
      expect(ops[0].paras.length, c.cite).toBeGreaterThan(0);
      const words = ops[0].paras.slice(0, -1).map((p) => p.text).join(' ').split(/\s+/).length;
      expect(words, c.cite).toBeLessThan(PREVIEW_WORDS + 80);
    }
  });
  it('keeps every case quoted in a sample open', () => {
    const used = [...BOTH_SIDES.sides.flatMap((s) => s.points.map((p) => p.quote.id)), FLIP.caseId, FLIP.base.quote.id, ...FLIP.flips.map((f) => f.quote.id)];
    for (const id of used) expect(OPEN_CASES.has(id), id).toBe(true);
  });
});
describe('where sign-in sends you', () => {
  it.each(['/cases/us-410-113', '/check?example=1', '/cases#p5'])('allows %s', (p) => expect(safePath(p)).toBe(p));
  it.each(['https://evil.example', '//evil.example', '/\\evil.example', 'javascript:alert(1)', '/login', '/auth/callback', '/signup?next=/x', '', null, ['x'], '/a\nb', '/.//evil.example/..//evil.example'])('refuses %s', (p) => { const r = safePath(p); expect(new URL(r, 'https://me.example').origin).toBe('https://me.example'); expect(r).not.toMatch(/^\/(login|auth|signup)|^\/\//); });
  it('spots only session cookies', () => { expect(isAuthCookie('sb-abc-auth-token.0')).toBe(true); expect(isAuthCookie('sb-abc-auth-token-code-verifier')).toBe(false); });
});
