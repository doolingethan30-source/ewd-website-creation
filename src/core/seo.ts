import { biz } from './biz/defaults';
import type { Page, Site } from './types';

/** schema.org structured data for a published page (helps Google rich results). */
export function structuredData(site: Site, page: Page, origin: string, path: string): object[] {
  const out: object[] = [];
  const contact = site.pages.flatMap((p) => p.blocks).find((b) => b.type === 'contact')?.props;
  const seo = biz(site).seo;
  const bi = seo.business;
  const sameAs = Object.values(seo.social).filter((u) => /^https:\/\//.test(u));
  const hours = biz(site).bookings.hours;
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  out.push({
    '@context': 'https://schema.org', '@type': bi.type || (site.collections.products.length ? 'Store' : 'LocalBusiness'),
    name: site.name, description: seo.defaultDescription || site.description, url: origin,
    ...(bi.email || contact?.email ? { email: bi.email || contact?.email } : {}), ...(bi.phone || contact?.phone ? { telephone: bi.phone || contact?.phone } : {}),
    ...(bi.street || bi.city ? { address: { '@type': 'PostalAddress', streetAddress: bi.street, addressLocality: bi.city, addressRegion: bi.region, postalCode: bi.postalCode, addressCountry: bi.country } } : contact?.address ? { address: { '@type': 'PostalAddress', streetAddress: contact.address } } : {}),
    ...(bi.latitude && bi.longitude ? { geo: { '@type': 'GeoCoordinates', latitude: bi.latitude, longitude: bi.longitude } } : {}),
    ...(bi.priceRange ? { priceRange: bi.priceRange } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    ...(seo.defaultOgImage && !seo.defaultOgImage.startsWith('data:') ? { image: seo.defaultOgImage } : {}),
    ...(biz(site).bookings.services.length ? { openingHoursSpecification: Object.entries(hours).filter(([, h]) => h).map(([d, h]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: days[Number(d)], opens: (h as string[])[0], closes: (h as string[])[1] })) } : {}),
  });
  if (page.blocks.some((b) => b.type === 'products')) {
    const reviews = biz(site).reviews;
    for (const p of site.collections.products.slice(0, 20)) {
      const rs = reviews.filter((r) => r.productId === p.id);
      out.push({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, description: p.description, sku: p.sku, ...(p.image && !p.image.startsWith('data:') ? { image: p.image } : {}), offers: { '@type': 'Offer', price: p.price, priceCurrency: p.currency, availability: p.inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock' },
        ...(rs.length ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: (rs.reduce((n, r) => n + r.rating, 0) / rs.length).toFixed(1), reviewCount: rs.length }, review: rs.slice(0, 5).map((r) => ({ '@type': 'Review', reviewRating: { '@type': 'Rating', ratingValue: r.rating }, author: { '@type': 'Person', name: r.name }, reviewBody: r.body })) } : {}) });
    }
  }
  if (page.blocks.some((b) => b.type === 'events')) {
    for (const e of biz(site).events.filter((x) => x.status === 'published')) out.push({ '@context': 'https://schema.org', '@type': 'Event', name: e.title, description: e.description, startDate: e.start, endDate: e.end, location: { '@type': 'Place', name: e.venue, address: e.venue }, offers: e.tickets.map((t) => ({ '@type': 'Offer', name: t.name, price: t.price, priceCurrency: biz(site).commerce.currency })) });
  }
  const faq = page.blocks.find((b) => b.type === 'faq');
  if (faq) out.push({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: (faq.props.items ?? []).map((x: any) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) });
  const post = path.startsWith('/blog/') ? site.collections.posts.find((p) => `/blog/${p.slug}` === path) : null;
  if (post) out.push({ '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.excerpt, datePublished: post.date, author: { '@type': 'Person', name: post.author } });
  return out;
}


// ---------- Redirects ----------
/** Normalise a path for matching: lowercase, no trailing slash, no query. */
const norm = (p: string) => (p.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/').toLowerCase();

/** Find a redirect for a path. Supports exact matches and "/old/*" → "/new/*" wildcards. */
export function matchRedirect(site: Site, path: string): { to: string; code: 301 | 302 } | null {
  const target = norm(path);
  for (const r of biz(site).seo.redirects) {
    const from = norm(r.from);
    if (from.endsWith('/*')) {
      const stem = from.slice(0, -2);
      if (target === stem || target.startsWith(stem + '/')) {
        const rest = target.slice(stem.length);
        return { to: r.to.endsWith('/*') ? r.to.slice(0, -2) + rest : r.to, code: r.code };
      }
    } else if (from === target) return { to: r.to, code: r.code };
  }
  return null;
}

export function validRedirect(from: string, to: string): string | null {
  if (!/^\/[^\s?#]*$/.test(from)) return 'The old path must start with / (e.g. /old-page).';
  if (from === '/') return 'You can’t redirect your home page.';
  if (!/^(\/[^\s]*|https:\/\/[^\s]+)$/.test(to)) return 'The destination must be a path (/new-page) or a full https:// address.';
  if (norm(from) === norm(to)) return 'A page can’t redirect to itself.';
  return null;
}

// ---------- Titles, robots, sitemap ----------
export function pageTitle(site: Site, raw: string | undefined): string {
  const tpl = biz(site).seo.titleTemplate;
  const base = raw?.trim() || site.name;
  if (!tpl || !tpl.includes('%s') || base === site.name) return base;
  return tpl.replace('%s', base);
}

export function robotsTxt(site: Site | null, host: string): string {
  const seo = site ? biz(site).seo : null;
  if (seo && !seo.indexing) return 'User-agent: *\nDisallow: /\n';
  const extra = (seo?.robotsExtra ?? '').split('\n').map((l) => l.trim()).filter((l) => /^(Disallow|Allow|Crawl-delay):\s*\S*$/i.test(l));
  return `User-agent: *\nAllow: /\n${extra.join('\n')}${extra.length ? '\n' : ''}Sitemap: https://${host}/sitemap.xml\n`;
}

export function sitemapUrls(site: Site, origin: string, langs: string[]): string[] {
  if (!biz(site).seo.indexing) return [];
  const paths = [
    ...site.pages.filter((p) => !p.seo.noindex && p.access !== 'members').map((p) => p.path),
    ...site.collections.posts.filter((p) => p.status === 'published' && !p.membersOnly).map((p) => `/blog/${p.slug}`),
  ];
  return [...paths, ...langs.flatMap((l) => paths.map((p) => `/${l}${p === '/' ? '' : p}`))].map((p) => `${origin}${p === '/' ? '' : p}`);
}

// ---------- SEO audit ----------
export interface SeoIssue { id: string; severity: 'error' | 'warning' | 'tip'; title: string; detail: string; pageId?: string; fix?: 'page-seo' | 'site-seo' | 'alt' | 'business' | 'redirects' | 'publish' }

function textLen(v: any): number { if (typeof v === 'string') return v.length; if (Array.isArray(v)) return v.reduce((n, x) => n + textLen(x), 0); if (v && typeof v === 'object') return Object.entries(v).reduce((n, [k, x]) => n + (/image|url|href|src|id/i.test(k) ? 0 : textLen(x)), 0); return 0; }

/** Technical SEO checks that run instantly on the site document. */
export function seoAudit(site: Site): { score: number; issues: SeoIssue[]; passed: string[] } {
  const issues: SeoIssue[] = [];
  const passed: string[] = [];
  const seo = biz(site).seo;
  const pages = site.pages.filter((p) => p.access !== 'members');
  if (!seo.indexing) issues.push({ id: 'noindex-site', severity: 'error', title: 'Search engines are blocked from your whole site', detail: 'Turn on “Allow search engines” in SEO settings when you’re ready to be found.', fix: 'site-seo' });
  else passed.push('Search engines can index your site');
  if (site.status !== 'published') issues.push({ id: 'unpublished', severity: 'warning', title: 'Your site isn’t published yet', detail: 'Google can only find published sites.', fix: 'publish' });
  const titles = new Map<string, string[]>();
  for (const p of pages) {
    const t = (p.seo.title || '').trim();
    if (!t) issues.push({ id: `title-missing-${p.id}`, severity: 'warning', title: `“${p.title}” has no SEO title`, detail: 'Write a unique title of 30–60 characters that says what the page offers.', pageId: p.id, fix: 'page-seo' });
    else if (t.length < 20 || t.length > 65) issues.push({ id: `title-len-${p.id}`, severity: 'tip', title: `“${p.title}” title is ${t.length} characters`, detail: 'Aim for 30–60 characters so it isn’t cut off in Google.', pageId: p.id, fix: 'page-seo' });
    if (t) titles.set(t.toLowerCase(), [...(titles.get(t.toLowerCase()) ?? []), p.title]);
    const d = (p.seo.description || '').trim();
    if (!d && !p.seo.noindex) issues.push({ id: `desc-missing-${p.id}`, severity: 'warning', title: `“${p.title}” has no meta description`, detail: 'Add 70–160 characters that make people want to click from Google.', pageId: p.id, fix: 'page-seo' });
    else if (d && (d.length < 60 || d.length > 170)) issues.push({ id: `desc-len-${p.id}`, severity: 'tip', title: `“${p.title}” description is ${d.length} characters`, detail: 'Aim for 70–160 characters.', pageId: p.id, fix: 'page-seo' });
    if (!p.blocks.some((b) => b.type === 'hero' && (b.props.title || b.props.headline))) issues.push({ id: `h1-${p.id}`, severity: 'tip', title: `“${p.title}” has no main headline`, detail: 'Pages rank better with one clear headline (a hero section) describing the page.', pageId: p.id });
    const words = p.blocks.reduce((n, b) => n + textLen(b.props), 0) / 5;
    if (words < 120 && p.path !== '/contact') issues.push({ id: `thin-${p.id}`, severity: 'tip', title: `“${p.title}” has very little text (~${Math.round(words)} words)`, detail: 'Pages with 300+ helpful words tend to rank better.', pageId: p.id });
    if (p.seo.noindex) issues.push({ id: `noindex-${p.id}`, severity: 'tip', title: `“${p.title}” is hidden from search engines`, detail: 'That’s fine for thank-you or private pages — otherwise remove “Hide from search”.', pageId: p.id, fix: 'page-seo' });
  }
  for (const [, ps] of titles) if (ps.length > 1) issues.push({ id: `dup-${ps.join('-')}`, severity: 'warning', title: `Duplicate SEO title on ${ps.join(', ')}`, detail: 'Every page should have its own title so Google knows which to show.', fix: 'page-seo' });
  // Images without alt text
  let imgs = 0, missingAlt = 0;
  for (const p of pages) for (const b of p.blocks) {
    if (b.type === 'gallery') for (const it of b.props.images ?? b.props.items ?? []) { imgs++; if (!(it?.alt || it?.caption)) missingAlt++; }
    if ((b.type === 'image' || b.type === 'about') && (b.props.image || b.props.src)) { imgs++; if (!b.props.alt) missingAlt++; }
  }
  for (const pr of site.collections.products) { imgs++; if (!pr.name) missingAlt++; }
  if (missingAlt) issues.push({ id: 'alt', severity: 'warning', title: `${missingAlt} of ${imgs} images have no alt text`, detail: 'Alt text helps blind visitors and Google Images. Add a short description of each image.', fix: 'alt' });
  else if (imgs) passed.push('All images have alt text');
  // Site-level
  if (!seo.defaultOgImage && !pages.some((p) => p.seo.ogImage)) issues.push({ id: 'og', severity: 'tip', title: 'No social sharing image', detail: 'Add a default image shown when your site is shared on WhatsApp, Facebook and LinkedIn.', fix: 'site-seo' });
  else passed.push('Social sharing image set');
  if (!seo.business.phone && !seo.business.street) issues.push({ id: 'nap', severity: 'tip', title: 'Business details missing', detail: 'Add your address and phone so Google can show you in local results and Maps.', fix: 'business' });
  else passed.push('Business details for local SEO');
  if (!site.settings.favicon) issues.push({ id: 'favicon', severity: 'tip', title: 'No favicon', detail: 'A small icon shown in browser tabs and Google results. Add one in the editor → Settings.' });
  else passed.push('Favicon set');
  const hasSitemap = pages.length > 0; if (hasSitemap) passed.push('XML sitemap generated automatically');
  passed.push('HTTPS on every page', 'Mobile-friendly responsive layout', 'Structured data (schema.org) included');
  const weight = { error: 25, warning: 8, tip: 2 } as const;
  const score = Math.max(0, Math.min(100, 100 - issues.reduce((n, i) => n + weight[i.severity], 0)));
  return { score, issues, passed };
}
