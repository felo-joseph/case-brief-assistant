import { NextResponse } from 'next/server';
import { AUTH_ON, safePath } from '@/lib/auth-config';
import { firstStop, origin } from '@/lib/auth';
import { supabase } from '@/lib/supabase/server';

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const next = safePath(q.get('next'));
  const code = q.get('code');
  const to = async (path: string) => NextResponse.redirect(new URL(path, await origin()));
  if (!AUTH_ON || !code) return to('/auth/problem');
  const { data, error } = await (await supabase()).auth.exchangeCodeForSession(code);
  if (error) return to('/auth/problem');
  return to(await firstStop(data.user.id, next));
}
