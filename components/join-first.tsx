import Link from 'next/link';
/** Takes the place of a tool on the home page once a visitor has given it something. What they gave stays in this tab until they are in. */
export function JoinFirst({ title, next, children }: { title: string; next: string; children: React.ReactNode }) {
  const q = `?next=${encodeURIComponent(next)}`;
  return <div role="status"><h3 className="text-2xl font-extrabold [overflow-wrap:anywhere]">{title}</h3><p className="mt-1 max-w-[52ch] text-lg [overflow-wrap:anywhere]">{children}</p><p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2"><Link prefetch={false} className="btn min-h-14 px-7 text-lg" href={`/signup${q}`}>Make a free account</Link><Link prefetch={false} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4" href={`/login${q}`}>I have an account</Link></p></div>;
}
