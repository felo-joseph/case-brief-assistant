import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { AUTH_ON, SUPABASE, isAuthCookie } from '@/lib/auth-config';

// Keeps signed-in people signed in. Visitors without a session skip all of it.
export async function proxy(req: NextRequest) {
  if (!AUTH_ON || !req.cookies.getAll().some((c) => isAuthCookie(c.name))) return NextResponse.next();
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(SUPABASE.url, SUPABASE.key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list, extra) => {
        for (const { name, value } of list) req.cookies.set(name, value);
        res = NextResponse.next({ request: req });
        for (const { name, value, options } of list) res.cookies.set(name, value, options);
        for (const [k, v] of Object.entries(extra ?? {})) res.headers.set(k, v);
      },
    },
  });
  await sb.auth.getClaims();
  return res;
}
export const config = { matcher: ['/((?!_next/|favicon.ico|icon|.*\\.(?:png|jpg|svg|webp|woff2?|js|css|wasm)$).*)'] };
