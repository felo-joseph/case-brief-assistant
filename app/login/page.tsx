import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { logIn } from '@/app/auth/actions';
import { EmailForm } from '@/components/auth-forms';
import { AuthPage, GoogleButton, NotYet } from '@/components/auth-page';
import { viewer } from '@/lib/auth';
import { AUTH_ON, EMAIL_ON, safePath } from '@/lib/auth-config';
export const metadata: Metadata = { title: 'Log in' };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safePath((await searchParams).next, '/precedent');
  if ((await viewer()).user) redirect(next);
  return (
    <AuthPage title="Welcome back" lead={<p>New here? <Link className="link" href={`/signup?next=${encodeURIComponent(next)}`}>Sign up free</Link></p>}>
      {AUTH_ON ? <><GoogleButton next={next} />{EMAIL_ON && <EmailForm action={logIn} next={next} mode="login" />}</> : <NotYet />}
    </AuthPage>
  );
}
