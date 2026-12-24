import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { AUTH_ON, safePath } from '@/lib/auth-config';
import { firstStop, origin } from '@/lib/auth';
import { TRIP, TRIP_COOKIE, direct, readTrip } from '@/lib/google';
import { supabase } from '@/lib/supabase/server';

/** Google sends people back here with a signed pass. Supabase checks the signature, that it was made for us, and the one-time code. */
export async function POST(req: Request) {
  const home = await origin(), jar = await cookies();
  const to = (path: string) => NextResponse.redirect(new URL(path, home), 303);
  const f = await req.formData().catch(() => null), token = f?.get('id_token'), trip = readTrip(jar.get(TRIP)?.value, f?.get('state'));
  jar.set(TRIP, '', { ...TRIP_COOKIE, maxAge: 0 });
  if (!AUTH_ON || !direct(home) || !trip || typeof token !== 'string' || !token) return to('/auth/problem');
  const { data, error } = await (await supabase()).auth.signInWithIdToken({ provider: 'google', token, nonce: trip.nonce });
  return to(error ? '/auth/problem' : await firstStop(data.user.id, safePath(trip.next)));
}
/** Someone who reloads or bookmarks this address. */
export const GET = async () => NextResponse.redirect(new URL('/login', await origin()));
