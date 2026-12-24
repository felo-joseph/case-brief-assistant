import 'server-only';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
// Google shows people the address it sends them back to. Going through Supabase shows a long supabase.co address,
// so on our own addresses Google comes straight back to us, and Supabase checks the signed pass it gives us.
// Each address here must also be listed in Google Cloud under Clients > Authorized redirect URIs, ending in /auth/google.
const HOMES = ['https://futurejurist.vercel.app', process.env.GOOGLE_TEST_HOME];
// Not a secret. It is in the address bar of every sign-in.
const CLIENT = '432931776827-2gucooocas9e3a9i2buda2j30ga2plo4.apps.googleusercontent.com';
const GOOGLE = process.env.GOOGLE_TEST_URL ?? 'https://accounts.google.com/o/oauth2/v2/auth';

export const TRIP = 'fj-google';
/** Google returns with a form post from its own site, so this cookie has to be allowed to come along. It lasts ten minutes and works once. */
export const TRIP_COOKIE = { path: '/auth/google', httpOnly: true, secure: true, sameSite: 'none' as const, maxAge: 600 };
export type Trip = { state: string; nonce: string; next: string };
export const direct = (home: string) => HOMES.includes(home);
export function startTrip(home: string, next: string): { trip: Trip; url: string } {
  const trip = { state: randomBytes(24).toString('base64url'), nonce: randomBytes(24).toString('base64url'), next };
  const q = new URLSearchParams({ client_id: CLIENT, redirect_uri: `${home}/auth/google`, response_type: 'id_token', response_mode: 'form_post', scope: 'openid email profile', state: trip.state, nonce: createHash('sha256').update(trip.nonce).digest('hex') });
  return { trip, url: `${GOOGLE}?${q}` };
}
/** The trip this browser started, or null if the answer belongs to someone else's. */
export function readTrip(cookie: string | undefined, state: unknown): Trip | null {
  try {
    const t = JSON.parse(cookie ?? '') as Trip;
    if (typeof t.state !== 'string' || typeof t.nonce !== 'string' || typeof state !== 'string') return null;
    const a = Buffer.from(t.state), b = Buffer.from(state);
    return a.length > 20 && a.length === b.length && timingSafeEqual(a, b) ? t : null;
  } catch { return null; }
}
