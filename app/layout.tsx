import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { Fraunces, Source_Serif_4, Inter } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces' });
const source = Source_Serif_4({ subsets: ['latin'], variable: '--font-source' });
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: { default: 'Flipside', template: '%s | Flipside' },
  description: 'A free study tool for pre-law and law students. Read Supreme Court cases, check that citations are real, and see both sides.',
};
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#1b2138' };

const NAV = [['/cases', 'Cases'], ['/check', 'Is it real?'], ['/read', 'Read with me'], ['/both-sides', 'Both sides'], ['/flip', 'Flip the facts']];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${source.variable} ${inter.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
        <header className="bg-navy text-white">
          <div className="wrap flex flex-wrap items-center gap-x-8 py-2">
            <Link href="/" className="py-2 font-display text-2xl font-semibold">Flipside</Link>
            <nav aria-label="Main" className="flex flex-wrap gap-x-5 text-[15px]">
              {NAV.map(([href, label]) => <Link key={href} href={href} className="inline-flex min-h-11 items-center hover:underline underline-offset-4">{label}</Link>)}
            </nav>
          </div>
        </header>
        <main id="main" className="flex-1">{children}</main>
        <footer className="mt-20 border-t border-line bg-tint text-[15px] text-soft">
          <div className="wrap grid gap-3 py-8 sm:grid-cols-[1fr_auto] sm:gap-10">
            <p className="max-w-[60ch]">A study tool, not legal advice. Follow your school&apos;s academic integrity policy. Never paste or upload confidential client information.</p>
            <p><Link className="link" href="/about">Sources, privacy and limits</Link></p>
          </div>
        </footer>
      </body>
    </html>
  );
}
