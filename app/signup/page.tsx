import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { signUp } from '@/app/auth/actions';
import { EmailForm } from '@/components/auth-forms';
import { AuthPage, GoogleButton, NotYet } from '@/components/auth-page';
import { viewer } from '@/lib/auth';
import { AUTH_ON, EMAIL_ON, safePath } from '@/lib/auth-config';
export const metadata: Metadata = { title: 'Sign up free' };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; deleted?: string }> }) {
  const p = await searchParams;
  const next = safePath(p.next, '/precedent');
  const { user } = await viewer();
  if (user && p.next) redirect(next);
  // Someone already signed in still gets somewhere to go, not a button that seems to do nothing.
  if (user) return <AuthPage title="You already have an account" lead={<p className="[overflow-wrap:anywhere]">You are signed in as {user.email}.</p>}><div className="grid gap-3"><Link className="btn min-h-13" href="/precedent">Find Precedent for my case</Link><Link className="btn-quiet min-h-13!" href="/cases">Read a case</Link><Link className="btn-quiet min-h-13!" href="/pricing">Compare Free and Pro</Link></div></AuthPage>;
  return (
    <AuthPage title="Create your free account" lead={<p>Already have one? <Link className="link" href={`/login?next=${encodeURIComponent(next)}`}>Log in</Link></p>}>
      {p.deleted && <p className="mb-5 rounded-lg border-2 border-brand bg-tint px-4 py-3">Your account and everything in it have been deleted.</p>}
      {AUTH_ON ? <><GoogleButton next={next} />{EMAIL_ON && <EmailForm action={signUp} next={next} mode="signup" />}
        <p className="mt-6 text-[15px] text-soft">By signing up you agree to our <Link className="link" href="/terms">Terms of Service</Link> and confirm that you are 13 or older. See <Link className="link" href="/privacy">what we save and why</Link>. We never see your Google password.</p></> : <NotYet />}
    </AuthPage>
  );
}
