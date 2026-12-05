'use client';
import { useEffect, useState } from 'react';
import type { Site } from '@/core/types';
import { repo } from '@/data';
import { env } from '@/lib/env';
import { Link, useNav } from '@/lib/nav';
import { SiteRenderer, findPage } from '@/render/SiteRenderer';
import { Spinner } from '@/ui/kit';
import { matchRedirect, pageTitle } from '@/core/seo';
import { splitLang, translateSite } from '@/core/i18n';

/**
 * Client-side renderer for a published site. In production, /s/[slug] is
 * server-rendered from Supabase (see app/s/...); this screen powers the
 * demo / static preview and hydrates the interactive parts.
 */
export function PublishedSiteScreen({ slug, path = '/', initial, basePath }: { slug: string; path?: string; initial?: Site | null; basePath?: string }) {
  const nav = useNav();
  const [site, setSite] = useState<Site | null | undefined>(initial);
  const [current, setCurrent] = useState(path);
  const base = basePath ?? `/s/${slug}`;
  useEffect(() => { if (initial === undefined) repo.getPublishedBySlug(slug).then(setSite).catch(() => setSite(null)); }, [slug, initial]);
  useEffect(() => { setCurrent(path); }, [path]);
  // Owner-defined redirects also apply to in-app navigation and the demo preview.
  useEffect(() => {
    if (!site) return;
    const r = matchRedirect(site, current);
    if (!r) return;
    if (r.to.startsWith('/')) { setCurrent(r.to); nav.navigate(`${base}${r.to === '/' ? '' : r.to}`, { replace: true }); }
    else window.location.replace(r.to);
  }, [site, current]); // eslint-disable-line react-hooks/exhaustive-deps
  const page = site ? findPage(site, current) : null;
  const [tokens] = useState(() => {
    if (typeof window === 'undefined') return {};
    const q = new URLSearchParams(window.location.search);
    return { order: q.get('order') ?? undefined, booking: q.get('booking') ?? undefined, cart: q.get('cart') ?? undefined };
  });
  useEffect(() => {
    if (!site || !page) return;
    const { lang } = splitLang(site, current);
    document.title = pageTitle(lang ? translateSite(site, lang) : site, (lang ? translateSite(site, lang).pages.find((p) => p.id === page.id) : page)?.seo.title);
    if (site.settings.analyticsEnabled) {
      // Record the traffic source once per visit (landing page only).
      let first = false;
      try { first = !sessionStorage.getItem(`ewd:land:${site.id}`); sessionStorage.setItem(`ewd:land:${site.id}`, '1'); } catch { /* private mode */ }
      repo.track(site.id, current, first ? { referrer: document.referrer, utm: new URLSearchParams(location.search).get('utm_source') ?? '' } : undefined);
    }
    window.scrollTo({ top: 0 });
  }, [site, page, current]);

  // Owner's custom head/body code (only present in snapshots for plans that allow it).
  useEffect(() => {
    if (!site || env.staticPreview) return;
    // Never on the app's own address: custom code there would share the app's origin and sign-in.
    const appHost = env.appUrl ? new URL(env.appUrl).hostname : `app.${env.rootDomain}`;
    if (location.hostname === appHost || location.hostname === env.rootDomain || location.hostname === `www.${env.rootDomain}`) return;
    const inject = (html: string, target: HTMLElement) => {
      if (!html?.trim()) return [] as Node[];
      const frag = document.createRange().createContextualFragment(html);
      const nodes = Array.from(frag.childNodes);
      target.appendChild(frag);
      return nodes;
    };
    const added = [...inject(site.settings.customHead, document.head), ...inject(site.settings.customBodyEnd, document.body)];
    const js = site.business?.globalStyles?.customJs;
    if (js?.trim()) { const el = document.createElement('script'); el.textContent = `try{${js}\n}catch(e){console.error('[custom js]',e)}`; document.body.appendChild(el); added.push(el); }
    return () => added.forEach((n) => n.parentNode?.removeChild(n));
  }, [site]);

  if (site === undefined) return <div className="flex h-screen items-center justify-center"><Spinner /></div>;
  if (!site || !page) return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-salt p-6 text-center text-ink">
      <div className="t-display text-[96px] leading-none">404</div>
      <p>There’s no published site at <b>{slug}.{env.rootDomain}</b> yet.</p>
      <Link href="/" className="font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white">Create one with EWD →</Link>
    </div>
  );
  return (
    <SiteRenderer
      site={site} page={page} editable={false} currentPath={current}
      showBranding={!!site.settings.branding}
      onNavigate={(p) => { const clean = p.split('#')[0] || '/'; setCurrent(clean); nav.navigate(`${base}${clean === '/' ? '' : clean}`, { replace: false }); }}
      onSubmitForm={(form, data) => repo.submitForm(site.id, form, data)}
      onSiteAction={(action, payload) => repo.siteAction(site.id, action as any, payload)}
      linkTokens={tokens}
    />
  );
}
