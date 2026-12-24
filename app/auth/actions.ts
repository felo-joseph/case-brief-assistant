'use server';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AUTH_ON, EMAIL_ON, safePath } from '@/lib/auth-config';
import { origin, viewer } from '@/lib/auth';
import { TRIP, TRIP_COOKIE, direct, startTrip } from '@/lib/google';
import { supabase } from '@/lib/supabase/server';
import { PRO_ON, stopPaying } from '@/lib/billing';
import { cut, storable } from '@/lib/clean-text';
import { getInfo } from '@/lib/db';

export type FormState = { error?: string; done?: string; email?: string };
const text = (f: FormData, k: string, max: number) => cut(storable(String(f.get(k) ?? '')).trim(), max);
const OFF = 'Accounts are not switched on yet.';
const ROLES = new Set(['undergrad', 'law', 'teacher', 'other']);

export async function withGoogle(f: FormData) {
  if (!AUTH_ON) redirect('/signup');
  const next = safePath(f.get('next')), home = await origin();
  if (direct(home)) { const { trip, url } = startTrip(home, next); (await cookies()).set(TRIP, JSON.stringify(trip), TRIP_COOKIE); redirect(url); }
  // Any other address, such as a one-off test copy, still goes the long way through Supabase.
  const { data, error } = await (await supabase()).auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${home}/auth/callback?next=${encodeURIComponent(next)}` } });
  redirect(error || !data.url ? '/auth/problem' : data.url);
}
function readLogin(f: FormData): { email: string; password: string; error?: string } {
  const email = text(f, 'email', 254).toLowerCase();
  const password = String(f.get('password') ?? '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { email, password, error: 'Enter an email address like name@school.edu.' };
  return { email, password };
}
const badPassword = (p: string) => (p.length < 10 ? 'Use at least 10 characters for your password.' : p.length > 72 ? 'Use 72 characters or fewer for your password.' : '');
const busy = (status?: number) => (status === 429 ? 'Too many tries. Wait a few minutes and try again.' : 'That did not work. Wait a moment and try again.');

export async function signUp(_: FormState, f: FormData): Promise<FormState> {
  if (!EMAIL_ON) return { error: OFF };
  const { email, password, error } = readLogin(f);
  const bad = error ?? badPassword(password);
  if (bad) return { error: bad, email };
  const next = safePath(f.get('next'));
  const r = await (await supabase()).auth.signUp({ email, password, options: { emailRedirectTo: `${await origin()}${next}` } });
  if (r.error) return { email, error: r.error.code === 'weak_password' ? 'That password is too easy to guess. Try a longer one.' : busy(r.error.status) };
  if (r.data.session) redirect(`/welcome?next=${encodeURIComponent(next)}`);
  // The same answer either way, so nobody can test who has an account.
  return { done: `Check ${email} for a link to finish signing up. If you already have an account, log in instead.` };
}
export async function logIn(_: FormState, f: FormData): Promise<FormState> {
  if (!EMAIL_ON) return { error: OFF };
  const { email, password, error } = readLogin(f);
  if (error) return { error, email };
  const r = await (await supabase()).auth.signInWithPassword({ email, password });
  if (r.error) return { email, error: r.error.code === 'email_not_confirmed' ? 'Open the link in the email we sent you first.' : r.error.status === 400 ? 'That email and password do not match. If you signed up with Google, use the Google button.' : busy(r.error.status) };
  redirect(safePath(f.get('next')));
}
export async function forgot(_: FormState, f: FormData): Promise<FormState> {
  if (!EMAIL_ON) return { error: OFF };
  const email = text(f, 'email', 254).toLowerCase();
  const r = await (await supabase()).auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/account/password` });
  if (r.error?.status === 429) return { email, error: busy(429) };
  return { done: `If ${email} has an account, a link to set a new password is on its way.` };
}
export async function setPassword(_: FormState, f: FormData): Promise<FormState> {
  if (!(await viewer()).user) redirect('/login');
  const password = String(f.get('password') ?? '');
  const bad = badPassword(password);
  if (bad) return { error: bad };
  const r = await (await supabase()).auth.updateUser({ password });
  if (r.error) return { error: r.error.code === 'same_password' ? 'That is already your password. Choose a new one.' : r.error.code === 'reauthentication_needed' ? 'For safety, log out, log in again, then change it.' : busy(r.error.status) };
  return { done: 'Your new password is saved.' };
}
export async function saveProfile(_: FormState, f: FormData): Promise<FormState> {
  const { user } = await viewer();
  if (!user) redirect('/login');
  const role = text(f, 'role', 20);
  if (!ROLES.has(role)) return { error: 'Choose the option that fits you best.' };
  const { data, error } = await (await supabase()).from('profiles').update({ name: text(f, 'name', 80) || null, role, school: text(f, 'school', 120) || null, wants_email: f.get('wants_email') === 'on' }).eq('id', user.id).select('id');
  if (error || !data?.length) return { error: 'We could not save that. Try again in a moment.' };
  if (f.has('next')) redirect(safePath(f.get('next')));
  revalidatePath('/account');
  return { done: 'Saved.' };
}
const CODE_SAYS: Record<string, string> = {
  bad: 'We do not know that code. Check the spelling and try again.', used: 'You have already used that code.', over: 'That code has run out.',
  slow: 'That is a lot of tries for one day. Try again tomorrow.', pro: 'You already have Pro, so there is nothing to add.',
};
/** Turns on Pro for a while with a code. The database decides, so nobody can skip the checks. */
export async function applyCode(_: FormState, f: FormData): Promise<FormState> {
  if (!(await viewer()).user) redirect('/login?next=/account');
  const code = text(f, 'code', 100);
  if (!code) return { error: 'Type your code first.' };
  const { data, error } = await (await supabase()).rpc('use_code', { p_code: code });
  if (error || data !== 'ok') return { error: CODE_SAYS[data as string] ?? 'That did not work. Wait a moment and try again.' };
  revalidatePath('/', 'layout');
  redirect('/account?code=1');
}
export async function logOut() {
  if (AUTH_ON) await (await supabase()).auth.signOut({ scope: 'local' });
  redirect('/');
}
export async function deleteAccount(_: FormState, f: FormData): Promise<FormState> {
  if (!(await viewer()).user) redirect('/login');
  if (text(f, 'confirm', 20).toLowerCase() !== 'delete') return { error: 'Type the word delete to confirm.' };
  // Payments stop first, so nobody is charged for an account that is gone.
  if (PRO_ON) try { await stopPaying((await viewer()).user!.id); } catch { return { error: 'We could not stop your Pro payments, so nothing was deleted. Try again in a moment.' }; }
  const sb = await supabase();
  const { error } = await sb.rpc('delete_my_account');
  if (error) return { error: 'We could not delete your account. Nothing was changed. Try again in a moment.' };
  await sb.auth.signOut({ scope: 'local' });
  redirect('/signup?deleted=1');
}
export async function report(_: FormState, f: FormData): Promise<FormState> {
  const { user } = await viewer();
  if (!user) return { error: 'Log in to report a mistake.' };
  const message = text(f, 'message', 2000);
  const page = text(f, 'case', 30);
  if (message.length < 10) return { error: 'Tell us a little more, such as the page and the words that look wrong.' };
  const { error } = await (await supabase()).from('reports').insert({ user_id: user.id, case_id: getInfo(page)?.id ?? null, message });
  return error ? { error: error.code === 'P0001' ? 'You have sent a lot today. Try again tomorrow.' : 'We could not send that. Try again in a moment.' } : { done: 'Thank you. We will check it against the original.' };
}

