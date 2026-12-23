// Sent with every page. next.config.ts reads this.
export function securityHeaders(env: { dev: boolean; hosted: boolean; supabase: string }) {
  const accounts = URL.canParse(env.supabase) ? new URL(env.supabase).origin : '';
  const csp = [
    "default-src 'self'",
    // Pages are built ahead of time, so they cannot carry a one-time code for each script. See docs/SECURITY.md.
    `script-src 'self' 'unsafe-inline'${env.dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "frame-src 'none'",
    "base-uri 'self'",
    // Where our forms can end up: payment pages and Google sign-in.
    `form-action 'self' https://checkout.stripe.com https://billing.stripe.com https://accounts.google.com${accounts ? ` ${accounts}` : ''}`,
    "frame-ancestors 'none'",
    ...(env.hosted ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
  return [
    { key: 'Content-Security-Policy', value: csp },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
    ...(env.hosted ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' }] : []),
  ];
}
