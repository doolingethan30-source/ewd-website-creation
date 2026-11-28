import type { MetadataRoute } from 'next';
import { BUILTIN_TEMPLATES } from '@/core/templates';

const ORIGIN = (process.env.NEXT_PUBLIC_APP_URL || 'https://app.ewdmarketing.co.za').replace(/\/$/, '');

/** Public pages of the EWD app, plus every built-in template preview. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages: [string, number][] = [['/', 1], ['/pricing', 0.9], ['/templates', 0.9], ['/signup', 0.7], ['/help', 0.6], ['/terms', 0.3], ['/privacy', 0.3]];
  return [
    ...pages.map(([p, priority]) => ({ url: `${ORIGIN}${p === '/' ? '' : p}`, lastModified: now, changeFrequency: 'weekly' as const, priority })),
    ...BUILTIN_TEMPLATES.map((t) => ({ url: `${ORIGIN}/templates/${t.id}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.5 })),
  ];
}
