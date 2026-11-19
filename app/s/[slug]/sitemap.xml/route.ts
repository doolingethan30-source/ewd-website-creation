import { biz } from '@/core/biz/defaults';
import { defaultLang } from '@/core/i18n';
import { sitemapUrls } from '@/core/seo';
import { getPublished } from '@/server/published';

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const site = await getPublished(slug);
  if (!site) return new Response('Not found', { status: 404 });
  const origin = site.customDomain?.status === 'active' ? `https://${site.customDomain.domain}` : `https://${site.slug}.${process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'ewdmarketing.co.za'}`;
  const langs = biz(site).i18n.languages.filter((l) => l !== defaultLang(site));
  const urls = sitemapUrls(site, origin, langs);
  const lastmod = (site.publishedAt ?? site.updatedAt).slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${u.replace(/&/g, '&amp;')}</loc><lastmod>${lastmod}</lastmod></url>`).join('')}</urlset>`;
  return new Response(xml, { headers: { 'content-type': 'application/xml', 'cache-control': 'public, max-age=3600' } });
}
