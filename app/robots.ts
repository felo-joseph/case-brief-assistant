import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/brand';
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/auth/', '/account', '/history', '/cases/courses', '/welcome'] }, sitemap: `${SITE}/sitemap.xml` };
}
