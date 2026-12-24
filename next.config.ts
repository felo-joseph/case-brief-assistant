import type { NextConfig } from 'next';
import { securityHeaders } from './lib/security-headers';

const config: NextConfig = {
  poweredByHeader: false,
  // The case library is two files, so they have to travel with the server code.
  outputFileTracingIncludes: { '/**': ['./data/library.db', './data/wide.db'] },
  outputFileTracingExcludes: { '/**': ['./.cache/**', './scripts/**', './docs/**'] },
  // Tools we retired or moved. Old links still land somewhere useful.
  redirects: async () => [['/both-sides', '/precedent'], ['/flip', '/precedent'], ['/read', '/check'], ['/courses', '/cases/courses'], ['/practice', '/precedent/judge']].map(([source, destination]) => ({ source, destination, permanent: false })),
  headers: async () => [{
    source: '/(.*)',
    headers: [
      ...securityHeaders({ dev: process.env.NODE_ENV === 'development', hosted: Boolean(process.env.VERCEL), supabase: process.env.NEXT_PUBLIC_SUPABASE_URL ?? '' }),
      // Testers can open the preview, but it should not turn up in search results.
      ...(process.env.VERCEL_ENV === 'preview' ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []),
    ],
  }],
};
export default config;
