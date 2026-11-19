import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { appMetaTags } from '@/core/apps';
import { biz } from '@/core/biz/defaults';
import { alternates, defaultLang, splitLang, translateSite } from '@/core/i18n';
import { matchRedirect, pageTitle, structuredData } from '@/core/seo';
import type { Site } from '@/core/types';
import { findPage } from '@/render/SiteRenderer';
import { PublishedSiteScreen } from '@/screens/published';
import { getPublished } from '@/server/published';

type Props = { params: Promise<{ slug: string; path?: string[] }> };

export const revalidate = 60;

async function origin(site: Site, slug: string) {
  const host = (await headers()).get('host') ?? '';
  const appHost = process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL).host : '';
  const onSiteHost = host !== appHost && !host.startsWith('localhost') && !host.endsWith('.vercel.app');
  return { onSiteHost, origin: onSiteHost ? `https://${host}` : `${process.env.NEXT_PUBLIC_APP_URL ?? ''}/s/${slug}` };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, path } = await params;
  const raw = await getPublished(slug);
  if (!raw) return { title: 'Website' };
  const full = '/' + (path ?? []).join('/');
  const { lang, path: p } = splitLang(raw, full);
  const site = lang ? translateSite(raw, lang) : raw;
  const seo = biz(site).seo;
  const page = findPage(site, p);
  const post = p.startsWith('/blog/') ? site.collections.posts.find((x) => `/blog/${x.slug}` === p) : null;
  const title = post ? pageTitle(site, post.title) : pageTitle(site, page.seo.title);
  const description = post?.excerpt || page.seo.description || seo.defaultDescription || site.description;
  const ogUrl = post?.cover || page.seo.ogImage || seo.defaultOgImage;
  const og = ogUrl && !ogUrl.startsWith('data:') ? [ogUrl] : undefined;
  const { origin: base } = await origin(raw, slug);
  const alt = alternates(raw, page);
  const noindex = page.seo.noindex || !seo.indexing;
  return {
    title: { absolute: title }, description,
    robots: noindex ? { index: false, follow: false } : undefined,
    alternates: {
      canonical: `${base}${full === '/' ? '' : full}`,
      ...(alt.length > 1 ? { languages: Object.fromEntries([...alt.map((a) => [a.lang, `${base}${a.path === '/' ? '' : a.path}`]), ['x-default', `${base}${page.path === '/' ? '' : page.path}`]]) } : {}),
    },
    openGraph: { title, description, siteName: raw.name, images: og, type: post ? 'article' : 'website', locale: lang ?? defaultLang(raw) },
    twitter: { card: og ? 'summary_large_image' : 'summary', title, description, images: og, ...(seo.social.twitter ? { site: '@' + seo.social.twitter.replace(/^.*\//, '').replace(/^@/, '') } : {}) },
    icons: site.settings.favicon && !site.settings.favicon.startsWith('data:') ? { icon: site.settings.favicon } : undefined,
    other: appMetaTags(biz(raw).apps),
  };
}

export default async function PublishedPage({ params }: Props) {
  const { slug, path } = await params;
  const site = await getPublished(slug);
  if (site === null) notFound();
  const { onSiteHost, origin: base } = site ? await origin(site, slug) : { onSiteHost: false, origin: '' };
  const basePath = onSiteHost ? '' : `/s/${slug}`;
  const p = '/' + (path ?? []).join('/');
  if (site) {
    // Owner-defined redirects (301 permanent / 302 temporary).
    const r = matchRedirect(site, p);
    if (r) {
      const to = r.to.startsWith('/') ? `${basePath}${r.to}` : r.to;
      if (r.code === 301) permanentRedirect(to); else redirect(to);
    }
  }
  const { lang, path: inner } = site ? splitLang(site, p) : { lang: null, path: p };
  const ld = site ? structuredData(lang ? translateSite(site, lang) : site, findPage(site, inner), base, inner) : [];
  return (
    <>
      {ld.length > 0 && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />}
      <PublishedSiteScreen slug={slug} path={p} initial={site} basePath={basePath} />
    </>
  );
}
