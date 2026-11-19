import type { Page, Site } from './types';
import { splitLang } from './i18n';

/** Find the page for a URL path (server- and client-safe). Blog posts resolve to the blog page; unknown paths to home. */
export function findPage(site: Site, path: string): Page {
  const clean = splitLang(site, path.split('?')[0]).path.replace(/\/+$/, '') || '/';
  if (clean.startsWith('/blog/')) return site.pages.find((p) => p.path === '/blog') ?? site.pages[0];
  const exact = site.pages.find((p) => p.path === clean);
  if (exact) return exact;
  const parent = site.pages.find((p) => p.path !== '/' && clean.startsWith(p.path + '/'));
  return parent ?? site.pages[0];
}
