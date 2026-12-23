import type { NextConfig } from 'next';

const config: NextConfig = {
  poweredByHeader: false,
  // The case library is a file, so it has to travel with the server code.
  outputFileTracingIncludes: { '/**': ['./data/library.db'] },
  outputFileTracingExcludes: { '/**': ['./.cache/**', './legacy/**', './scripts/**', './docs/**'] },
  // Tools we retired. Old links still land somewhere useful.
  redirects: async () => [['/both-sides', '/precedent'], ['/flip', '/precedent'], ['/read', '/check']].map(([source, destination]) => ({ source, destination, permanent: false })),
  headers: async () => [{
    source: '/(.*)',
    headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      // Testers can open the preview, but it should not turn up in search results.
      ...(process.env.VERCEL_ENV === 'preview' ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] : []),
    ],
  }],
};
export default config;
