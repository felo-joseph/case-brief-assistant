import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { setPassword } from '@/app/auth/actions';
import { PasswordForm } from '@/components/auth-forms';
import { AuthPage } from '@/components/auth-page';
import { viewer } from '@/lib/auth';
export const metadata: Metadata = { title: 'Set a new password' };
export default async function Page() {
  if (!(await viewer()).user) redirect('/login?next=/account/password');
  return <AuthPage title="Set a new password" lead="Use at least 10 characters."><PasswordForm action={setPassword} /></AuthPage>;
}
