'use client';
import { ArrowLeft, ArrowRight, Check, Crown, LayoutTemplate, Monitor, Search, SlidersHorizontal, Smartphone, Sparkles, Tablet, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { create } from 'zustand';
import { instantiateTemplate, TEMPLATE_CATEGORIES, TEMPLATE_FEATURES, TEMPLATE_STYLES, type TemplateFeature, type TemplateSummary } from '@/core/templates';
import type { Site } from '@/core/types';
import { repo } from '@/data';
import { listSummaries } from '@/data/templates';
import { Link, useNav } from '@/lib/nav';
import { SiteRenderer, findPage } from '@/render/SiteRenderer';
import { useSession } from '@/ui/brand';
import { LightField, Particles, Tilt } from '@/ui/fx';
import { isFlagship } from '@/core/templates';
import { Badge, Button, Input, Select, Spinner, cn } from '@/ui/kit';
import { MarketingFooter, MarketingNav } from './marketing-chrome';

// ---------------------------------------------------------------- data

interface LibState { list: TemplateSummary[] | null; drafts: boolean; loaded: boolean; load: (drafts?: boolean, force?: boolean) => Promise<void> }
export const useTemplateLibrary = create<LibState>((set, get) => ({
  // Start with the built-in library so the first paint (and the server-rendered page search engines see)
  // already shows every template; the database copy (admin edits, hidden templates) replaces it once loaded.
  list: listSummaries([], false), drafts: false, loaded: false,
  load: async (drafts = false, force = false) => {
    if (get().loaded && get().drafts === drafts && !force) return;
    const list = await repo.listTemplates({ includeDrafts: drafts });
    set({ list, drafts, loaded: true });
  },
}));

const siteCache = new Map<string, Promise<Site | null>>();
/** A rendered copy of a template (with its sample content) for previews and thumbnails. */
export function templateSite(id: string, fresh = false): Promise<Site | null> {
  if (fresh) siteCache.delete(id);
  if (!siteCache.has(id)) siteCache.set(id, repo.getTemplate(id, { includeDrafts: true }).then((t) => (t ? instantiateTemplate(t, { ownerId: 'preview' }) : null)).catch((e) => { console.error('[templates] preview failed', e); return null; }));
  return siteCache.get(id)!;
}
function useTemplateSite(id: string | null) {
  const [site, setSite] = useState<Site | null>(null);
  useEffect(() => { let on = true; setSite(null); if (id) templateSite(id).then((s) => on && setSite(s)); return () => { on = false; }; }, [id]);
  return site;
}

const NEW_DAYS = 30;
export const isNew = (t: Pick<TemplateSummary, 'addedAt'>) => Date.now() - new Date(t.addedAt).getTime() < NEW_DAYS * 864e5;

// ---------------------------------------------------------------- thumbnails

function useInView<T extends HTMLElement>(margin = '300px') {
  const ref = useRef<T>(null);
  const [v, setV] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setV(true); return; }
    // Mount when near the screen; unmount again once it is far above or below (more than ~1.5 screens away).
    // Each preview is a full live website, and keeping every one alive made phones (iPhone) run out of memory.
    // Reloading is instant (the template is cached), and it happens well before the preview scrolls back into view.
    const far = () => { const r = el.getBoundingClientRect(), h = window.innerHeight; return r.bottom < -1.5 * h || r.top > 2.5 * h; };
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) setV(true); else if (far()) setV(false); }, { rootMargin: margin });
    const away = new IntersectionObserver(([e]) => { if (!e.isIntersecting && far()) setV(false); }, { rootMargin: '150% 0px 150% 0px' });
    io.observe(el); away.observe(el);
    return () => { io.disconnect(); away.disconnect(); };
  }, [margin]);
  return [ref, v] as const;
}

/** Live, scaled render of a template's home page — real sections, not a screenshot. */
/** How many leading sections a thumbnail of this shape can show (nav + hero + a little more). */
export const thumbBlockCount = (ratio: number) => (ratio <= 0.8 ? 3 : ratio <= 1.5 ? 4 : 6);

