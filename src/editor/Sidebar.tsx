'use client';
import { useShallow } from 'zustand/react/shallow';
import { FONT_NAMES } from '@/core/fonts';
import { useDraggable } from '@dnd-kit/core';
import { Copy, Eye, EyeOff, FileText, Home, Layers, LayoutGrid, Package, Palette, Plus, Puzzle, Settings, ShoppingBag, Trash2, Image as ImageIcon, Search } from 'lucide-react';
import { memo, useEffect, useState } from 'react';
import { BLOCKS, BLOCK_ORDER } from '@/core/blocks';
import { slugify } from '@/core/factory';
import { art } from '@/core/images';
import { PLANS, limitsFor } from '@/core/plans';
import { uid } from '@/core/blocks';
import type { BlockType, ReusableComponent, SiteTheme } from '@/core/types';
import { repo } from '@/data';
import { env } from '@/lib/env';
import { useSession } from '@/ui/brand';
import { Badge, Button, IconButton, Input, Label, Select, Textarea, Toggle, cn, confirmDialog, promptDialog, toast } from '@/ui/kit';
import { MediaGrid } from './MediaPicker';
import { LIBRARY } from './library';
import { biz, withBiz } from '@/core/biz/defaults';
import { Link } from '@/lib/nav';
import { ShieldCheck } from 'lucide-react';
import { usePicker } from './Inspector';
import { currentPage, useEditor } from './store';

export type PanelId = 'add' | 'layers' | 'pages' | 'theme' | 'media' | 'blog' | 'store' | 'components' | 'check' | 'settings';

export const PANELS: { id: PanelId; label: string; icon: typeof Plus }[] = [
  { id: 'add', label: 'Add', icon: Plus },
  { id: 'layers', label: 'Layers', icon: Layers },
  { id: 'pages', label: 'Pages', icon: FileText },
  { id: 'theme', label: 'Theme', icon: Palette },
  { id: 'media', label: 'Media', icon: ImageIcon },
  { id: 'blog', label: 'Blog', icon: LayoutGrid },
  { id: 'store', label: 'Store', icon: ShoppingBag },
  { id: 'components', label: 'Saved', icon: Puzzle },
  { id: 'check', label: 'Audit', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

function PanelHead({ title, desc, action }: { title: string; desc?: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-2 border-b border-line px-4 py-3.5 dark:border-line-dark">
      <div><h3 className="text-[14px] font-semibold tracking-tight text-ink dark:text-white">{title}</h3>{desc && <p className="text-xs text-ink-faint">{desc}</p>}</div>
      {action}
    </div>
  );
}

// ---------- Add ----------
const MINI: Partial<Record<BlockType, string>> = {
  navbar: 'M2 4h6M14 4h2M18 4h2M22 4h2', hero: 'M2 5h12M2 8h9M2 12h5M16 3h8v10h-8z', features: 'M2 4h6v6H2zM10 4h6v6h-6zM18 4h6v6h-6z',
  about: 'M2 3h10v10H2zM14 5h10M14 8h8M14 11h6', gallery: 'M2 3h6v5H2zM10 3h6v5h-6zM18 3h6v5h-6zM2 10h6v4H2zM10 10h6v4h-6zM18 10h6v4h-6z',
  testimonials: 'M2 4h10v8H2zM14 4h10v8H14z', pricing: 'M2 3h6v10H2zM10 2h6v12h-6zM18 3h6v10h-6z', cta: 'M5 5h16M8 8h10M10 11h6', contact: 'M2 4h9M2 7h7M14 3h10v3H14zM14 8h10v5H14z',
  footer: 'M2 4h7M14 4h3M20 4h3M2 7h5M14 7h3M20 7h3M2 12h22', stats: 'M3 6h3M10 6h3M17 6h3M3 10h4M10 10h4M17 10h4', faq: 'M2 4h22M2 8h22M2 12h22',
  team: 'M4 4h4v4H4zM11 4h4v4h-4zM18 4h4v4h-4zM4 10h4M11 10h4M18 10h4', text: 'M2 4h14M2 8h22M2 11h20', image: 'M3 3h20v10H3z', video: 'M3 3h20v10H3zM11 6l4 2-4 2z',
  blog: 'M2 3h6v5H2zM10 3h6v5h-6zM18 3h6v5h-6zM2 11h5M10 11h5M18 11h5', products: 'M3 3h5v6H3zM11 3h5v6h-5zM19 3h5v6h-5zM3 11h4M11 11h4M19 11h4', logos: 'M2 8h4M8 8h4M14 8h4M20 8h4', custom: 'M8 4L3 8l5 4M18 4l5 4-5 4',
};

function LibItem({ type }: { type: BlockType }) {
  const insertBlock = useEditor((s) => s.insertBlock);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `lib:${type}`, data: { type } });
  const def = BLOCKS[type];
  return (
    <button
      ref={setNodeRef} {...listeners} {...attributes}
      onClick={() => insertBlock(type)}
      className={cn('group flex flex-col items-start rounded-lg border border-line bg-white p-2.5 text-left transition hover:border-line-strong hover:shadow-soft dark:border-line-dark-strong dark:bg-denim-800', isDragging && 'opacity-40')}
    >
      <svg viewBox="0 0 26 16" className="mb-2 h-10 w-full rounded-md bg-salt p-1.5 text-ink-faint group-hover:text-ink-soft dark:bg-denim-900" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"><path d={MINI[type] ?? 'M2 8h22'} /></svg>
      <span className="text-[13px] font-medium text-ink dark:text-salt">{def.label}</span>
      <span className="text-[11px] leading-tight text-ink-faint">{def.description}</span>
    </button>
  );
}

