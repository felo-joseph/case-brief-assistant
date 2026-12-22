import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthPage } from '@/components/auth-page';
export const metadata: Metadata = { title: 'Sign-in did not finish' };
export default function Page() {
  return <AuthPage title="That did not finish" lead="You are not signed in."><p>The link may have expired or been used already, or the sign-in window was closed. Nothing was changed.</p><p className="mt-6"><Link className="btn" href="/login">Try again</Link></p></AuthPage>;
}