export function TemplateThumb({ id, ratio = 0.72, pageIndex = 0, className }: { id: string; ratio?: number; pageIndex?: number; className?: string }) {
  const [ref, visible] = useInView<HTMLDivElement>();
  const [w, setW] = useState(0);
  const site = useTemplateSite(visible ? id : null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(el); return () => ro.disconnect();
  }, [ref]);
  const full = site ? site.pages[Math.min(pageIndex, site.pages.length - 1)] : null;
  // Only render the sections that can actually appear in the frame — the rest would still load photos.
  const page = useMemo(() => full && { ...full, blocks: full.blocks.slice(0, thumbBlockCount(ratio)) }, [full, ratio]);
  return (
    <div ref={ref} className={cn('relative overflow-hidden bg-salt-200 dark:bg-denim-800', className)} style={{ aspectRatio: `1 / ${ratio}`, contain: 'layout paint' }}>
      {site && page && w > 0 ? (
        // Clip the 1280px render to just the visible frame. Without this, the whole page
        // (often 6000px+) is rasterised — and inside 3D transforms iOS runs out of memory.
        <div className="pointer-events-none absolute left-0 top-0 origin-top-left overflow-hidden" style={{ width: 1280, height: Math.ceil(1280 * ratio) + 2, transform: `scale(${w / 1280})`, contain: 'strict' }} aria-hidden>
          <SiteRenderer site={site} page={page} editable={false} thumbnail currentPath={page.path} />
        </div>
      ) : <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-salt to-salt-200 dark:from-denim-800 dark:to-denim-900" />}
    </div>
  );
}

/** Clickable wrapper that can safely contain rendered site markup (which has its own buttons). */
export function Clickable({ onClick, label, children, pick, className }: { onClick: () => void; label: string; children: ReactNode; pick?: string; className?: string }) {
  return <div role="button" tabIndex={0} aria-label={label} data-pick={pick} onClick={onClick} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } }} className={cn('block w-full cursor-pointer text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-denim-500', className)}>{children}</div>;
}

