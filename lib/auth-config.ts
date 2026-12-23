// Accounts are on only when both Supabase settings exist. Until then every tool
// stays open and the sign-up page says so.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
export const SUPABASE = { url, key };
export const AUTH_ON = Boolean(url && key);
/** Email sign-in needs a real mail sender, so it has its own switch. */
export const EMAIL_ON = AUTH_ON && process.env.NEXT_PUBLIC_EMAIL_SIGN_IN === 'on';
export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? '';
export const isAuthCookie = (name: string) => /^sb-.+-auth-token(\.\d+)?$/.test(name);

/** The session cookie is hidden from scripts, so a stolen script cannot read it. */
const secure = Boolean(process.env.VERCEL);
export const safeCookie = <T extends object>(options: T) => ({ ...options, httpOnly: true, secure, sameSite: 'lax' as const });
/** Says only that someone is signed in, so the menu can show the right links. It opens nothing. */
export const MARK = 'fj-in';
export const MARK_COOKIE = { path: '/', secure, sameSite: 'lax' as const, maxAge: 400 * 86_400 };

/** Only paths on this site, so a link can never send someone elsewhere. */
export function safePath(next: unknown, fallback = '/'): string {
  if (typeof next !== 'string' || next.length > 500 || !next.startsWith('/')) return fallback;
  try {
    const u = new URL(next, 'http://x.invalid');
    if (u.origin !== 'http://x.invalid' || u.pathname.startsWith('//') || /[\\\u0000-\u001f]/.test(next)) return fallback;
    return /^\/(auth|login|signup|forgot|welcome)(\/|$)/.test(u.pathname) ? fallback : u.pathname + u.search + u.hash;
  } catch { return fallback; }
}
