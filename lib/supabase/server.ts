import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { patient } from './fetch';
import { MARK, MARK_COOKIE, SUPABASE, isAuthCookie, safeCookie } from '@/lib/auth-config';

/** One client per request. Never share it, because it carries one person's session. */
export async function supabase() {
  const jar = await cookies();
  return createServerClient(SUPABASE.url, SUPABASE.key, {
    global: { fetch: patient }, db: { retry: false },
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => { try { for (const { name, value, options } of list) jar.set(name, value, safeCookie(options)); if (list.some((c) => isAuthCookie(c.name))) { if (list.some((c) => isAuthCookie(c.name) && c.value)) jar.set(MARK, '1', MARK_COOKIE); else jar.delete(MARK); } } catch { /* Pages cannot set cookies. proxy.ts already refreshed them. */ } },
    },
  });
}