function DesignsTab() {
  const insertBlock = useEditor((s) => s.insertBlock);
  const groups = Array.from(new Set(LIBRARY.map((x) => x.group)));
  return (
    <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
      {groups.map((g) => (
        <div key={g}>
          <div className="t-label mb-2 px-1">{g}</div>
          <div className="grid grid-cols-2 gap-2">
            {LIBRARY.filter((x) => x.group === g).map((x) => (
              <button key={x.id} onClick={() => insertBlock(x.build())} className="group overflow-hidden rounded-lg border border-line bg-white text-left transition hover:border-line-strong hover:shadow-soft dark:border-line-dark-strong dark:bg-denim-800">
                <div className="h-14 w-full" style={{ background: x.preview }} />
                <div className="px-2.5 py-2 text-[12px] font-medium text-ink dark:text-salt">{x.name}</div>
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function AddPanel() {
  const [tab, setTab] = useState<'sections' | 'designs'>('sections');
  return (
    <>
      <PanelHead title="Add section" desc="Click to add, or drag onto the page." />
      <div className="px-3 pt-3"><div className="flex rounded-lg bg-salt p-0.5 dark:bg-denim-800">{(['sections', 'designs'] as const).map((k) => <button key={k} onClick={() => setTab(k)} className={cn('flex-1 rounded-md py-1.5 text-xs font-medium capitalize', tab === k ? 'bg-white shadow-sm dark:bg-denim-600' : 'text-ink-muted')}>{k === 'designs' ? 'Design library' : 'Blank sections'}</button>)}</div></div>
      {tab === 'sections' ? <SectionsTab /> : <div className="mt-3 flex min-h-0 flex-1 flex-col"><DesignsTab /></div>}
    </>
  );
}

function SectionsTab() {
  const [q, setQ] = useState('');
  const cats = Array.from(new Set(BLOCK_ORDER.map((t) => BLOCKS[t].category)));
  const match = (t: BlockType) => !q || (BLOCKS[t].label + BLOCKS[t].description).toLowerCase().includes(q.toLowerCase());
  return (
    <>
      <div className="p-3"><div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-denim-300" /><Input className="h-9 pl-8" placeholder="Search sections" value={q} onChange={(e) => setQ(e.target.value)} /></div></div>
      <div className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
        {cats.map((c) => {
          const items = BLOCK_ORDER.filter((t) => BLOCKS[t].category === c && match(t));
          if (!items.length) return null;
          return <div key={c}><div className="t-label mb-2 px-1">{c}</div><div className="grid grid-cols-2 gap-2">{items.map((t) => <LibItem key={t} type={t} />)}</div></div>;
        })}
      </div>
    </>
  );
}

// ---------- Layers ----------
function LayersPanel() {
  const page = useEditor(currentPage)!;
  const { selectedId, select, patchStyle, removeBlock, moveBlock } = useEditor(useShallow((s) => ({ selectedId: s.selectedId, select: s.select, patchStyle: s.patchStyle, removeBlock: s.removeBlock, moveBlock: s.moveBlock })));
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  return (
    <>
      <PanelHead title="Layers" desc={`${page.blocks.length} sections on “${page.title}”`} />
      <div className="flex-1 space-y-1 overflow-y-auto p-3">
        {page.blocks.map((b, i) => (
          <div
            key={b.id}
            draggable
            onDragStart={() => setDragIdx(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => { if (dragIdx !== null) moveBlock(dragIdx, i); setDragIdx(null); }}
            onClick={() => select(b.id)}
            className={cn('group flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-sm transition', selectedId === b.id ? 'border-denim-900 bg-white shadow-soft dark:border-salt dark:bg-denim-800' : 'border-transparent hover:bg-salt dark:hover:bg-denim-800', b.style.hidden && 'opacity-50')}
          >
            <span className="w-5 text-xs text-denim-300">{i + 1}</span>
            <span className="flex-1 truncate font-medium text-ink dark:text-salt">{BLOCKS[b.type].label}<span className="ml-1.5 font-normal text-ink-faint">{String(b.props.title ?? b.props.brand ?? '').slice(0, 24)}</span></span>
            <IconButton label={b.style.hidden ? 'Show' : 'Hide'} className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={(e) => { e.stopPropagation(); patchStyle(b.id, { hidden: !b.style.hidden }); }}>{b.style.hidden ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</IconButton>
            <IconButton label="Delete" className="h-6 w-6 opacity-0 hover:!text-red-600 group-hover:opacity-100" onClick={(e) => { e.stopPropagation(); removeBlock(b.id); }}><Trash2 className="h-3.5 w-3.5" /></IconButton>
          </div>
        ))}
        <p className="px-2 pt-2 text-xs text-ink-faint">Drag rows to reorder.</p>
      </div>
    </>
  );
}

// ---------- Pages ----------
function PagesPanel() {
  const site = useEditor((s) => s.site)!;
  const { pageId, setPage, addPage, patchPage, removePage, duplicatePage } = useEditor(useShallow((s) => ({ pageId: s.pageId, setPage: s.setPage, addPage: s.addPage, patchPage: s.patchPage, removePage: s.removePage, duplicatePage: s.duplicatePage })));
  const user = useSession((s) => s.user);
  const page = site.pages.find((p) => p.id === pageId)!;
  const limit = limitsFor(user).pagesPerSite;
  const add = async () => {
    if (site.pages.length >= limit) return toast.error(user?.isGuest || user?.plan === 'free' ? `Free websites can have ${limit} pages. Remove one, or upgrade to Starter for ${PLANS.starter.limits.pagesPerSite} pages per site.` : `Your plan allows ${limit} pages per site. Upgrade for more.`);
    const t = await promptDialog({ title: 'New page', label: 'Page name', initial: '', confirmLabel: 'Create page' });
    if (t) addPage(t);
  };
  return (
    <>
      <PanelHead title="Pages" desc={`${site.pages.length} of ${limit} pages`} action={<Button size="xs" icon={<Plus className="h-3.5 w-3.5" />} onClick={add}>Page</Button>} />
      <div className="space-y-1 p-3">
        {site.pages.map((p) => (
          <div key={p.id} onClick={() => setPage(p.id)} className={cn('group flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm', p.id === pageId ? 'bg-denim text-white dark:bg-salt dark:text-denim-900' : 'hover:bg-salt dark:hover:bg-denim-800')}>
            {p.path === '/' ? <Home className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5 opacity-60" />}
            <span className="flex-1 truncate font-medium">{p.title}</span>
            <span className="text-xs opacity-60">{p.path}</span>
            <IconButton label="Duplicate page" className="h-6 w-6 opacity-0 group-hover:opacity-100" onClick={(e) => { e.stopPropagation(); duplicatePage(p.id); }}><Copy className="h-3 w-3" /></IconButton>
          </div>
        ))}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto border-t border-line p-4 dark:border-line-dark">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Page settings</div>
        <div><Label>Page name</Label><Input className="h-9" value={page.title} onChange={(e) => patchPage(page.id, { title: e.target.value })} /></div>
        <div><Label hint="URL">Path</Label><Input className="h-9" value={page.path} disabled={page.path === '/'} onChange={(e) => patchPage(page.id, { path: '/' + slugify(e.target.value.replace(/^\//, '')) })} /></div>
        <div className="pt-2 text-[11px] font-semibold uppercase tracking-wider text-ink-faint">SEO</div>
        <div><Label hint={`${page.seo.title.length}/60`}>Search title</Label><Input className="h-9" value={page.seo.title} onChange={(e) => patchPage(page.id, { seo: { ...page.seo, title: e.target.value } })} /></div>
        <div><Label hint={`${page.seo.description.length}/158`}>Meta description</Label><Textarea rows={3} value={page.seo.description} onChange={(e) => patchPage(page.id, { seo: { ...page.seo, description: e.target.value } })} /></div>
        <div><Label>Who can see this page</Label><Select className="h-9" value={page.access ?? 'public'} disabled={page.path === '/'} onChange={(e) => patchPage(page.id, { access: e.target.value as any })}><option value="public">Everyone</option><option value="members">Members only (sign-in required)</option></Select>{page.access === 'members' && !biz(site).members.enabled && <p className="mt-1 text-xs text-amber-600">Turn on member accounts in Business hub → Members so visitors can sign up.</p>}</div>
        <div className="flex items-center justify-between"><Label>Hide from search engines</Label><Toggle checked={!!page.seo.noindex} onChange={(v) => patchPage(page.id, { seo: { ...page.seo, noindex: v } })} /></div>
        <div className="rounded-lg border border-line p-3 dark:border-line-dark-strong">
          <div className="text-[11px] text-ink-faint">Google preview</div>
          <div className="mt-1 truncate text-[15px] text-[#1a0dab] dark:text-sky-300">{page.seo.title || page.title}</div>
          <div className="truncate text-xs text-emerald-700">{site.customDomain?.domain ?? `${site.slug}.${env.rootDomain}`}{page.path === '/' ? '' : page.path}</div>
          <div className="line-clamp-2 text-xs text-ink-muted">{page.seo.description || 'Add a meta description to control how this page appears in search results.'}</div>
        </div>
        <ImageSEO />
        {page.path !== '/' && <Button variant="ghost" size="sm" className="!text-red-600" icon={<Trash2 className="h-3.5 w-3.5" />} onClick={async () => { if (await confirmDialog({ title: `Delete “${page.title}”?`, body: 'You can restore it from version history.', confirmLabel: 'Delete page', danger: true })) removePage(page.id); }}>Delete page</Button>}
      </div>
    </>
  );
}

function ImageSEO() {
  const page = useEditor(currentPage)!;
  const missing = page.blocks.filter((b) => b.type === 'image' && !b.props.alt).length;
  const hasH1 = page.blocks.some((b) => b.type === 'hero');
  const checks = [
    { ok: page.seo.title.length > 10 && page.seo.title.length <= 60, label: 'Title is 10–60 characters' },
    { ok: page.seo.description.length >= 50 && page.seo.description.length <= 158, label: 'Description is 50–158 characters' },
    { ok: hasH1, label: 'Page has a main headline (H1)' },
    { ok: missing === 0, label: missing ? `${missing} image${missing > 1 ? 's' : ''} missing alt text` : 'Images have alt text' },
  ];
  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);
  return (
    <div className="rounded-lg bg-salt p-3 dark:bg-denim-800">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold"><span>SEO checklist</span><Badge tone={score === 100 ? 'success' : score >= 50 ? 'warning' : 'danger'}>{score}%</Badge></div>
      <ul className="space-y-1 text-xs">{checks.map((c) => <li key={c.label} className="flex gap-1.5"><span className={c.ok ? 'text-emerald-600' : 'text-amber-600'}>{c.ok ? '✓' : '!'}</span>{c.label}</li>)}</ul>
    </div>
  );
}

// ---------- Theme ----------
const PALETTES: { name: string; t: Partial<SiteTheme> }[] = [
  { name: 'EWD Signature', t: { primary: '#1E3A5F', accent: '#F7882F', background: '#FFFFFF', surface: '#F5F2EC', text: '#16202C' } },
  { name: 'Midnight', t: { primary: '#1E3A5F', accent: '#F7882F', background: '#0E1622', surface: '#162233', text: '#EEF2F7' } },
  { name: 'Terracotta', t: { primary: '#3B2A20', accent: '#D9822B', background: '#FFFDF9', surface: '#F6EFE6', text: '#2A1F18' } },
  { name: 'Forest', t: { primary: '#1F3B2D', accent: '#D98E04', background: '#FFFFFF', surface: '#EEF2EA', text: '#1A2620' } },
  { name: 'Blush', t: { primary: '#4A2C3A', accent: '#E08E79', background: '#FFFFFF', surface: '#FBF3EF', text: '#2E1E25' } },
  { name: 'Mono', t: { primary: '#111111', accent: '#F7882F', background: '#FFFFFF', surface: '#F3F3F1', text: '#111111' } },
];
const FONTS = FONT_NAMES;

function ThemePanel() {
  const theme = useEditor((s) => s.site!.theme);
  const setTheme = useEditor((s) => s.setTheme);
  const color = (k: keyof SiteTheme, label: string) => (
    <label className="flex items-center justify-between gap-2 rounded-lg px-1 py-1 text-sm hover:bg-salt dark:hover:bg-denim-800">
      <span className="text-ink-soft dark:text-denim-100">{label}</span>
      <span className="flex items-center gap-2">
        <span className="font-mono text-xs uppercase text-ink-faint">{theme[k]}</span>
        <input type="color" value={theme[k] as string} onChange={(e) => setTheme({ [k]: e.target.value })} className="h-7 w-7 cursor-pointer rounded-md border border-line bg-transparent p-0" />
      </span>
    </label>
  );
  return (
    <>
      <PanelHead title="Theme" desc="Colours and type apply across every page." />
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <div>
          <Label>Palettes</Label>
          <div className="grid grid-cols-2 gap-2">
            {PALETTES.map((p) => (
              <button key={p.name} onClick={() => setTheme(p.t)} className="rounded-lg border border-line p-2 text-left transition hover:border-line-strong dark:border-line-dark-strong">
                <div className="flex h-6 overflow-hidden rounded">{[p.t.background, p.t.surface, p.t.primary, p.t.accent].map((c, i) => <span key={i} className="flex-1" style={{ background: c }} />)}</div>
                <span className="mt-1 block text-xs font-medium">{p.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-0.5">{color('primary', 'Primary')}{color('accent', 'Accent / buttons')}{color('background', 'Background')}{color('surface', 'Surface')}{color('text', 'Text')}</div>
        <div><Label>Heading font</Label><Select className="h-9" value={theme.headingFont} onChange={(e) => setTheme({ headingFont: e.target.value })}>{FONTS.map((f) => <option key={f}>{f}</option>)}</Select></div>
        <div><Label>Body font</Label><Select className="h-9" value={theme.bodyFont} onChange={(e) => setTheme({ bodyFont: e.target.value })}>{FONTS.map((f) => <option key={f}>{f}</option>)}</Select></div>
        <div>
          <Label>Corner style</Label>
          <div className="grid grid-cols-5 gap-1.5">{(['none', 'sm', 'md', 'lg', 'full'] as const).map((r) => <button key={r} onClick={() => setTheme({ radius: r })} className={cn('flex h-10 items-center justify-center border-2 text-[10px]', theme.radius === r ? 'border-denim-900 ring-1 ring-denim-900 dark:border-salt dark:ring-salt' : 'border-line dark:border-line-dark-strong')} style={{ borderRadius: { none: 0, sm: 4, md: 8, lg: 14, full: 20 }[r] }}>{r}</button>)}</div>
        </div>
        <GlobalStylesSection />
      </div>
    </>
  );
}

function GlobalStylesSection() {
  const site = useEditor((s) => s.site)!;
  const patchSite = useEditor((s) => s.patchSite);
  const user = useSession((s) => s.user);
  const canCode = PLANS[user?.plan ?? 'free'].customCode;
  const g = biz(site).globalStyles;
  const set = (patch: Partial<typeof g>) => patchSite(withBiz(site, { globalStyles: { ...g, ...patch } }), 'Global styles');
  const slider = (k: 'headingScale' | 'bodyScale' | 'sectionSpacing', label: string, min: number, max: number) => (
    <div><Label hint={`${Math.round(g[k] * 100)}%`}>{label}</Label><input type="range" min={min} max={max} step={0.01} value={g[k]} onChange={(e) => set({ [k]: Number(e.target.value) } as any)} className="w-full accent-kumquat" /></div>
  );
  return (
    <div className="space-y-4 border-t border-line pt-4 dark:border-line-dark">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Global styles</div>
      {slider('headingScale', 'Heading size', 0.8, 1.3)}
      {slider('bodyScale', 'Body text size', 0.9, 1.2)}
      {slider('sectionSpacing', 'Section spacing', 0.7, 1.4)}
      <div><Label>Button style</Label><div className="grid grid-cols-4 gap-1.5">{(['solid', 'outline', 'pill', 'sharp'] as const).map((b) => <button key={b} onClick={() => set({ buttonStyle: b })} className={cn('h-8 border-2 text-[11px] capitalize', g.buttonStyle === b ? 'border-denim-900 ring-1 ring-denim-900 dark:border-salt dark:ring-salt' : 'border-line dark:border-line-dark-strong', b === 'pill' ? 'rounded-full' : b === 'sharp' ? 'rounded-none' : 'rounded-md')}>{b}</button>)}</div></div>
      <div className="flex items-center justify-between"><Label>Scroll animations</Label><Toggle checked={g.animations} onChange={(v) => set({ animations: v })} /></div>
      <div className="space-y-2 border-t border-line pt-4 dark:border-line-dark">
        <div className="flex items-center gap-2"><span className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Custom CSS & JavaScript</span>{!canCode && <Badge tone="accent">Pro</Badge>}</div>
        <Label hint="scoped to your site">CSS</Label>
        <Textarea rows={5} disabled={!canCode} spellCheck={false} className="font-mono text-xs" placeholder=".my-section h2 { letter-spacing: .1em }" value={g.customCss} onChange={(e) => set({ customCss: e.target.value })} />
        <Label hint="live site only">JavaScript</Label>
        <Textarea rows={4} disabled={!canCode} spellCheck={false} className="font-mono text-xs" placeholder="// runs on your published site after load" value={g.customJs} onChange={(e) => set({ customJs: e.target.value })} />
        <p className="text-xs text-ink-faint">{canCode ? 'CSS previews instantly. JavaScript runs only on the published site, isolated in try/catch; it is stripped automatically if your plan changes.' : 'Upgrade to Pro to add custom CSS and JavaScript.'}</p>
      </div>
    </div>
  );
}

// ---------- Audit (accessibility + SEO) ----------
function hexLum(hex: string) { const n = hex.replace('#', ''); const f = n.length === 3 ? n.split('').map((c) => c + c).join('') : n; const [r, g, b] = [0, 2, 4].map((i) => { const c = parseInt(f.slice(i, i + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
const contrast = (a: string, b: string) => { const [x, y] = [hexLum(a), hexLum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };

function CheckPanel() {
  const site = useEditor((s) => s.site)!;
  const { select, setPage, patchProps, patchPage } = useEditor(useShallow((s) => ({ select: s.select, setPage: s.setPage, patchProps: s.patchProps, patchPage: s.patchPage })));
  const issues: { level: 'error' | 'warn'; text: string; fix?: () => void; go?: () => void }[] = [];
  const t = site.theme;
  const c1 = contrast(t.text, t.background), c2 = contrast('#FFFFFF', t.accent), c3 = contrast(t.text, t.surface);
  if (c1 < 4.5) issues.push({ level: 'error', text: `Body text contrast is ${c1.toFixed(1)}:1 (needs 4.5:1).` });
  if (c3 < 4.5) issues.push({ level: 'warn', text: `Text on muted sections is ${c3.toFixed(1)}:1.` });
  if (c2 < 3) issues.push({ level: 'warn', text: `White button text on your accent colour is ${c2.toFixed(1)}:1 — consider a darker accent.` });
  for (const p of site.pages) {
    const go = (id?: string) => () => { setPage(p.id); if (id) select(id); };
    if (!p.seo.description) issues.push({ level: 'warn', text: `“${p.title}” has no meta description.`, go: go(), fix: () => patchPage(p.id, { seo: { ...p.seo, description: (p.blocks.find((b) => b.props.subtitle)?.props.subtitle ?? site.description).slice(0, 155) } }) });
    if (p.seo.title.length > 60) issues.push({ level: 'warn', text: `“${p.title}” search title is longer than 60 characters.`, go: go() });
    const h1s = p.blocks.filter((b) => b.type === 'hero').length;
    if (h1s === 0) issues.push({ level: 'warn', text: `“${p.title}” has no main headline (H1).`, go: go() });
    if (h1s > 1) issues.push({ level: 'warn', text: `“${p.title}” has ${h1s} hero headlines — use one H1 per page.`, go: go() });
    for (const b of p.blocks) {
      if (b.type === 'image' && !b.props.alt) issues.push({ level: 'error', text: `An image on “${p.title}” has no alt text.`, go: go(b.id), fix: () => patchProps(b.id, { alt: b.props.caption || `${site.name} — ${p.title}` }) });
      if ((b.type === 'hero' || b.type === 'cta') && b.style.bgImage && (b.style.overlay ?? 0.45) < 0.3) issues.push({ level: 'warn', text: `Text over an image on “${p.title}” may be hard to read — increase the overlay.`, go: go(b.id) });
      for (const l of [...(b.props.links ?? []), ...(b.props.socials ?? [])]) if (/^(click here|here|read more|link)$/i.test(l.label ?? '')) issues.push({ level: 'warn', text: `Vague link text “${l.label}” on “${p.title}”.`, go: go(b.id) });
      if (b.type === 'video' && b.props.url && !b.props.title) issues.push({ level: 'warn', text: `A video on “${p.title}” has no title for screen readers.`, go: go(b.id) });
    }
  }
  if (!site.settings.favicon) issues.push({ level: 'warn', text: 'No favicon set (Settings).' });
  const score = Math.max(0, 100 - issues.reduce((n, i) => n + (i.level === 'error' ? 12 : 4), 0));
  return (
    <>
      <PanelHead title="Accessibility & SEO audit" desc="Live checks across every page." />
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <div className="flex items-center gap-3 rounded-xl bg-salt p-4 dark:bg-denim-800">
          <div className={cn('flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold text-white', score >= 85 ? 'bg-emerald-500' : score >= 60 ? 'bg-amber-500' : 'bg-red-500')}>{score}</div>
          <div className="text-sm"><b>{issues.length ? `${issues.length} thing${issues.length > 1 ? 's' : ''} to improve` : 'Looking great!'}</b><div className="text-xs text-ink-faint">Contrast {c1.toFixed(1)}:1 · {site.pages.length} pages checked</div></div>
        </div>
        {issues.map((i, n) => (
          <div key={n} className="rounded-lg border border-line p-3 text-sm dark:border-line-dark-strong">
            <div className="flex gap-2"><span className={i.level === 'error' ? 'text-red-600' : 'text-amber-600'}>{i.level === 'error' ? '●' : '▲'}</span><span className="flex-1">{i.text}</span></div>
            {(i.fix || i.go) && <div className="mt-2 flex gap-2 pl-5">{i.go && <button className="text-xs font-medium text-ink-muted hover:underline" onClick={i.go}>Show me</button>}{i.fix && <button className="text-xs font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white" onClick={i.fix}>Fix automatically</button>}</div>}
          </div>
        ))}
      </div>
    </>
  );
}

// ---------- Blog ----------
function BlogPanel() {
  const site = useEditor((s) => s.site)!;
  const patchSite = useEditor((s) => s.patchSite);
  const openPicker = usePicker((s) => s.open);
  const [editing, setEditing] = useState<string | null>(null);
  const posts = site.collections.posts;
  const set = (list: typeof posts) => patchSite({ collections: { ...site.collections, posts: list } }, 'Edit blog');
  const post = posts.find((p) => p.id === editing);
  if (post) {
    const up = (patch: Partial<typeof post>) => set(posts.map((p) => (p.id === post.id ? { ...p, ...patch } : p)));
    return (
      <>
        <PanelHead title="Edit post" action={<Button size="xs" variant="secondary" onClick={() => setEditing(null)}>Done</Button>} />
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <div><Label>Title</Label><Input className="h-9" value={post.title} onChange={(e) => up({ title: e.target.value, slug: slugify(e.target.value) })} /></div>
          <div><Label>Cover</Label><button onClick={() => openPicker((url) => up({ cover: url }))} className="block w-full overflow-hidden rounded-lg border border-line"><img src={post.cover} alt="" className="aspect-video w-full object-cover" /></button></div>
          <div><Label>Excerpt</Label><Textarea rows={2} value={post.excerpt} onChange={(e) => up({ excerpt: e.target.value })} /></div>
          <div><Label>Content</Label><Textarea rows={12} value={post.content} onChange={(e) => up({ content: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Category</Label><Input className="h-9" list="ewd-post-cats" value={post.category ?? ''} onChange={(e) => up({ category: e.target.value })} /><datalist id="ewd-post-cats">{Array.from(new Set(posts.map((p) => p.category).filter(Boolean))).map((c) => <option key={c} value={c} />)}</datalist></div>
            <div><Label hint="comma separated">Tags</Label><Input className="h-9" value={(post.tags ?? []).join(', ')} onChange={(e) => up({ tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} /></div>
          </div>
          <div><Label>Author</Label><Select className="h-9" value={post.authorId ?? ''} onChange={(e) => up({ authorId: e.target.value || undefined })}><option value="">{site.name}</option>{biz(site).cms.authors.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</Select></div>
          <div><Label hint="optional">Schedule publish</Label><Input className="h-9" type="datetime-local" value={post.publishAt?.slice(0, 16) ?? ''} onChange={(e) => up({ publishAt: e.target.value ? new Date(e.target.value).toISOString() : undefined })} />{post.publishAt && new Date(post.publishAt) > new Date() && <p className="mt-1 text-xs text-kumquat-700">Goes live {new Date(post.publishAt).toLocaleString()} (after your next publish).</p>}</div>
          <div className="flex items-center justify-between"><Label>Members only</Label><Toggle checked={!!post.membersOnly} onChange={(v) => up({ membersOnly: v })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Date</Label><Input className="h-9" type="date" value={post.date} onChange={(e) => up({ date: e.target.value })} /></div>
            <div><Label>Status</Label><Select className="h-9" value={post.status} onChange={(e) => up({ status: e.target.value as any })}><option value="published">Published</option><option value="draft">Draft</option></Select></div>
          </div>
          <Button variant="ghost" size="sm" className="!text-red-600" onClick={() => { set(posts.filter((p) => p.id !== post.id)); setEditing(null); }}>Delete post</Button>
        </div>
      </>
    );
  }
  return (
    <>
      <PanelHead title="Blog" desc="Posts appear in Blog sections." action={<Button size="xs" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => { const id = uid('post'); set([{ id, title: 'New post', slug: 'new-post-' + id.slice(-4), excerpt: '', content: '', cover: art(id, 'abstract'), author: site.name, date: new Date().toISOString().slice(0, 10), status: 'draft' }, ...posts]); setEditing(id); }}>Post</Button>} />
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {posts.length === 0 && <p className="p-4 text-center text-sm text-ink-faint">No posts yet. Create your first post, then add a Blog section to a page.</p>}
        {posts.map((p) => (
          <button key={p.id} onClick={() => setEditing(p.id)} className="flex w-full items-center gap-3 rounded-lg border border-line p-2 text-left hover:border-line-strong dark:border-line-dark-strong">
            <img src={p.cover} alt="" className="h-12 w-16 rounded object-cover" />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{p.title}</div><div className="text-xs text-ink-faint">{p.date}</div></div>
            <Badge tone={p.status === 'published' ? 'success' : 'neutral'}>{p.status}</Badge>
          </button>
        ))}
      </div>
    </>
  );
}

// ---------- Store ----------
function StorePanel() {
  const site = useEditor((s) => s.site)!;
  const patchSite = useEditor((s) => s.patchSite);
  const user = useSession((s) => s.user);
  const openPicker = usePicker((s) => s.open);
  const [editing, setEditing] = useState<string | null>(null);
  const products = site.collections.products;
  const limit = PLANS[user?.plan ?? 'free'].limits.products;
  const set = (list: typeof products) => patchSite({ collections: { ...site.collections, products: list } }, 'Edit products');
  const p = products.find((x) => x.id === editing);
  if (p) {
    const up = (patch: Partial<typeof p>) => set(products.map((x) => (x.id === p.id ? { ...x, ...patch } : x)));
    return (
      <>
        <PanelHead title="Edit product" action={<Button size="xs" variant="secondary" onClick={() => setEditing(null)}>Done</Button>} />
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          <button onClick={() => openPicker((url) => up({ image: url }))} className="block w-full overflow-hidden rounded-lg border border-line"><img src={p.image} alt="" className="aspect-square w-full object-cover" /></button>
          <div><Label>Name</Label><Input className="h-9" value={p.name} onChange={(e) => up({ name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Price</Label><Input className="h-9" type="number" min={0} step="0.01" value={p.price} onChange={(e) => up({ price: Number(e.target.value) })} /></div>
            <div><Label>Currency</Label><Select className="h-9" value={p.currency} onChange={(e) => up({ currency: e.target.value })}><option>ZAR</option><option>USD</option><option>EUR</option><option>GBP</option></Select></div>
          </div>
          <div><Label>Description</Label><Textarea rows={3} value={p.description} onChange={(e) => up({ description: e.target.value })} /></div>
          <div className="flex items-center justify-between"><Label>In stock</Label><Toggle checked={p.inStock} onChange={(v) => up({ inStock: v })} /></div>
          <Button variant="ghost" size="sm" className="!text-red-600" onClick={() => { set(products.filter((x) => x.id !== p.id)); setEditing(null); }}>Delete product</Button>
        </div>
      </>
    );
  }
  return (
    <>
      <PanelHead title="Store" desc={`${products.length} of ${limit} products`} action={<Button size="xs" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => { if (products.length >= limit) return toast.error(limit === 0 ? 'E-commerce is available on Starter plans and up.' : `Your plan allows ${limit} products.`); const id = uid('prod'); set([...products, { id, name: 'New product', price: 100, currency: 'ZAR', image: art(id, 'product', undefined, 800, 800), description: '', inStock: true }]); setEditing(id); }}>Product</Button>} />
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {products.length === 0 && <p className="p-4 text-center text-sm text-ink-faint">No products yet. Add products, then drop a Products section on a page.</p>}
        {products.map((x) => (
          <button key={x.id} onClick={() => setEditing(x.id)} className="flex w-full items-center gap-3 rounded-lg border border-line p-2 text-left hover:border-line-strong dark:border-line-dark-strong">
            <img src={x.image} alt="" className="h-12 w-12 rounded object-cover" />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{x.name}</div><div className="text-xs text-ink-faint">{x.currency} {x.price}</div></div>
            {!x.inStock && <Badge tone="warning">Sold out</Badge>}
          </button>
        ))}
        <div className="mt-3 rounded-lg bg-salt p-3 text-xs text-ink-muted dark:bg-denim-800 dark:text-denim-300"><Package className="mb-1 h-4 w-4" />Variants, stock, categories, discount codes, gift cards, shipping and orders are managed in the <Link href={`/dashboard/sites/${site.id}/store`} className="font-semibold font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white">Business hub → Store</Link>.</div>
      </div>
    </>
  );
}

// ---------- Components ----------
function ComponentsPanel() {
  const insertBlock = useEditor((s) => s.insertBlock);
  const [items, setItems] = useState<ReusableComponent[]>([]);
  const load = () => repo.listComponents().then(setItems).catch(() => {});
  useEffect(() => { load(); window.addEventListener('ewd:components', load); return () => window.removeEventListener('ewd:components', load); }, []);
  return (
    <>
      <PanelHead title="Saved components" desc="Reuse sections across pages and sites." />
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {items.length === 0 && <p className="p-4 text-center text-sm text-ink-faint">Select a section on the canvas and click the bookmark icon to save it here.</p>}
        {items.map((c) => (
          <div key={c.id} className="flex items-center gap-2 rounded-lg border border-line p-2.5 dark:border-line-dark-strong">
            <Puzzle className="h-4 w-4 text-ink-faint" />
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{c.name}</div><div className="text-xs text-ink-faint">{BLOCKS[c.block.type].label}</div></div>
            <Button size="xs" variant="secondary" onClick={() => insertBlock(c.block)}>Insert</Button>
            <IconButton label="Delete" className="h-7 w-7 hover:!text-red-600" onClick={async () => { await repo.deleteComponent(c.id); load(); }}><Trash2 className="h-3.5 w-3.5" /></IconButton>
          </div>
        ))}
      </div>
    </>
  );
}

// ---------- Settings ----------
function SettingsPanel() {
  const site = useEditor((s) => s.site)!;
  const patchSite = useEditor((s) => s.patchSite);
  const user = useSession((s) => s.user);
  const canCode = PLANS[user?.plan ?? 'free'].customCode;
  const openPicker = usePicker((s) => s.open);
  return (
    <>
      <PanelHead title="Site settings" />
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        <div><Label>Site name</Label><Input className="h-9" value={site.name} onChange={(e) => patchSite({ name: e.target.value }, 'Rename site')} /></div>
        <div><Label>Description</Label><Textarea rows={2} value={site.description} onChange={(e) => patchSite({ description: e.target.value })} /></div>
        <div>
          <Label>Favicon</Label>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg border border-line bg-salt">{site.settings.favicon ? <img src={site.settings.favicon} alt="" className="h-full w-full object-cover" /> : <span className="text-xs text-denim-300">—</span>}</div>
            <Button size="xs" variant="secondary" onClick={() => openPicker((url) => patchSite({ settings: { ...site.settings, favicon: url } }))}>Choose</Button>
          </div>
        </div>
        <div><Label>Language</Label><Select className="h-9" value={site.settings.language} onChange={(e) => patchSite({ settings: { ...site.settings, language: e.target.value } })}><option value="en">English</option><option value="af">Afrikaans</option><option value="zu">isiZulu</option><option value="xh">isiXhosa</option><option value="fr">French</option><option value="pt">Portuguese</option></Select></div>
        <div className="flex items-center justify-between"><div><Label>Analytics</Label><p className="-mt-1 text-xs text-ink-faint">Privacy-friendly page view tracking</p></div><Toggle checked={site.settings.analyticsEnabled} onChange={(v) => patchSite({ settings: { ...site.settings, analyticsEnabled: v } })} /></div>
        <div className="border-t border-line pt-4 dark:border-line-dark">
          <div className="mb-2 flex items-center gap-2"><span className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Custom code</span>{!canCode && <Badge tone="accent">Pro</Badge>}</div>
          <Label hint="<head>">Head code</Label>
          <Textarea rows={4} disabled={!canCode} className="font-mono text-xs" placeholder="<!-- e.g. Google Analytics, Meta Pixel -->" value={site.settings.customHead} onChange={(e) => patchSite({ settings: { ...site.settings, customHead: e.target.value } })} />
          <div className="mt-3"><Label hint="before </body>">Body code</Label>
          <Textarea rows={4} disabled={!canCode} className="font-mono text-xs" value={site.settings.customBodyEnd} onChange={(e) => patchSite({ settings: { ...site.settings, customBodyEnd: e.target.value } })} /></div>
          {!canCode && <p className="mt-2 text-xs text-ink-faint">Upgrade to Pro to add custom code to your published site.</p>}
        </div>
        <BackupSection />
      </div>
    </>
  );
}

function BackupSection() {
  const site = useEditor((s) => s.site)!;
  const replaceSite = useEditor((s) => s.replaceSite);
  const [json, setJson] = useState('');
  return (
    <div className="space-y-2 border-t border-line pt-4 dark:border-line-dark">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">Backup & restore</span>
      <p className="text-xs text-ink-faint">Every save is versioned automatically (History). You can also keep an offline copy of the entire site as JSON.</p>
      <Button size="sm" variant="secondary" className="w-full" onClick={() => navigator.clipboard?.writeText(JSON.stringify(site)).then(() => toast.success('Site backup copied — paste it into a file to keep it safe')).catch(() => toast.error('Copy failed'))}>Copy full backup (JSON)</Button>
      <Textarea rows={3} className="font-mono text-[11px]" placeholder="Paste a backup here to restore it…" value={json} onChange={(e) => setJson(e.target.value)} />
      <Button size="sm" className="w-full" disabled={!json.trim()} onClick={async () => {
        try {
          const data = JSON.parse(json);
          if (!Array.isArray(data.pages) || !data.theme || !data.collections) throw new Error('Not an EWD site backup.');
          if (!(await confirmDialog({ title: 'Restore this backup?', body: 'Your current design and content will be replaced. You can undo this.', confirmLabel: 'Restore' }))) return;
          replaceSite({ ...data, id: site.id, ownerId: site.ownerId, slug: site.slug, status: site.status, publishedAt: site.publishedAt, customDomain: site.customDomain }, 'Restore backup');
          setJson('');
          toast.success('Backup restored');
        } catch (e: any) { toast.error(e.message ?? 'Invalid backup'); }
      }}>Restore from backup</Button>
    </div>
  );
}

function MediaPanel() {
  return (<><PanelHead title="Media library" desc="Shared across all your sites." /><div className="flex-1 overflow-y-auto p-3"><MediaGrid accept="any" /></div></>);
}

export const SidebarPanel = memo(function SidebarPanel({ panel }: { panel: PanelId }) {
  const P = { add: AddPanel, layers: LayersPanel, pages: PagesPanel, theme: ThemePanel, media: MediaPanel, blog: BlogPanel, store: StorePanel, components: ComponentsPanel, check: CheckPanel, settings: SettingsPanel }[panel];
  return <div className="flex h-full flex-col">{<P />}</div>;
});
