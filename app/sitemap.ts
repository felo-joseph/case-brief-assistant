import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/brand';
import { allCases } from '@/lib/db';
import { TOOLS } from '@/lib/tools';
/** The pages search engines should know about: the tools, the plain pages and every case. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ['/', ...TOOLS.map((t) => t.href), '/pricing', '/about', '/privacy', '/terms'];
  return [...new Set(pages), ...allCases().map((c) => `/cases/${c.id}`)].map((p) => ({ url: SITE + (p === '/' ? '' : p) }));
}
