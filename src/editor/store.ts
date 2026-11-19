import { create } from 'zustand';
import { cloneBlock, createBlock, uid } from '@/core/blocks';
import type { Block, BlockStyle, BlockType, Breakpoint, Page, Site, SiteTheme } from '@/core/types';
import { setPath } from '@/render/SiteRenderer';
import { slugify } from '@/core/factory';

const HISTORY_LIMIT = 120;

/** Scroll a freshly inserted block into view once it has rendered. */
function revealBlock(id: string) {
  if (typeof document === 'undefined') return;
  setTimeout(() => { document.querySelector(`[data-block-id="${id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 80);
}

interface EditorState {
  site: Site | null;
  pageId: string;
  selectedId: string | null;
  bp: Breakpoint;
  past: Site[];
  future: Site[];
  revision: number; // increments on every change (drives autosave)
  lastLabel: string;

  load: (site: Site) => void;
  setPage: (id: string) => void;
  select: (id: string | null) => void;
  setBp: (bp: Breakpoint) => void;

  commit: (fn: (s: Site) => Site, label: string) => void;
  replaceSite: (site: Site, label: string) => void;
  undo: () => void;
  redo: () => void;

  setProp: (blockId: string, path: string, value: any) => void;
  patchProps: (blockId: string, patch: Record<string, any>) => void;
  patchStyle: (blockId: string, patch: Partial<BlockStyle>, bp?: Breakpoint) => void;
  clearResponsive: (blockId: string, bp: 'tablet' | 'mobile') => void;
  insertBlock: (typeOrBlock: BlockType | Block, index?: number) => string;
  removeBlock: (id: string) => void;
  duplicateBlock: (id: string) => void;
  moveBlock: (from: number, to: number) => void;

  setTheme: (patch: Partial<SiteTheme>) => void;
  patchSite: (patch: Partial<Site>, label?: string) => void;
  addPage: (title: string) => string;
  patchPage: (id: string, patch: Partial<Page>) => void;
  removePage: (id: string) => void;
  duplicatePage: (id: string) => void;
}

const mapPage = (s: Site, pageId: string, fn: (p: Page) => Page): Site => ({ ...s, pages: s.pages.map((p) => (p.id === pageId ? fn(p) : p)) });
const mapBlock = (s: Site, blockId: string, fn: (b: Block) => Block): Site => ({ ...s, pages: s.pages.map((p) => (p.blocks.some((b) => b.id === blockId) ? { ...p, blocks: p.blocks.map((b) => (b.id === blockId ? fn(b) : b)) } : p)) });

export const useEditor = create<EditorState>((set, get) => ({
  site: null,
  pageId: '',
  selectedId: null,
  bp: 'desktop',
  past: [],
  future: [],
  revision: 0,
  lastLabel: '',

  load: (site) => set({ site, pageId: site.pages[0]?.id ?? '', selectedId: null, past: [], future: [], revision: 0 }),
  setPage: (id) => set({ pageId: id, selectedId: null }),
  select: (id) => set({ selectedId: id }),
  setBp: (bp) => set({ bp }),

  commit: (fn, label) => {
    const { site, past } = get();
    if (!site) return;
    const next = fn(site);
    if (next === site) return;
    set({ site: { ...next, updatedAt: new Date().toISOString() }, past: [...past, site].slice(-HISTORY_LIMIT), future: [], revision: get().revision + 1, lastLabel: label });
  },
  replaceSite: (next, label) => {
    const { site, past, pageId } = get();
    if (!site) return;
    const keepPage = next.pages.some((p) => p.id === pageId) ? pageId : next.pages[0]?.id;
    set({ site: next, past: [...past, site].slice(-HISTORY_LIMIT), future: [], revision: get().revision + 1, lastLabel: label, pageId: keepPage, selectedId: null });
  },
  undo: () => {
    const { past, site, future, pageId } = get();
    if (!past.length || !site) return;
    const prev = past[past.length - 1];
    set({ site: prev, past: past.slice(0, -1), future: [site, ...future], revision: get().revision + 1, pageId: prev.pages.some((p) => p.id === pageId) ? pageId : prev.pages[0].id });
  },
  redo: () => {
    const { past, site, future, pageId } = get();
    if (!future.length || !site) return;
    const next = future[0];
    set({ site: next, past: [...past, site], future: future.slice(1), revision: get().revision + 1, pageId: next.pages.some((p) => p.id === pageId) ? pageId : next.pages[0].id });
  },

  setProp: (blockId, path, value) => get().commit((s) => mapBlock(s, blockId, (b) => ({ ...b, props: setPath(b.props, path, value) })), 'Edit text'),
  patchProps: (blockId, patch) => get().commit((s) => mapBlock(s, blockId, (b) => ({ ...b, props: { ...b.props, ...patch } })), 'Edit content'),
  patchStyle: (blockId, patch, bp = 'desktop') => get().commit((s) => mapBlock(s, blockId, (b) => (bp === 'desktop' ? { ...b, style: { ...b.style, ...patch } } : { ...b, responsive: { ...b.responsive, [bp]: { ...b.responsive?.[bp], ...patch } } })), 'Edit style'),
  clearResponsive: (blockId, bp) => get().commit((s) => mapBlock(s, blockId, (b) => ({ ...b, responsive: { ...b.responsive, [bp]: undefined } })), 'Reset breakpoint'),
  insertBlock: (typeOrBlock, index) => {
    const block = typeof typeOrBlock === 'string' ? createBlock(typeOrBlock) : cloneBlock(typeOrBlock);
    const { pageId, site } = get();
    if (site && block.type === 'navbar') block.props.brand = site.name;
    get().commit((s) => mapPage(s, pageId, (p) => {
      const blocks = [...p.blocks];
      const footer = blocks.findIndex((b) => b.type === 'footer');
      const at = index ?? (footer >= 0 && block.type !== 'footer' ? footer : blocks.length);
      blocks.splice(Math.max(0, Math.min(at, blocks.length)), 0, block);
      return { ...p, blocks };
    }), 'Add section');
    set({ selectedId: block.id });
    revealBlock(block.id);
    return block.id;
  },
  removeBlock: (id) => {
    get().commit((s) => ({ ...s, pages: s.pages.map((p) => ({ ...p, blocks: p.blocks.filter((b) => b.id !== id) })) }), 'Delete section');
    if (get().selectedId === id) set({ selectedId: null });
  },
  duplicateBlock: (id) => {
    let newId = '';
    get().commit((s) => ({ ...s, pages: s.pages.map((p) => {
      const i = p.blocks.findIndex((b) => b.id === id);
      if (i < 0) return p;
      const copy = cloneBlock(p.blocks[i]);
      newId = copy.id;
      const blocks = [...p.blocks];
      blocks.splice(i + 1, 0, copy);
      return { ...p, blocks };
    }) }), 'Duplicate section');
    if (newId) { set({ selectedId: newId }); revealBlock(newId); }
  },
  moveBlock: (from, to) => get().commit((s) => mapPage(s, get().pageId, (p) => {
    if (from === to || to < 0 || to >= p.blocks.length) return p;
    const blocks = [...p.blocks];
    const [b] = blocks.splice(from, 1);
    blocks.splice(to, 0, b);
    return { ...p, blocks };
  }), 'Move section'),

  setTheme: (patch) => get().commit((s) => ({ ...s, theme: { ...s.theme, ...patch } }), 'Change theme'),
  patchSite: (patch, label = 'Update settings') => get().commit((s) => ({ ...s, ...patch }), label),
  addPage: (title) => {
    const { site } = get();
    if (!site) return '';
    let path = '/' + slugify(title), n = 2;
    while (site.pages.some((p) => p.path === path)) path = `/${slugify(title)}-${n++}`;
    const home = site.pages[0];
    const nav = home?.blocks.find((b) => b.type === 'navbar');
    const foot = home?.blocks.find((b) => b.type === 'footer');
    const hero = createBlock('hero', { eyebrow: site.name, title, subtitle: 'Introduce this page in a sentence or two.', layout: 'centered', primaryLabel: '', secondaryLabel: '' });
    hero.style = { ...hero.style, paddingY: 'lg', background: 'muted', align: 'center' };
    const page: Page = { id: uid('p'), title, path, seo: { title: `${title} | ${site.name}`, description: '' }, blocks: [nav ? cloneBlock(nav) : createBlock('navbar', { brand: site.name }), hero, createBlock('text'), foot ? cloneBlock(foot) : createBlock('footer', { brand: site.name })] };
    get().commit((s) => ({
      ...s,
      pages: [...s.pages, page].map((p) => ({
        ...p,
        // Add the new page to every navbar menu so it's reachable.
        blocks: p.blocks.map((b) => (b.type === 'navbar' ? { ...b, props: { ...b.props, links: [...(b.props.links ?? []).filter((l: any) => l.href !== path), { id: uid('i'), label: title, href: path }] } } : b)),
      })),
    }), 'Add page');
    set({ pageId: page.id, selectedId: null });
    return page.id;
  },
  patchPage: (id, patch) => get().commit((s) => mapPage(s, id, (p) => ({ ...p, ...patch, seo: { ...p.seo, ...patch.seo } })), 'Update page'),
  removePage: (id) => {
    const { site } = get();
    if (!site || site.pages.length <= 1) return;
    const page = site.pages.find((p) => p.id === id);
    get().commit((s) => ({ ...s, pages: s.pages.filter((p) => p.id !== id).map((p) => ({ ...p, blocks: p.blocks.map((b) => (b.type === 'navbar' && page ? { ...b, props: { ...b.props, links: (b.props.links ?? []).filter((l: any) => l.href !== page.path) } } : b)) })) }), 'Delete page');
    if (get().pageId === id) set({ pageId: get().site!.pages[0].id });
  },
  duplicatePage: (id) => {
    const { site } = get();
    const src = site?.pages.find((p) => p.id === id);
    if (!src || !site) return;
    let path = src.path === '/' ? '/home-copy' : src.path + '-copy';
    while (site.pages.some((p) => p.path === path)) path += '-2';
    const copy: Page = { ...structuredClone(src), id: uid('p'), title: src.title + ' copy', path, blocks: src.blocks.map(cloneBlock) };
    get().commit((s) => ({ ...s, pages: [...s.pages, copy] }), 'Duplicate page');
    set({ pageId: copy.id });
  },
}));

export const currentPage = (s: EditorState) => s.site?.pages.find((p) => p.id === s.pageId) ?? s.site?.pages[0];
export const selectedBlock = (s: EditorState) => currentPage(s)?.blocks.find((b) => b.id === s.selectedId) ?? null;
