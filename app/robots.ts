import type { MetadataRoute } from 'next';

const ORIGIN = (process.env.NEXT_PUBLIC_APP_URL || 'https://app.ewdmarketing.co.za').replace(/\/$/, '');

/** robots.txt for the EWD app itself. Customer sites have their own (app/s/[slug]/robots.txt). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard', '/editor', '/admin', '/api/', '/auth/', '/new'] }],
    sitemap: `${ORIGIN}/sitemap.xml`,
    host: ORIGIN,
  };
}
