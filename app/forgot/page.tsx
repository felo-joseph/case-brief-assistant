import type { Metadata } from 'next';
import { forgot } from '@/app/auth/actions';
import { ForgotForm } from '@/components/auth-forms';
import { AuthPage, NotYet } from '@/components/auth-page';
import { AUTH_ON, EMAIL_ON } from '@/lib/auth-config';
export const metadata: Metadata = { title: 'Forgot your password' };
export default function Page() {
  return <AuthPage title="Forgot your password?" lead={EMAIL_ON ? 'We will email you a link to set a new one.' : ''}>{EMAIL_ON ? <ForgotForm action={forgot} /> : AUTH_ON ? <p>Sign-in uses Google right now, so there is no separate password to reset.</p> : <NotYet />}</AuthPage>;
}
