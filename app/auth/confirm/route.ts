import { NextResponse } from 'next/server';
import { AUTH_ON } from '@/lib/auth-config';
import { origin } from '@/lib/auth';
import { supabase } from '@/lib/supabase/server';

// Links in sign-up and password emails land here.
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const token_hash = q.get('token_hash');
  const type = q.get('type');
  const to = async (path: string) => NextResponse.redirect(new URL(path, await origin()));
  if (!AUTH_ON || !token_hash || (type !== 'email' && type !== 'recovery')) return to('/auth/problem');
  const { error } = await (await supabase()).auth.verifyOtp({ type, token_hash });
  return to(error ? '/auth/problem' : type === 'recovery' ? '/account/password' : '/welcome');
}
