import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Figtree, Source_Serif_4 } from 'next/font/google';
import { Logo } from '@/components/icons';
import { SiteNav } from '@/components/site-nav';
import { BRAND, SITE } from '@/lib/brand';
import { TOOLS } from '@/lib/tools';
import './globals.css';

const figtree = Figtree({ subsets: ['latin'], variable: '--font-figtree' });
const source = Source_Serif_4({ subsets: ['latin'], variable: '--font-source' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: BRAND, template: `%s | ${BRAND}` },
  description: 'Find Precedent shows you the cases for and against your side. Read court opinions in full, and check that citations are real. Made for pre-law and law students.',
  // How a shared link looks in a message or a post.
  openGraph: { siteName: BRAND, type: 'website', images: [{ url: '/photos/share.jpg', width: 1200, height: 630, alt: 'Future Jurist. Walk into class knowing both sides.' }] },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#14174f' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${figtree.variable} ${source.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
        <SiteNav />
        <main id="main" className="flex-1 pb-20 has-[.flush]:pb-0">{children}</main>
        <footer className="bg-[#0e1040] text-white">
          <div className="wrap grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
            <div><p className="flex items-center gap-3 font-display text-xl font-semibold tracking-[.15em] uppercase"><Logo size={44} />{BRAND}</p><p className="mt-3 max-w-[48ch] text-white/85">A study tool for pre-law and law students. It gives general information, not legal advice. Follow your school&apos;s academic integrity policy, and never paste or upload confidential client information.</p></div>
            <nav aria-label="Tools"><h2 className="text-lg font-bold">Study tools</h2><ul className="mt-2">{TOOLS.map((t) => <li key={t.id}><Link className="inline-flex min-h-10 items-center text-white/85 underline-offset-4 hover:underline" href={t.href}>{t.name}</Link></li>)}</ul></nav>
            <nav aria-label="About"><h2 className="text-lg font-bold">About</h2><ul className="mt-2">{[['/pricing', 'Pricing'], ['/about', 'Sources, accuracy and limits'], ['/privacy', 'Privacy'], ['/terms', 'Terms of Service'], ['/#faqs', 'FAQs']].map(([h, l]) => <li key={h}><Link className="inline-flex min-h-10 items-center text-white/85 underline-offset-4 hover:underline" href={h}>{l}</Link></li>)}</ul></nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
