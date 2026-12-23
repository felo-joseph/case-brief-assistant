import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { saveProfile } from '@/app/auth/actions';
import { ProfileForm } from '@/components/auth-forms';
import { AuthPage } from '@/components/auth-page';
import { profile, viewer } from '@/lib/auth';
import { safePath } from '@/lib/auth-config';
export const metadata: Metadata = { title: 'Welcome' };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { user } = await viewer();
  if (!user) redirect('/login');
  const p = await profile(user.id);
  return <AuthPage title="You're in. One quick question." lead="It helps us decide what to build next. From now on, cases you open and citations you check are saved to My History. You can pause that there."><ProfileForm action={saveProfile} next={safePath((await searchParams).next, '/precedent')} email={user.email} value={p ?? { name: null, role: null, school: null, wants_email: false }} /></AuthPage>;
}
