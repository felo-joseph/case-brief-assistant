'use client';
import { useActionState } from 'react';
import Link from 'next/link';
import type { FormState } from '@/app/auth/actions';

type Action = (s: FormState, f: FormData) => Promise<FormState>;
const Note = ({ s }: { s: FormState }) => (
  <div aria-live="polite">
    {s.error && <p role="alert" className="mt-4 rounded-lg border-2 border-other bg-[#fbe9e9] px-4 py-3">{s.error}</p>}
    {s.done && <p className="mt-4 rounded-lg border-2 border-brand bg-tint px-4 py-3">{s.done}</p>}
  </div>
);
const Label = ({ id, children }: { id: string; children: React.ReactNode }) => <label htmlFor={id} className="mb-1.5 block font-semibold">{children}</label>;

export function EmailForm({ action, next, mode }: { action: Action; next: string; mode: 'signup' | 'login' }) {
  const [s, go, busy] = useActionState(action, {});
  if (s.done) return <Note s={s} />;
  return (
    <form action={go} className="grid gap-4">
      <input type="hidden" name="next" value={next} />
      <div><Label id="email">Email</Label><input id="email" name="email" type="email" autoComplete="email" required defaultValue={s.email} className="field" /></div>
      <div><Label id="password">Password</Label><input id="password" name="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} minLength={mode === 'signup' ? 10 : undefined} required aria-describedby={mode === 'signup' ? 'rule' : undefined} className="field" />{mode === 'signup' && <p id="rule" className="mt-1 text-[15px] text-soft">At least 10 characters.</p>}</div>
      <button className="btn" disabled={busy}>{busy ? 'One moment…' : mode === 'signup' ? 'Sign up with email' : 'Log in'}</button>
      {mode === 'login' && <p><Link className="link" href="/forgot">Forgot your password?</Link></p>}
      <Note s={s} />
    </form>
  );
}
export function ForgotForm({ action }: { action: Action }) {
  const [s, go, busy] = useActionState(action, {});
  if (s.done) return <Note s={s} />;
  return <form action={go} className="grid gap-4"><div><Label id="email">Email</Label><input id="email" name="email" type="email" autoComplete="email" required defaultValue={s.email} className="field" /></div><button className="btn" disabled={busy}>Send me a link</button><Note s={s} /></form>;
}
export function PasswordForm({ action }: { action: Action }) {
  const [s, go, busy] = useActionState(action, {});
  return <form action={go} className="grid gap-4"><div><Label id="password">New password</Label><input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required className="field" /></div><button className="btn" disabled={busy}>Save password</button><Note s={s} />{s.done && <p><Link className="link" href="/account">Back to your account</Link></p>}</form>;
}
const ROLES = [['undergrad', 'Undergraduate'], ['law', 'Law student'], ['teacher', 'Professor/Teacher'], ['other', 'Other']];
export function ProfileForm({ action, next, value, email }: { action: Action; next?: string; email: string; value: { name: string | null; role: string | null; school: string | null; wants_email: boolean } }) {
  const [s, go, busy] = useActionState(action, {});
  return (
    <form action={go} className="grid gap-6">
      {next !== undefined && <input type="hidden" name="next" value={next} />}
      <fieldset><legend className="mb-2 font-semibold">Which fits you best?</legend><div className="grid gap-2 sm:grid-cols-2">{ROLES.map(([v, l]) => <label key={v} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border-2 border-line px-4 has-checked:border-brand has-checked:bg-tint"><input type="radio" name="role" value={v} required defaultChecked={value.role === v} className="size-5 accent-brand" />{l}</label>)}</div></fieldset>
      <div><Label id="name">Name <span className="font-normal text-soft">(optional)</span></Label><input id="name" name="name" autoComplete="name" maxLength={80} defaultValue={value.name ?? ''} className="field" /></div>
      <div><Label id="school">School <span className="font-normal text-soft">(optional)</span></Label><input id="school" name="school" autoComplete="organization" maxLength={120} defaultValue={value.school ?? ''} className="field" /></div>
      <label className="flex cursor-pointer gap-3"><input type="checkbox" name="wants_email" defaultChecked={value.wants_email} className="mt-1 size-5 flex-none accent-brand" /><span><strong>Yes, you can email me</strong> about new features and ask what I think. We would write to {email}. You can turn this off any time.</span></label>
      <button className="btn sm:justify-self-start" disabled={busy}>{busy ? 'Saving…' : next === undefined ? 'Save changes' : 'Start studying'}</button>
      <Note s={s} />
    </form>
  );
}
export function CodeForm({ action }: { action: Action }) {
  const [s, go, busy] = useActionState(action, {});
  return <form action={go}><Label id="code">Have a code for Pro?</Label><div className="flex flex-wrap gap-3"><input id="code" name="code" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={100} required className="field max-w-60 flex-1" /><button className="btn" disabled={busy}>{busy ? 'Checking…' : 'Use code'}</button></div><Note s={s} /></form>;
}
export function DeleteForm({ action }: { action: Action }) {
  const [s, go, busy] = useActionState(action, {});
  return <form action={go} className="mt-3 max-w-sm"><Label id="confirm">Type delete to confirm</Label><input id="confirm" name="confirm" autoComplete="off" required className="field" /><button className="btn mt-3 bg-other!" disabled={busy}>Delete my account</button><Note s={s} /></form>;
}
export function ReportForm({ action, caseId }: { action: Action; caseId: string }) {
  const [s, go, busy] = useActionState(action, {});
  if (s.done) return <Note s={s} />;
  return <form action={go} className="mt-3"><input type="hidden" name="case" value={caseId} /><Label id="message">What looks wrong? Include the page number if you can.</Label><textarea id="message" name="message" rows={4} minLength={10} maxLength={2000} required className="field" /><button className="btn mt-3" disabled={busy}>Send</button><Note s={s} /></form>;
}
