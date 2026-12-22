import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { deleteAccount, logOut, saveProfile } from '@/app/auth/actions';
import { DeleteForm, ProfileForm } from '@/components/auth-forms';
import { PageHead } from '@/components/ui';
import { profile, viewer } from '@/lib/auth';
import { EMAIL_ON } from '@/lib/auth-config';
export const metadata: Metadata = { title: 'Your account' };
export default async function Page() {
  const { user } = await viewer();
  if (!user) redirect('/login?next=/account');
  const p = await profile(user.id);
  return (
    <>
      <PageHead title="Your account">Signed in as {user.email}.</PageHead>
      <div className="wrap"><div className="grid max-w-xl gap-12">
        {p ? <ProfileForm action={saveProfile} email={user.email} value={p} /> : <p role="alert" className="rounded-lg border-2 border-other bg-[#fbe9e9] p-4">We could not load your details. Reload the page in a moment.</p>}
        <div className="flex flex-wrap gap-3 border-t border-line pt-8"><Link className="btn-quiet px-5" prefetch={false} href="/history">My History and notes</Link><form action={logOut}><button className="btn-quiet px-5">Log out</button></form>{EMAIL_ON && <Link className="btn-quiet px-5" href="/account/password">Change password</Link>}</div>
        <section className="border-t border-line pt-8"><h2 className="text-2xl font-semibold">Delete your account</h2><p className="mt-2">This removes your profile, email, history, notes and any mistake reports you sent. It cannot be undone.</p><DeleteForm action={deleteAccount} /></section>
      </div></div>
    </>
  );
}