export function TemplateBadges({ t, className }: { t: TemplateSummary; className?: string }) {
  // "New" depends on today's date: decide it in the browser only, so the pre-built page and the browser agree.
  const [fresh, setFresh] = useState(false);
  useEffect(() => { setFresh(isNew(t)); }, [t]);
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {t.premium ? <span className="inline-flex items-center gap-1 rounded-md bg-denim-950 px-1.5 py-0.5 text-[11px] font-medium text-white"><Crown className="h-3 w-3" />Premium</span> : <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-medium text-ink ring-1 ring-inset ring-line">Free</span>}
      {fresh && <span className="rounded-md bg-white px-1.5 py-0.5 text-[11px] font-medium text-ink ring-1 ring-inset ring-line">New</span>}
      {t.status === 'draft' && <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200">Draft</span>}
    </div>
  );
}

export function TemplateCard({ t, onPreview, onUse, compact }: { t: TemplateSummary; onPreview: () => void; onUse: () => void; compact?: boolean }) {
  const signature = isFlagship(t.id);
  return (
    <Tilt max={5} className="min-w-0 rounded-2xl">
    <article className="sheen group overflow-hidden rounded-2xl border border-line bg-white shadow-soft transition-[box-shadow,border-color] hover:shadow-pop dark:border-white/[.08] dark:bg-[linear-gradient(180deg,#151A18,#0F1312)] dark:hover:border-venom/30" data-testid="template-card" data-template={t.id}>
      <div className="relative">
        <Clickable onClick={onPreview} label={`Preview ${t.name}`}><TemplateThumb id={t.id} /></Clickable>
        <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
          {signature && <span className="rounded-full bg-stealth/85 px-2 py-0.5 text-[10.5px] font-semibold text-venom backdrop-blur ring-1 ring-venom/40">Signature</span>}
          <TemplateBadges t={t} />
        </div>
        <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-stealth/75 px-2 py-0.5 text-[10.5px] font-medium text-white backdrop-blur">{t.pageTitles.length} pages</span>
        <div className="absolute inset-x-0 bottom-0 hidden translate-y-2 justify-center gap-2 bg-gradient-to-t from-stealth/85 to-transparent p-4 pt-12 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 sm:flex">
          <Button size="sm" variant="secondary" className="!rounded-full" onClick={onPreview}>Preview</Button>
          <Button size="sm" variant="accent" className="!rounded-full font-semibold" onClick={onUse}>Use template</Button>
        </div>
      </div>
      <div className={cn(compact ? 'p-3' : 'p-4')}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{t.name}</h3>
            <p className="truncate text-xs text-ink-faint">{t.tagline}</p>
          </div>
          <div className="flex shrink-0 overflow-hidden rounded-full ring-1 ring-black/10 dark:ring-white/10" aria-label="Colour palette">{t.palette.slice(0, 5).map((c, i) => <span key={i} className="h-4 w-3" style={{ background: c }} />)}</div>
        </div>
        {!compact && <p className="mt-2 truncate text-[11px] text-ink-faint">{t.category} · {t.pageTitles.join(' · ')}</p>}
        <div className="mt-3 flex gap-2 sm:hidden"><Button size="sm" variant="secondary" className="flex-1 !rounded-full" onClick={onPreview}>Preview</Button><Button size="sm" variant="accent" className="flex-1 !rounded-full font-semibold" onClick={onUse}>Use</Button></div>
      </div>
    </article>
    </Tilt>
  );
}

/** Large showcase card for the Signature collection. */
function SignatureCard({ t, onPreview, onUse }: { t: TemplateSummary; onPreview: () => void; onUse: () => void }) {
  return (
    <Tilt max={4} className="min-w-0 rounded-3xl">
      <article className="sheen group overflow-hidden rounded-3xl border border-line bg-white shadow-card transition-[box-shadow,border-color] hover:shadow-pop dark:border-white/[.08] dark:bg-[linear-gradient(180deg,#151A18,#0F1312)] dark:hover:border-venom/40" data-testid="signature-card" data-template={t.id}>
        <div className="relative">
          <Clickable onClick={onPreview} label={`Preview ${t.name}`}><TemplateThumb id={t.id} ratio={0.6} /></Clickable>
          <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-stealth/85 px-2.5 py-1 text-[11px] font-semibold text-venom ring-1 ring-venom/40 backdrop-blur">Signature</span>
        </div>
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-ink-faint"><span className="font-medium text-venom-ink">{t.category}</span><span>·</span><span>{t.pageTitles.length} pages</span><span>·</span><span>{t.styles.slice(0, 2).join(' · ')}</span></div>
              <h3 className="text-[20px] font-semibold tracking-[-.02em] text-ink dark:text-white">{t.name}</h3>
              <p className="text-[13.5px] text-ink-muted dark:text-stealth-300">{t.tagline}</p>
            </div>
            <div className="flex shrink-0 overflow-hidden rounded-full ring-1 ring-black/10 dark:ring-white/10" aria-label="Colour palette">{t.palette.map((c, i) => <span key={i} className="h-5 w-3.5 sm:w-4" style={{ background: c }} />)}</div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">{t.pageTitles.map((p) => <span key={p} className="rounded-md border border-line px-1.5 py-0.5 text-[11px] text-ink-muted dark:border-white/10 dark:text-stealth-300">{p}</span>)}</div>
          <div className="mt-5 flex gap-2"><Button variant="secondary" className="flex-1 !rounded-full sm:flex-none" onClick={onPreview}>Preview</Button><Button variant="accent" className="flex-1 !rounded-full font-semibold shadow-glow sm:flex-none" onClick={onUse}>Use template</Button></div>
        </div>
      </article>
    </Tilt>
  );
}

// ---------------------------------------------------------------- full-screen preview

const DEVICES = { desktop: { w: 0, icon: Monitor, label: 'Desktop' }, tablet: { w: 820, icon: Tablet, label: 'Tablet' }, mobile: { w: 390, icon: Smartphone, label: 'Mobile' } } as const;
type Device = keyof typeof DEVICES;

export function TemplatePreview({ id, onClose, onUse, onAI }: { id: string; onClose: () => void; onUse: () => void; onAI: () => void }) {
  const site = useTemplateSite(id);
  const summary = useTemplateLibrary((s) => s.list?.find((x) => x.id === id));
  const [path, setPath] = useState('/');
  const [device, setDevice] = useState<Device>('desktop');
  const [info, setInfo] = useState(true);
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [onClose]);
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  const go = (p: string) => { const clean = p.split('#')[0] || '/'; setPath(clean.startsWith('/blog/') || site?.pages.some((x) => x.path === clean) ? clean : '/'); scroller.current?.scrollTo({ top: 0 }); };
  const dw = DEVICES[device].w;
  return (
    <div className="fixed inset-0 z-[120] flex flex-col bg-denim-950 text-white" role="dialog" aria-modal="true" aria-label={`${summary?.name ?? 'Template'} preview`} data-testid="template-preview">
      <div className="flex h-14 shrink-0 items-center gap-3 border-b border-white/10 px-3 sm:px-4">
        <button onClick={onClose} className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-denim-200 hover:bg-white/10 hover:text-white" aria-label="Close preview"><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Templates</span></button>
        <div className="min-w-0"><div className="truncate text-sm font-semibold">{summary?.name}</div><div className="hidden truncate text-[11px] text-denim-300 sm:block">{summary?.tagline}</div></div>
        {site && <Select className="!h-8 !w-auto max-w-[140px] !border-white/15 !bg-white/10 !text-xs !text-white" value={site.pages.some((p) => p.path === path) ? path : '/'} onChange={(e) => go(e.target.value)} aria-label="Page">{site.pages.map((p) => <option key={p.id} value={p.path} className="text-ink">{p.title}</option>)}</Select>}
        <div className="mx-auto hidden items-center gap-0.5 rounded-lg bg-white/10 p-0.5 md:flex" role="group" aria-label="Device">
          {(Object.keys(DEVICES) as Device[]).map((d) => { const I = DEVICES[d].icon; return <button key={d} onClick={() => setDevice(d)} aria-label={DEVICES[d].label} aria-pressed={device === d} className={cn('flex h-8 w-9 items-center justify-center rounded-md transition', device === d ? 'bg-white text-ink' : 'text-denim-200 hover:text-white')}><I className="h-4 w-4" /></button>; })}
        </div>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <button onClick={() => setInfo(!info)} className="hidden rounded-lg px-2.5 py-1.5 text-xs text-denim-200 hover:bg-white/10 lg:block">{info ? 'Hide details' : 'Details'}</button>
          <Button size="sm" variant="secondary" onClick={onAI} icon={<Sparkles className="h-4 w-4" />} className="hidden !border-white/20 !bg-white/10 !text-white sm:inline-flex">Customise with AI</Button>
          <Button size="sm" onClick={onUse}>Use this template</Button>
        </div>
      </div>
      <div className="flex min-h-0 flex-1">
        <div ref={scroller} className={cn('min-w-0 flex-1 overflow-y-auto', dw ? 'bg-denim-900 px-4 py-6' : 'bg-white')}>
          {!site ? <div className="flex h-full items-center justify-center"><Spinner /></div> : (
            <div className={cn('mx-auto bg-white text-left text-ink', dw && 'overflow-hidden rounded-[28px] shadow-2xl ring-8 ring-black/40')} style={{ maxWidth: dw || undefined }} data-device={device}>
              <SiteRenderer site={site} page={findPage(site, path)} editable={false} currentPath={path} onNavigate={go} onSubmitForm={async () => {}} onCheckout={async () => 'This is a template preview — checkout works on your published site.'} />
            </div>
          )}
        </div>
        {info && summary && (
          <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-white/10 bg-denim-900 p-5 text-sm lg:block">
            <TemplateBadges t={summary} />
            <h2 className="mt-3 t-display text-[30px] leading-tight">{summary.name}</h2>
            <p className="mt-2 text-denim-200">{summary.description}</p>
            <dl className="mt-5 space-y-4 text-xs">
              <div><dt className="mb-1.5 font-semibold uppercase tracking-wider text-ink-faint">Category</dt><dd>{summary.category}</dd></div>
              <div><dt className="mb-1.5 font-semibold uppercase tracking-wider text-ink-faint">Pages</dt><dd className="flex flex-wrap gap-1.5">{summary.pageTitles.map((p) => <span key={p} className="rounded-md bg-white/10 px-2 py-0.5">{p}</span>)}</dd></div>
              <div><dt className="mb-1.5 font-semibold uppercase tracking-wider text-ink-faint">Includes</dt><dd className="space-y-1">{summary.features.map((f) => <div key={f} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-kumquat" />{TEMPLATE_FEATURES[f]}</div>)}</dd></div>
              <div><dt className="mb-1.5 font-semibold uppercase tracking-wider text-ink-faint">Style</dt><dd>{summary.styles.join(' · ')}</dd></div>
              <div><dt className="mb-1.5 font-semibold uppercase tracking-wider text-ink-faint">Typography</dt><dd><span style={{ fontFamily: summary.theme.headingFont }} className="text-base">{summary.theme.headingFont}</span> / {summary.theme.bodyFont}</dd></div>
              <div><dt className="mb-1.5 font-semibold uppercase tracking-wider text-ink-faint">Colours</dt><dd className="flex gap-1.5">{[summary.theme.primary, summary.theme.accent, summary.theme.background, summary.theme.surface, summary.theme.text].map((c, i) => <span key={i} className="h-6 w-6 rounded-md ring-1 ring-white/20" style={{ background: c }} title={c} />)}</dd></div>
            </dl>
            <div className="mt-6 rounded-xl bg-white/5 p-3 text-xs text-denim-200">{summary.premium ? <>Premium template — free to build and edit. Publishing needs the Starter plan or higher.</> : <>Free template — build, edit and publish on any plan, including Free.</>}</div>
            <p className="mt-4 text-xs text-ink-faint">Everything is editable: text, images, sections, pages, colours and fonts. Sample content is replaced with yours.</p>
          </aside>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- marketplace

type Sort = 'featured' | 'popular' | 'newest' | 'name';
type Price = 'all' | 'free' | 'premium';

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return <button onClick={onClick} aria-pressed={on} className={cn('whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition', on ? 'bg-denim text-white dark:bg-salt dark:text-denim' : 'bg-white text-ink-soft ring-1 ring-line hover:text-ink dark:bg-denim-900 dark:text-denim-100 dark:ring-line-dark')}>{children}</button>;
}

export function filterTemplates(list: TemplateSummary[], f: { q: string; cat: string; styles: string[]; price: Price; feature: string; sort: Sort }) {
  const q = f.q.trim().toLowerCase();
  const words = q.split(/\s+/).filter(Boolean);
  const out = list.filter((t) => {
    if (f.cat !== 'All' && t.category !== f.cat) return false;
    if (f.price === 'free' && t.premium) return false;
    if (f.price === 'premium' && !t.premium) return false;
    if (f.styles.length && !f.styles.some((s) => t.styles.includes(s as any))) return false;
    if (f.feature && !t.features.includes(f.feature as TemplateFeature)) return false;
    if (words.length) {
      const hay = [t.name, t.tagline, t.description, t.category, ...t.industries, ...t.keywords, ...t.styles].join(' ').toLowerCase();
      return words.every((w) => hay.includes(w));
    }
    return true;
  });
  const by: Record<Sort, (a: TemplateSummary, b: TemplateSummary) => number> = {
    featured: (a, b) => Number(b.featured) - Number(a.featured) || b.popularity - a.popularity,
    popular: (a, b) => b.popularity - a.popularity,
    newest: (a, b) => b.addedAt.localeCompare(a.addedAt),
    name: (a, b) => a.name.localeCompare(b.name),
  };
  return out.sort(by[f.sort]);
}

export function TemplatesScreen({ templateId }: { templateId?: string }) {
  const nav = useNav();
  const { list, load } = useTemplateLibrary();
  const user = useSession((s) => s.user);
  useEffect(() => { load(); }, [load]);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const [styles, setStyles] = useState<string[]>([]);
  const [price, setPrice] = useState<Price>('all');
  const [feature, setFeature] = useState('');
  const [sort, setSort] = useState<Sort>('featured');
  const [showFilters, setShowFilters] = useState(false);
  const preview = templateId ?? null;
  const filtered = useMemo(() => (list ? filterTemplates(list, { q, cat, styles, price, feature, sort }) : []), [list, q, cat, styles, price, feature, sort]);
  const browsing = !q && cat === 'All' && !styles.length && price === 'all' && !feature;
  const counts = useMemo(() => Object.fromEntries(TEMPLATE_CATEGORIES.map((c) => [c, list?.filter((t) => t.category === c).length ?? 0])), [list]);
  const open = (id: string) => nav.navigate(`/templates/${id}`);
  const use = (id: string) => nav.navigate(`/new/${id}`);
  const ai = (id: string) => { try { sessionStorage.setItem('ewd:tpl-ai', id); } catch { /* ignore */ } nav.navigate(`/new/${id}`); };
  const reset = () => { setQ(''); setCat('All'); setStyles([]); setPrice('all'); setFeature(''); };
  const section = (title: string, sub: string, items: TemplateSummary[]) => items.length ? (
    <section className="mb-14">
      <div className="mb-5 flex items-end justify-between"><div><h2 className="text-xl font-semibold">{title}</h2><p className="text-sm text-ink-faint">{sub}</p></div></div>
      <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">{items.map((t) => <TemplateCard key={t.id} t={t} onPreview={() => open(t.id)} onUse={() => use(t.id)} />)}</div>
    </section>
  ) : null;

  return (
    <div className="lg-ambient min-h-screen text-ink">
      <MarketingNav />
      <section className="grain relative isolate overflow-hidden border-b border-line bg-white pb-12 pt-28 dark:border-white/[.06] dark:bg-stealth">
        <LightField />
        <Particles className="hidden opacity-60 dark:block" density={0.5} />
        <div className="relative mx-auto max-w-7xl px-5">
          <h1 className="max-w-3xl text-[38px] font-semibold leading-[1.08] tracking-[-.035em] text-ink sm:text-[52px]">Start with a design you love.</h1>
          <p className="mt-4 max-w-2xl text-lg text-ink-muted dark:text-denim-300">Every template is a complete, working website — real pages, bookings, stores and forms. Preview it, then make it yours in the editor or let AI adapt it to your business. {!user && 'No sign-up needed to start.'}</p>
          <div className="mt-8 flex max-w-2xl items-center gap-2 glass rounded-full p-1.5 shadow-metal transition focus-within:border-venom/50 focus-within:shadow-[0_0_0_4px_rgba(57,255,122,.12)]">
            <Search className="ml-3 h-5 w-5 shrink-0 text-ink-faint" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates — try “salon”, “dark”, “bookings” or “church”" className="h-11 w-full bg-transparent text-[15px] placeholder:text-ink-faint focus:outline-none" aria-label="Search templates" data-testid="template-search" />
            {q && <button onClick={() => setQ('')} className="rounded-lg p-2 text-ink-faint hover:text-ink" aria-label="Clear search"><X className="h-4 w-4" /></button>}
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-8 px-5 pb-24 pt-8 lg:grid-cols-[220px_1fr]">
        {/* Categories */}
        <nav className="hidden lg:block" aria-label="Template categories">
          <div className="sticky top-24 space-y-0.5 text-sm">
            <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Categories</div>
            {['All', ...TEMPLATE_CATEGORIES].map((c) => (
              <button key={c} onClick={() => setCat(c)} className={cn('flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-left transition', cat === c ? 'bg-white font-semibold text-ink shadow-soft dark:bg-denim-800 dark:text-white' : 'text-ink-muted hover:text-ink dark:text-denim-300 dark:hover:text-white')}>
                <span className="truncate">{c}</span><span className="text-xs text-ink-faint">{c === 'All' ? list?.length ?? '' : counts[c]}</span>
              </button>
            ))}
          </div>
        </nav>

        <div className="min-w-0">
          <div className="-mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-1 lg:hidden">{['All', ...TEMPLATE_CATEGORIES].map((c) => <Chip key={c} on={cat === c} onClick={() => setCat(c)}>{c}</Chip>)}</div>

          <div className="mb-6 flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg bg-white p-0.5 ring-1 ring-line dark:bg-denim-900 dark:ring-line-dark" role="group" aria-label="Price">
              {(['all', 'free', 'premium'] as Price[]).map((p) => <button key={p} onClick={() => setPrice(p)} aria-pressed={price === p} className={cn('rounded-md px-3 py-1 text-xs font-medium capitalize', price === p ? 'bg-denim text-white dark:bg-salt dark:text-denim' : 'text-ink-muted')}>{p === 'all' ? 'All' : p}</button>)}
            </div>
            <button onClick={() => setShowFilters(!showFilters)} className={cn('inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ring-1 ring-line dark:ring-line-dark', showFilters || styles.length || feature ? 'bg-kumquat-50 text-kumquat-700 dark:bg-kumquat/10' : 'bg-white text-ink-soft dark:bg-denim-900 dark:text-denim-100')} aria-expanded={showFilters}><SlidersHorizontal className="h-3.5 w-3.5" />Style & features{styles.length + (feature ? 1 : 0) ? ` (${styles.length + (feature ? 1 : 0)})` : ''}</button>
            <div className="ml-auto flex items-center gap-2 text-xs text-ink-faint">
              <span>{filtered.length} result{filtered.length === 1 ? '' : 's'}</span>
              <Select className="!h-8 !w-auto !text-xs" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort"><option value="featured">Featured</option><option value="popular">Most popular</option><option value="newest">Recently added</option><option value="name">A–Z</option></Select>
            </div>
          </div>
          {showFilters && (
            <div className="mb-6 space-y-3 rounded-2xl bg-white p-4 shadow-soft dark:bg-denim-900" data-testid="template-filters">
              <div><div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Style</div><div className="flex flex-wrap gap-2">{TEMPLATE_STYLES.map((s) => <Chip key={s} on={styles.includes(s)} onClick={() => setStyles(styles.includes(s) ? styles.filter((x) => x !== s) : [...styles, s])}>{s}</Chip>)}</div></div>
              <div><div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Includes</div><div className="flex flex-wrap gap-2">{(Object.keys(TEMPLATE_FEATURES) as TemplateFeature[]).map((f) => <Chip key={f} on={feature === f} onClick={() => setFeature(feature === f ? '' : f)}>{TEMPLATE_FEATURES[f]}</Chip>)}</div></div>
            </div>
          )}

          {!list ? <div className="flex justify-center py-24"><Spinner /></div> : browsing && sort === 'featured' ? (
            <>
              {list.some((t) => isFlagship(t.id)) && (
                <section className="mb-16">
                  <div className="mb-5"><div className="t-eyebrow text-venom-ink">Signature collection</div><h2 className="mt-1 text-2xl font-semibold tracking-[-.02em]">Agency-grade, ready to launch</h2><p className="text-sm text-ink-faint">Complete multi-page websites with real photography, art direction and working bookings, stores and forms.</p></div>
                  <div className="grid gap-6 lg:grid-cols-2" data-testid="signature-grid">{list.filter((t) => isFlagship(t.id)).sort((a, b) => b.popularity - a.popularity).map((t) => <SignatureCard key={t.id} t={t} onPreview={() => open(t.id)} onUse={() => use(t.id)} />)}</div>
                </section>
              )}
              {section('Featured', 'Hand-picked by our design team.', list.filter((t) => t.featured && !isFlagship(t.id)).sort((a, b) => b.popularity - a.popularity).slice(0, 6))}
              {section('Popular right now', 'The templates people are building with most.', [...list].sort((a, b) => b.popularity - a.popularity).filter((t) => !t.featured).slice(0, 6))}
              {section('Recently added', 'Fresh designs, added to the library every month.', [...list].sort((a, b) => b.addedAt.localeCompare(a.addedAt)).slice(0, 6))}
              <section><div className="mb-5"><h2 className="text-xl font-semibold">All templates</h2><p className="text-sm text-ink-faint">Browse the full library.</p></div>
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" data-testid="template-grid">{filtered.map((t) => <TemplateCard key={t.id} t={t} onPreview={() => open(t.id)} onUse={() => use(t.id)} />)}</div>
              </section>
            </>
          ) : filtered.length ? (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3" data-testid="template-grid">{filtered.map((t) => <TemplateCard key={t.id} t={t} onPreview={() => open(t.id)} onUse={() => use(t.id)} />)}</div>
          ) : (
            <div className="rounded-2xl bg-white p-12 text-center shadow-soft dark:bg-denim-900">
              <p className="font-semibold">No templates match those filters.</p>
              <p className="mt-1 text-sm text-ink-faint">Try a broader search — or describe your business and let AI design one for you.</p>
              <div className="mt-5 flex justify-center gap-2"><Button variant="secondary" onClick={reset}>Clear filters</Button><Link href="/new"><Button icon={<Sparkles className="h-4 w-4" />}>Generate with AI</Button></Link></div>
            </div>
          )}
        </div>
      </div>
      {preview && <TemplatePreview id={preview} onClose={() => nav.navigate('/templates')} onUse={() => use(preview)} onAI={() => ai(preview)} />}
      <MarketingFooter />
    </div>
  );
}

// ---------------------------------------------------------------- compact picker (new-site flow)

export function TemplatePicker({ selected, onSelect, onPreview }: { selected: string | null; onSelect: (id: string) => void; onPreview: (id: string) => void }) {
  const { list, load } = useTemplateLibrary();
  useEffect(() => { load(); }, [load]);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('All');
  const items = useMemo(() => (list ? filterTemplates(list, { q, cat, styles: [], price: 'all', feature: '', sort: 'featured' }) : []), [list, q, cat]);
  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[200px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates" className="pl-9" aria-label="Search templates" /></div>
        <Select className="!w-auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">{['All', ...TEMPLATE_CATEGORIES].map((c) => <option key={c}>{c}</option>)}</Select>
      </div>
      {!list ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <div className="grid max-h-[70vh] gap-4 overflow-y-auto pr-1 sm:grid-cols-2" data-testid="template-picker">
          {items.map((t) => (
            <div key={t.id} className={cn('overflow-hidden rounded-2xl border-2 bg-white text-left transition dark:bg-denim-900', selected === t.id ? 'border-denim-900 ring-1 ring-denim-900 dark:border-salt dark:ring-salt' : 'border-transparent shadow-soft hover:border-line-strong')}>
              <Clickable onClick={() => onSelect(t.id)} label={`Choose ${t.name}`} pick={t.id}><div className="relative"><TemplateThumb id={t.id} ratio={0.62} /><TemplateBadges t={t} className="absolute left-2 top-2" /></div></Clickable>
              <div className="flex items-center justify-between gap-2 p-3">
                <button onClick={() => onSelect(t.id)} className="min-w-0 text-left"><div className="truncate text-sm font-semibold">{t.name}</div><div className="truncate text-xs text-ink-faint">{t.category}</div></button>
                <div className="flex shrink-0 items-center gap-1"><button onClick={() => onPreview(t.id)} className="rounded-md px-2 py-1 text-xs text-ink-muted hover:bg-salt hover:text-ink dark:hover:bg-denim-800">Preview</button>{selected === t.id && <span className="flex h-6 w-6 items-center justify-center rounded-full bg-kumquat text-stealth"><Check className="h-3.5 w-3.5" /></span>}</div>
              </div>
            </div>
          ))}
          {!items.length && <p className="col-span-full py-10 text-center text-sm text-ink-faint">No templates found.</p>}
        </div>
      )}
    </div>
  );
}
