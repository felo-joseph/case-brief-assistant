import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { AUTH_ON, MARK, MARK_COOKIE, SUPABASE, isAuthCookie, safeCookie } from '@/lib/auth-config';
import { patient } from '@/lib/supabase/fetch';
import { PER_MINUTE, tooFast } from '@/lib/brake';

const MOST = 1_000_000; // characters in any one request
const stop = (req: NextRequest, status: number, error: string) => (req.nextUrl.pathname.startsWith('/api/') ? NextResponse.json({ error }, { status, headers: { 'Cache-Control': 'no-store', ...(status === 429 ? { 'Retry-After': '60' } : {}) } }) : new NextResponse(error, { status, headers: { 'Content-Type': 'text/plain' } })); // exactly this type, or the page cannot read the words

// Keeps signed-in people signed in, and slows down anyone sending too much. Every form, tool and sign-in link passes here.
export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  // Stripe proves who it is with a signature, and can send many at once.
  if (path === '/api/billing/webhook') return NextResponse.next();
  // An address that is not valid text, such as /cases/%E0%A4%A, would crash the page.
  try { decodeURIComponent(path); } catch { return stop(req, 404, 'We could not find that page.'); }
  const acts = req.method !== 'GET' && req.method !== 'HEAD';
  if (acts && Number(req.headers.get('content-length') ?? 0) > MOST) return stop(req, 413, 'That is too much to send at once.');
  const counted = acts || path.startsWith('/api/') || path.startsWith('/auth/');
  const address = () => `ip:${(req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim()}`;
  const SLOW = 'That was a lot of requests in one minute. Wait a moment and try again.';

  if (!AUTH_ON || !req.cookies.getAll().some((c) => isAuthCookie(c.name))) {
    const joining = /^\/(auth|login|signup)(\/|$)/.test(path);
    if (counted && tooFast(joining ? `in:${address()}` : address(), joining ? PER_MINUTE.signIn : PER_MINUTE.address)) return stop(req, 429, SLOW);
    const res = NextResponse.next();
    if (req.cookies.has(MARK)) res.cookies.delete(MARK);
    return res;
  }
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(SUPABASE.url, SUPABASE.key, {
    global: { fetch: patient },
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list, extra) => {
        for (const { name, value } of list) req.cookies.set(name, value);
        res = NextResponse.next({ request: req });
        for (const { name, value, options } of list) res.cookies.set(name, value, safeCookie(options));
        for (const [k, v] of Object.entries(extra ?? {})) res.headers.set(k, v);
      },
    },
  });
  const id = (await sb.auth.getClaims()).data?.claims?.sub;
  // Highlights, notes, courses and history have their own count, so marking up a case never locks someone out of a search.
  const saving = Boolean(id) && acts && (!path.startsWith('/api/') || /^\/api\/(marks|history)$/.test(path));
  if (counted && tooFast(saving ? `saving:${id}` : id ? `id:${id}` : address(), saving ? PER_MINUTE.saving : id ? PER_MINUTE.person : PER_MINUTE.address)) return stop(req, 429, SLOW);
  if (id && !req.cookies.has(MARK)) res.cookies.set(MARK, '1', MARK_COOKIE);
  if (!id && req.cookies.has(MARK)) res.cookies.delete(MARK);
  return res;
}
export const config = { matcher: ['/((?!_next/|favicon.ico|icon|.*\\.(?:png|jpg|svg|webp|woff2?|js|css|wasm)$).*)'] };
