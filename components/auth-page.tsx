import Image from 'next/image';
import { Logo } from './icons';
import { withGoogle } from '@/app/auth/actions';
import { EMAIL_ON } from '@/lib/auth-config';

export function AuthPage({ title, lead, children }: { title: string; lead: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flush grid min-h-[calc(100dvh-4.75rem)] lg:min-h-[calc(100dvh-9.1rem)] lg:grid-cols-[1fr_1.1fr]">
      <div className="relative isolate hidden flex-col justify-end bg-[#14174f] px-12 py-12 text-white lg:flex"><Image src="/photos/steps.jpg" alt="" fill priority sizes="50vw" className="-z-20 object-cover object-top" /><div className="absolute inset-0 -z-10 bg-linear-to-t from-[#0e1040] from-30% to-transparent to-75%" /><div className="max-w-md">
        <h2 className="text-5xl font-extrabold">Walk into class knowing both sides.</h2>
        <ul className="mt-8 grid gap-4 text-xl">{['Find cases for your side, and against it', 'Read every opinion in full, dissents included', 'Check up to 80 citations at a time', 'Keep your notes and results in one place', 'Free to start'].map((t) => <li key={t} className="border-l-4 border-sun pl-4">{t}</li>)}</ul>
      </div></div>
      <div className="flex justify-center px-5 py-10 sm:py-16"><div className="w-full max-w-md self-center"><Logo size={52} /><h1 className="mt-5 text-4xl font-extrabold">{title}</h1><div className="mt-2 mb-7 text-lg text-soft">{lead}</div>{children}</div></div>
    </div>
  );
}
export function GoogleButton({ next }: { next: string }) {
  return (
    <form action={withGoogle}>
      <input type="hidden" name="next" value={next} />
      <button className="flex min-h-13 w-full items-center justify-center gap-3 rounded-xl border-2 border-[#747775] bg-white font-semibold text-[#1f1f1f] hover:bg-[#f2f6f5]">
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z" /><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z" /><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z" /><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z" /></svg>
        Continue with Google
      </button>
      {EMAIL_ON && <p className="my-6 flex items-center gap-4 text-soft before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or</p>}
    </form>
  );
}
export const NotYet = () => <p className="rounded-xl bg-[#fbf0d5] px-5 py-4"><strong>Accounts are not switched on yet.</strong> Until they are, every tool is open to everyone and you do not need to sign up.</p>;