export async function saveNote(_: FormState, f: FormData): Promise<FormState> {
  if (!(await viewer()).user) return { error: 'Log in again to save your notes. Copy them first so you do not lose them.' };
  const id = getInfo(text(f, 'case', 30))?.id;
  // Browsers send line breaks as two characters, but count them as one.
  const body = storable(String(f.get('note') ?? '')).replace(/\r\n/g, '\n').trim();
  if (!id) return { error: 'We could not tell which case this is for.' };
  if (body.length > 10_000) return { error: 'That is over 10,000 characters. Shorten it and save again.' };
  const { error } = await (await supabase()).rpc('save_note', { p_case: id, p_body: body });
  if (error) return { error: error.code === 'P0001' ? 'You have notes on 500 cases, which is the most we can keep.' : 'We could not save your notes. Try again in a moment.' };
  revalidatePath(`/cases/${id}`);
  return { done: body ? 'Saved.' : 'Notes removed.' };
}
export async function removeItem(f: FormData) {
  const { user } = await viewer();
  if (!user) redirect('/login?next=/history');
  const sb = await supabase();
  const id = Number(f.get('id'));
  const r = Number.isSafeInteger(id) && id > 0 ? await sb.from('history').delete().eq('user_id', user.id).eq('id', id) : { error: true };
  if (r.error) redirect('/history?problem=1');
  revalidatePath('/history');
}
/** Takes a case out of My cases: the brief, the marks, the notes and the courses. */
export async function removeCase(f: FormData) {
  const { user } = await viewer();
  if (!user) redirect('/login?next=/history');
  const sb = await supabase(), id = text(f, 'case', 30);
  if (!id) redirect('/history?problem=1');
  const done = await Promise.all([sb.from('history').delete().eq('user_id', user.id).eq('ref', `brief-${id}`), sb.from('marks').delete().eq('user_id', user.id).eq('case_id', id), sb.from('notes').delete().eq('user_id', user.id).eq('case_id', id), sb.from('case_courses').delete().eq('user_id', user.id).eq('case_id', id)]);
  if (done.some((r) => r.error)) redirect('/history?problem=1');
  revalidatePath('/history'); revalidatePath('/cases/courses');
}
/** Adds a case to a course, or takes it out when `off` is set. Adding is part of Pro, and the database checks that too. */
export async function fileCase(_: FormState, f: FormData): Promise<FormState> {
  const { user } = await viewer();
  if (!user) return { error: 'Log in again to change this.' };
  const id = getInfo(text(f, 'case', 30))?.id, off = text(f, 'off', 60), course = text(f, 'into', 60) || text(f, 'course', 60), sb = await supabase();
  if (!id || (!off && !course)) return { error: 'Type a course name first.' };
  const { error } = off ? await sb.from('case_courses').delete().eq('user_id', user.id).eq('case_id', id).eq('course', off) : await sb.rpc('save_course', { p_case: id, p_course: course });
  if (error) return { error: /part of Pro/.test(error.message) ? 'My Courses is part of Pro.' : 'We could not save that. Try again in a moment.' };
  revalidatePath(`/cases/${id}`); revalidatePath('/history'); revalidatePath('/cases/courses');
  return {};
}
/** Starts a course with no cases in it yet. It is kept as a row with an empty case id, which every list of cases leaves out. */
export async function newCourse(_: FormState, f: FormData): Promise<FormState> {
  if (!(await viewer()).user) return { error: 'Log in again to change this.' };
  const name = text(f, 'new', 60).replace(/\s+/g, ' ');
  if (!name) return { error: 'Type a course name first.' };
  const { error } = await (await supabase()).rpc('save_course', { p_case: '', p_course: name });
  if (error) return { error: /part of Pro/.test(error.message) ? 'My Courses is part of Pro.' : 'We could not save that. Try again in a moment.' };
  revalidatePath('/history'); revalidatePath('/cases/courses');
  redirect(`/cases/courses?name=${encodeURIComponent(name)}`);
}
export async function renameCourse(f: FormData) {
  if (!(await viewer()).user) redirect('/login?next=/cases/courses');
  const to = f.get('drop') === '1' ? '' : text(f, 'to', 60);
  if (!to && f.get('drop') !== '1') return;
  const { error } = await (await supabase()).rpc('rename_course', { p_from: text(f, 'from', 60), p_to: to });
  redirect(error ? '/cases/courses?problem=1' : to ? `/cases/courses?name=${encodeURIComponent(to.replace(/\s+/g, ' '))}` : '/cases/courses');
}
export async function clearHistory() {
  const { user } = await viewer();
  if (!user) redirect('/login?next=/history');
  const { error } = await (await supabase()).from('history').delete().eq('user_id', user.id).neq('kind', 'brief');
  redirect(error ? '/history?problem=1' : '/history');
}
export async function switchHistory(f: FormData) {
  const { user } = await viewer();
  if (!user) redirect('/login?next=/history');
  const { data, error } = await (await supabase()).from('profiles').update({ save_history: f.get('on') === '1' }).eq('id', user.id).select('id');
  redirect(error || !data?.length ? '/history?problem=1' : '/history');
}
/** Remembers who wants to hear when Pro opens. Nothing is charged. */
export async function wantPro(f: FormData) {
  if (!(await viewer()).user) redirect('/signup?next=/pricing');
  const { error } = await (await supabase()).rpc('want_pro', { p_on: f.get('on') !== '0' });
  redirect(error ? '/pricing?problem=1' : '/pricing');
}
