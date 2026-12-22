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
  const next = safePath(p.next);
  if ((await viewer()).user) redirect(next);
  return (
    <AuthPage title="Create your free account" lead={<p>Already have one? <Link className="link" href={`/login?next=${encodeURIComponent(next)}`}>Log in</Link></p>}>
      {p.deleted && <p className="mb-5 rounded-lg border-2 border-brand bg-tint px-4 py-3">Your account and everything in it have been deleted.</p>}
      {AUTH_ON ? <><GoogleButton next={next} />{EMAIL_ON && <EmailForm action={signUp} next={next} mode="signup" />}
        <p className="mt-6 text-[15px] text-soft">By signing up you confirm that you are 13 or older. See <Link className="link" href="/privacy">what we save and why</Link>. We never see your Google password.</p></> : <NotYet />}
    </AuthPage>
  );
}
