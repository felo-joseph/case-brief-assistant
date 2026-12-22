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

/** Only paths on this site, so a link can never send someone elsewhere. */
export function safePath(next: unknown, fallback = '/'): string {
  if (typeof next !== 'string' || next.length > 500 || !next.startsWith('/')) return fallback;
  try {
    const u = new URL(next, 'http://x.invalid');
    if (u.origin !== 'http://x.invalid' || u.pathname.startsWith('//') || /[\\\u0000-\u001f]/.test(next)) return fallback;
    return /^\/(auth|login|signup|forgot|welcome)(\/|$)/.test(u.pathname) ? fallback : u.pathname + u.search + u.hash;
  } catch { return fallback; }
}
