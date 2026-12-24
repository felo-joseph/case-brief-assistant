import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { AUTH_ON, isAuthCookie } from './auth-config';
import { supabase } from './supabase/server';

export type Viewer = { full: boolean; user: { id: string; email: string } | null };
/** Who is asking, and whether they get everything. The token's signature is checked. */
export const viewer = cache(async (): Promise<Viewer> => {
  if (!AUTH_ON) return { full: true, user: null };
  if (!(await cookies()).getAll().some((c) => isAuthCookie(c.name))) return { full: false, user: null };
  const { data } = await (await supabase()).auth.getClaims();
  const c = data?.claims;
  return c?.sub && !c.is_anonymous ? { full: true, user: { id: c.sub, email: String(c.email ?? '') } } : { full: false, user: null };
});
/** The address people typed. Supabase also checks it against its own allowed list. */
export async function origin() {
  const h = await headers();
  const host = h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000';
  const proto = h.get('x-forwarded-proto')?.split(',')[0] ?? (/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? 'http' : 'https');
  return `${proto}://${host}`;
}
export type Profile = { name: string | null; role: string | null; school: string | null; wants_email: boolean; created_at: string };
export async function profile(id: string): Promise<Profile | null> {
  const { data } = await (await supabase()).from('profiles').select('name, role, school, wants_email, created_at').eq('id', id).maybeSingle();
  return data;
}
/** Where to go after signing in. New people answer two quick questions first. */
export async function firstStop(id: string, next: string) {
  const p = await profile(id);
  return p && !p.role ? `/welcome?next=${encodeURIComponent(next)}` : next;
}
