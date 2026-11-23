'use client';
import { env } from '@/lib/env';
import { fontStack, googleFontsUrl } from '@/core/fonts';
import { memo, useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { biz } from '@/core/biz/defaults';
import { defaultLang, splitLang, translateSite } from '@/core/i18n';
import type { Block, BlockStyle, Product, Site } from '@/core/types';
import { BUSINESS_RENDERERS, CartDrawer, MembersGate, OrderBanner } from './blocks-business';
import { CONTENT_RENDERERS } from './blocks-content';
import { BlockCtx, CartCtx, Ctx, MemberCtx, videoEmbed, type CartLineUI, type MemberState, type RenderCtx, PImg } from './core';
import { PAD, SITE_CSS } from './site-css';
import { AppsRuntime, SitePopups } from './growth';
import { ChatWidget } from './chat-widget';

export type { RenderCtx } from './core';
export { findPage, getPath, setPath } from './core';

const RENDERERS: Record<Block['type'], () => React.JSX.Element | null> = { ...CONTENT_RENDERERS, ...BUSINESS_RENDERERS } as any;

// ---------- section wrapper ----------
export function sectionStyle(block: Block): CSSProperties {
  const v: Record<string, string | number> = {};
  const put = (s: Partial<BlockStyle> | undefined, suffix: string) => {
    if (!s) return;
    if (s.paddingY) v[`--pad-${suffix}`] = suffix === 'm' ? `calc(${PAD[s.paddingY]} * .65 * var(--space-scale))` : `calc(${PAD[s.paddingY]} * var(--space-scale))`;
    if (s.align) { v[`--align-${suffix}`] = s.align; v[`--justify-${suffix}`] = s.align === 'center' ? 'center' : 'flex-start'; }
    if (s.columns) v[`--cols-${suffix}`] = s.columns;
    if (s.hidden !== undefined) v[`--disp-${suffix}`] = s.hidden ? 'none' : 'block';
  };
  put({ paddingY: 'md', align: 'left', ...block.style }, 'd');
  if (!block.responsive?.mobile?.paddingY && !block.responsive?.tablet?.paddingY) v['--pad-m'] = `calc(${PAD[block.style.paddingY ?? 'md']} * .65 * var(--space-scale))`;
  put(block.responsive?.tablet, 't');
  put(block.responsive?.mobile, 'm');
  const s = block.style;
  if (s.padTop !== undefined) v.paddingTop = `${s.padTop}px`;
  if (s.padBottom !== undefined) v.paddingBottom = `${s.padBottom}px`;
  if (s.bgColor) v.background = s.bgColor;
  if (s.textColor) { v.color = s.textColor; v['--c-muted-text'] = `color-mix(in srgb, ${s.textColor} 75%, transparent)`; }
  if (s.width === 'narrow') v['--wrap'] = '820px';
  if (s.width === 'wide') v['--wrap'] = '1360px';
  if (s.width === 'full') v['--wrap'] = '100%';
  return v as CSSProperties;
}

const DIVIDERS: Record<string, string> = {
  wave: 'M0,32 C240,64 480,0 720,24 C960,48 1200,8 1440,32 L1440,64 L0,64 Z',
  slant: 'M0,64 L1440,0 L1440,64 Z',
  curve: 'M0,64 C480,0 960,0 1440,64 Z',
};

/** One section. Memoised: it re-renders only when its own block or the shared render context changes. */
export const BlockView = memo(function BlockView({ block }: { block: Block }) {
  const R = RENDERERS[block.type];
  if (!R) return null;
  const isNav = block.type === 'navbar';
  const s = block.style;
  const embed = s.bgVideo ? videoEmbed(s.bgVideo, true) : null;
  const hasMedia = !!(s.bgImage || s.bgVideo);
  return (
    <BlockCtx.Provider value={block}>
      <section
        id={s.anchor || undefined}
        className={`ewd-sec ${hasMedia ? 'ewd-has-media' : ''} ${s.cssClass ?? ''}`}
        data-bg={isNav ? undefined : s.background ?? 'default'}
        data-type={block.type}
        data-anim={s.animation && s.animation !== 'none' ? s.animation : undefined}
        data-stagger={s.stagger ? '' : undefined}
        style={{
          ...sectionStyle(block),
          ...(s.animDelay ? { '--anim-delay': `${s.animDelay}ms` } as CSSProperties : {}),
          ...(isNav ? { paddingBlock: 0, position: block.props.sticky ? 'sticky' : 'relative', top: 0, zIndex: 20 } : {}),
          ...(block.type === 'hero' && ['cover', 'video', 'wave'].includes(block.props.layout) ? { paddingBlock: 0 } : {}),
          ...(block.type === 'marquee' ? { paddingBlock: 0 } : {}),
        }}
      >
        {hasMedia && (
          <div className="ewd-sec-media" aria-hidden>
            {s.bgVideo && !embed ? <video src={s.bgVideo} autoPlay muted loop playsInline /> : embed ? <iframe src={embed} title="" tabIndex={-1} /> : <img src={s.bgImage} alt="" />}
            <div className="ewd-sec-overlay" style={{ opacity: s.overlay ?? 0.45 }} />
          </div>
        )}
        <div className="ewd-sec-inner"><R /></div>
        {s.divider && s.divider !== 'none' && <svg className="ewd-divider" viewBox="0 0 1440 64" preserveAspectRatio="none" aria-hidden><path d={DIVIDERS[s.divider]} /></svg>}
      </section>
    </BlockCtx.Provider>
  );
});

// Blocks that read every page's sections (the site search index) always get the freshest context.
const NEEDS_ALL_BLOCKS = new Set<Block['type']>(['search']);

/** True when a and b hold the same values (by reference) for every key except those skipped. */
function sameExcept(a: Record<string, any>, b: Record<string, any>, skip: string[]) {
  if (a === b) return true;
  const ka = Object.keys(a), kb = Object.keys(b);
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (!skip.includes(k) && a[k] !== b[k]) return false;
  return true;
}

/**
 * Returns the previous site object while only section content changed (the common case while editing),
 * so sections that didn't change can skip re-rendering. Any change to theme, settings, collections or page
 * details produces the new object as before.
 */
function useSiteShell(site: Site): Site {
  const prev = useRef(site);
  const p = prev.current;
  const same = p === site || (sameExcept(p, site, ['pages', 'updatedAt']) && p.pages.length === site.pages.length && p.pages.every((pg, i) => sameExcept(pg, site.pages[i], ['blocks'])));
  if (!same) prev.current = site;
  return prev.current;
}

// ---------- theme ----------
export function themeVars(site: Site): CSSProperties {
  const t = site.theme;
  const g = biz(site).globalStyles;
  const radius = { none: '0px', sm: '6px', md: '12px', lg: '20px', full: '24px' }[t.radius];
  const dark = luminance(t.background) < 0.35;
  return {
    '--c-primary': t.primary, '--c-accent': t.accent, '--c-bg': t.background, '--c-surface': t.surface, '--c-text': t.text,
    '--c-muted-text': `color-mix(in srgb, ${t.text} 68%, ${t.background})`,
    '--c-line': dark ? 'rgba(255,255,255,.12)' : `color-mix(in srgb, ${t.text} 12%, transparent)`,
    '--c-card': dark ? 'rgba(255,255,255,.04)' : t.background,
    '--font-h': fontStack(t.headingFont), '--font-b': fontStack(t.bodyFont), '--radius': radius,
    '--radius-btn': g.buttonStyle === 'pill' || t.radius === 'full' ? '999px' : g.buttonStyle === 'sharp' ? '0px' : radius,
    '--h-scale': g.headingScale, '--b-scale': g.bodyScale, '--space-scale': g.sectionSpacing,
  } as CSSProperties;
}

function luminance(hex: string) {
  const m = hex.replace('#', '');
  const n = m.length === 3 ? m.split('').map((c) => c + c).join('') : m;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function useSiteFonts(site: Site) {
  useEffect(() => {
    const fams = Array.from(new Set([site.theme.headingFont, site.theme.bodyFont])).filter((f) => f && !['system-ui', 'Georgia'].includes(f));
    const id = 'ewd-font-' + fams.join('-').replace(/\s/g, '');
    if (document.getElementById(id)) return;
    const l = document.createElement('link');
    l.id = id; l.rel = 'stylesheet';
    l.href = googleFontsUrl(fams);
    if (!l.href) return;
    document.head.appendChild(l);
  }, [site.theme.headingFont, site.theme.bodyFont]);
}

export function SiteStyles() {
  useEffect(() => {
    let s = document.getElementById('ewd-site-css') as HTMLStyleElement | null;
    if (!s) { s = document.createElement('style'); s.id = 'ewd-site-css'; document.head.appendChild(s); }
    if (s.textContent !== SITE_CSS) s.textContent = SITE_CSS;
  }, []);
  return null;
}

/** Scroll-triggered entrance animations (respects prefers-reduced-motion). */
function useAnimations(root: React.RefObject<HTMLDivElement | null>, enabled: boolean, dep: unknown) {
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const nodes = Array.from(el.querySelectorAll<HTMLElement>('[data-anim]'));
    if (!enabled || matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') { nodes.forEach((n) => n.classList.add('ewd-in')); return; }
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('ewd-in'); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    nodes.forEach((n) => { if (!n.classList.contains('ewd-in')) io.observe(n); });
    return () => io.disconnect();
  }, [root, enabled, dep]);
}

/** Visitor member session for members-only pages & courses. */
function useMemberSession(site: Site, onSiteAction?: RenderCtx['onSiteAction']) {
  const key = `ewd:m:${site.id}`;
  const [state, setState] = useState<{ token: string | null; name?: string; email?: string; progress: Record<string, string>; full?: Site }>({ token: null, progress: {} });
  const load = useCallback(async (token: string) => {
    if (!onSiteAction) return;
    try {
      const r = await onSiteAction('member_content', { token });
      setState({ token, name: r.member.name, email: r.member.email, progress: r.member.progress ?? {}, full: r.site });
      try { localStorage.setItem(key, token); } catch { /* ignore */ }
    } catch {
      try { localStorage.removeItem(key); } catch { /* ignore */ }
      setState({ token: null, progress: {} });
    }
  }, [onSiteAction, key]);
  useEffect(() => { let t: string | null = null; try { t = localStorage.getItem(key); } catch { /* ignore */ } if (t) load(t); }, [key, load]);
  const ctx: MemberState = {
    token: state.token, name: state.name, email: state.email, progress: state.progress,
    login: load,
    logout: () => { try { localStorage.removeItem(key); } catch { /* ignore */ } setState({ token: null, progress: {} }); },
    setProgress: (progress) => setState((s) => ({ ...s, progress })),
  };
  return { ctx, full: state.full };
}

/** Professional EWD bar shown at the top of sites on the Free plan. */
function BrandBar() {
  const home = (env.appUrl || `https://${env.rootDomain}`).replace(/\/$/, '');
  return (
    <div className="ewd-brandbar" role="note" data-testid="ewd-brandbar">
      <a href={`${home}/?ref=badge`} target="_blank" rel="noopener" className="ewd-brandbar-in">
        <svg width="18" height="18" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="9" fill="#F7882F" /><path d="M9 11h14M9 16h10M9 21h14" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></svg>
        <span>This website was made with <b>EWD</b> — create yours free</span>
        <span className="ewd-brandbar-cta">Start free →</span>
      </a>
    </div>
  );
}

/** Renders a whole page (or a blog post route) for a site. */
export function SiteRenderer(props: RenderCtx & { wrapBlock?: (block: Block, node: ReactNode, index: number) => ReactNode; className?: string }) {
  const { wrapBlock, className, editable } = props;
  const { ctx: member, full } = useMemberSession(props.site, editable ? undefined : props.onSiteAction);
  // Members get the full site (members-only pages, posts and lessons) from the server.
  const base = full && !editable ? { ...full, theme: props.site.theme } : props.site;
  // Language from the URL (/fr/…) — the design is shared, only the words change.
  const { lang, path: currentPath } = editable ? { lang: props.lang ?? null, path: props.currentPath } : splitLang(base, props.currentPath);
  const activeLang = lang ?? (editable ? props.lang ?? null : null);
  const site = useMemo(() => (activeLang ? translateSite(base, activeLang) : base), [base, activeLang]);
  const basePage = full && !editable ? full.pages.find((p) => p.id === props.page.id) ?? props.page : props.page;
  const page = activeLang ? site.pages.find((p) => p.id === basePage.id) ?? basePage : basePage;
  const ctx: RenderCtx = { ...props, site, page, currentPath, lang: activeLang };
  // Sections read site-wide data (theme, collections, page list) but not other sections' content,
  // so they get a context that stays the same while only section content is being edited.
  const shell = useSiteShell(site);
  const shellPage = shell.pages.find((x) => x.id === page.id) ?? page;
  const { onEditText, onPickImage, onNavigate, onSubmitForm, onSiteAction, onCheckout, showBranding, thumbnail, linkTokens } = props;
  const sectionCtx = useMemo<RenderCtx>(() => ({ ...ctx, site: shell, page: shellPage }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [shell, shellPage, editable, currentPath, activeLang, onEditText, onPickImage, onNavigate, onSubmitForm, onSiteAction, onCheckout, showBranding, thumbnail, linkTokens]);
  useEffect(() => { if (!editable && !props.thumbnail) document.documentElement.lang = activeLang ?? defaultLang(base); }, [activeLang, editable, props.thumbnail, base]);
  useSiteFonts(site);
  const root = useRef<HTMLDivElement>(null);
  // Custom CSS is scoped to this render so several sites on one page (thumbnails) never affect each other.
  const scope = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const g = biz(site).globalStyles;
  useAnimations(root, g.animations && !props.thumbnail, page.id + page.blocks.length + (editable ? 'e' : ''));

  const [cart, setCart] = useState<CartLineUI[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const cartApi = useMemo(() => ({
    add: (p: Product, variantId?: string, modifiers?: string[]) => {
      const key = (modifiers ?? []).slice().sort().join(',');
      setCart((c) => { const f = c.find((x) => x.product.id === p.id && x.variantId === variantId && (x.modifiers ?? []).slice().sort().join(',') === key); return f ? c.map((x) => (x === f ? { ...x, qty: x.qty + 1 } : x)) : [...c, { product: p, variantId, qty: 1, ...(modifiers?.length ? { modifiers } : {}) }]; });
      setCartOpen(true);
    },
    open: () => setCartOpen(true),
  }), []);

  const postMatch = currentPath.match(/^\/blog\/([\w-]+)$/);
  const post = postMatch ? site.collections.posts.find((p) => p.slug === postMatch[1]) : null;
  const gated = !editable && page.access === 'members' && !member.token;
  const blocks = post || gated ? page.blocks.filter((b) => b.type === 'navbar' || b.type === 'footer') : page.blocks;

  return (
    <Ctx.Provider value={sectionCtx}>
      <MemberCtx.Provider value={member}>
        <CartCtx.Provider value={cartApi}>
          <SiteStyles />
          {g.customCss && <style>{`.ewd-site[data-scope="${scope}"]{${g.customCss.replace(/<\/?style>/gi, '')}}`}</style>}
          <div ref={root} data-scope={scope} className={`ewd-site ${editable ? 'ewd-edit' : ''} ${className ?? ''}`} data-btn={g.buttonStyle} style={themeVars(site)}>
            {props.showBranding && !editable && !props.thumbnail && <BrandBar />}
            {blocks.map((b, i) => {
              const node = NEEDS_ALL_BLOCKS.has(b.type) ? <Ctx.Provider key={b.id} value={ctx}><BlockView block={b} /></Ctx.Provider> : <BlockView key={b.id} block={b} />;
              if ((post || gated) && b.type === 'footer') {
                return [
                  gated ? <Ctx.Provider key="gate" value={ctx}><MembersGate site={site} /></Ctx.Provider> : post && (
                    <section key="post" className="ewd-sec" style={{ '--pad-d': '96px' } as CSSProperties}>
                      <article className="ewd-wrap ewd-article">
                        <a href="/blog" className="ewd-meta" onClick={(e) => { e.preventDefault(); props.onNavigate?.(activeLang ? `/${activeLang}/blog` : '/blog'); }}>← All posts</a>
                        <div className="ewd-meta" style={{ marginTop: 24 }}>{post.category ? `${post.category} · ` : ''}{new Date(post.date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })} · {biz(site).cms.authors.find((a) => a.id === post.authorId)?.name ?? post.author}</div>
                        <h1 className="ewd-h2" style={{ marginTop: 10 }}>{post.title}</h1>
                        <div className="ewd-ratio"><PImg src={post.cover} alt="" className="ewd-img" /></div>
                        {post.membersOnly && !member.token ? <MembersGate site={site} /> : <div className="body">{post.content}</div>}
                        {post.tags?.length ? <div className="ewd-tags">{post.tags.map((t) => <span key={t} className="ewd-chip">#{t}</span>)}</div> : null}
                      </article>
                    </section>
                  ),
                  wrapBlock ? wrapBlock(b, node, i) : node,
                ];
              }
              return wrapBlock ? wrapBlock(b, node, i) : node;
            })}
            {!editable && cart.length > 0 && !cartOpen && <button className="ewd-cart-btn" onClick={() => setCartOpen(true)}>Cart · {cart.reduce((n, x) => n + x.qty, 0)}</button>}
            <Ctx.Provider value={ctx}>
              {!editable && <CartDrawer lines={cart} setLines={setCart} open={cartOpen} setOpen={setCartOpen} />}
              {!editable && <OrderBanner />}
              {!editable && <SitePopups />}
              {!editable && <AppsRuntime />}
              {!editable && <ChatWidget />}
            </Ctx.Provider>
          </div>
        </CartCtx.Provider>
      </MemberCtx.Provider>
    </Ctx.Provider>
  );
}
