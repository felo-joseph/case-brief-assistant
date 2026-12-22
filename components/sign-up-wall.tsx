import Link from 'next/link';
/** Shown where the free preview stops. Always says what is left out. */
export function SignUpWall({ title, next, children }: { title: string; next: string; children: React.ReactNode }) {
  const q = `?next=${encodeURIComponent(next)}`;
  return (
    <aside aria-label="Free account" className="rounded-3xl bg-sun p-6 sm:p-8">
      <h2 className="text-3xl font-extrabold">{title}</h2>
      <p className="mt-2 max-w-[52ch] text-lg">{children}</p>
      <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3"><Link prefetch={false} className="btn bg-ink!" href={`/signup${q}`}>Sign up free</Link><Link prefetch={false} className="font-semibold underline underline-offset-4" href={`/login${q}`}>I have an account</Link></p>
    </aside>
  );
}
