import Link from 'next/link';
export default function NotFound() {
  return <div className="wrap py-20"><h1 className="text-4xl font-semibold">We don&apos;t have that page</h1><p className="mt-3 max-w-[55ch] text-lg text-soft">If you were looking for a case, it may exist but not be in our library yet.</p><p className="mt-6 flex flex-wrap gap-3"><Link className="btn" href="/cases">Search cases</Link><Link className="btn-quiet" href="/check">Check a citation</Link></p></div>;
}
