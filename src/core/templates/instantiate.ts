/** Turn a template (JSON) into a real, fully editable website. The template itself is never modified. */
import { defaultBusiness } from '../biz/defaults';
import type { SiteBusiness } from '../biz/types';
import { uid } from '../blocks';
import { slugify } from '../factory';
import { art, type ArtKind } from '../images';
import type { Block, Page, Site } from '../types';
import type { TemplateDef } from './types';

export interface UseTemplateOptions { name?: string; location?: string; ownerId: string; description?: string; email?: string; phone?: string }

const now = () => new Date().toISOString();

export function makeResolver(t: TemplateDef, o: UseTemplateOptions) {
  const name = (o.name ?? '').trim() || t.defaultName;
  const loc = (o.location ?? '').trim();
  const slug = slugify(name);
  const domain = `${slug.replace(/-/g, '')}.co.za`;
  const tokens: Record<string, string> = {
    name, location: loc || 'South Africa', at: loc ? ` in ${loc}` : '', year: String(new Date().getFullYear()),
    email: o.email || `hello@${domain}`, phone: o.phone || '+27 (0)53 000 0000', domain,
  };
  const str = (s: string): string => {
    if (s.startsWith('art:')) {
      const [, kind, seed = '', size] = s.split(':');
      const [w, h] = (size ?? '').split('x').map(Number);
      return art(`${t.id}-${seed}`, kind as ArtKind, t.palette, w || 1200, h || 800);
    }
    if (!s.includes('{{')) return s;
    return s.replace(/\{\{(\w+)(?::([^}]*))?\}\}/g, (m, k: string, arg?: string) => {
      if (k === 'date') {
        const [days = '0', time = '10:00'] = (arg ?? '').split(/:(.+)/);
        return new Date(Date.now() + Number(days) * 864e5).toISOString().slice(0, 10) + 'T' + time;
      }
      return tokens[k] ?? m;
    });
  };
  /** Deep-resolve tokens, images and fresh ids for list items. */
  const deep = <T,>(v: T): T => {
    if (typeof v === 'string') return str(v) as T;
    if (Array.isArray(v)) return v.map((x) => {
      const r = deep(x) as any;
      return r && typeof r === 'object' && !Array.isArray(r) && 'id' in r ? { ...r, id: uid('i') } : r && typeof r === 'object' && !Array.isArray(r) && !('id' in r) && isListItem(r) ? { id: uid('i'), ...r } : r;
    }) as T;
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) as T;
    return v;
  };
  return { name, loc, slug, str, deep };
}

// Items of editable lists (links, features, quotes…) need ids for the editor's list controls.
const isListItem = (o: Record<string, any>) => ['label', 'title', 'q', 'quote', 'name', 'value', 'text', 'src'].some((k) => k in o);

export function instantiateTemplate(t: TemplateDef, o: UseTemplateOptions): Site {
  const R = makeResolver(t, o);
  const b0 = defaultBusiness();
  const tb = t.business ?? {};

  // Business tools first so blocks can reference collections by slug.
  const collections = (tb.collections ?? []).map((c) => ({
    id: uid('col'), name: R.str(c.name), slug: c.slug, fields: c.fields,
    items: c.items.map((d) => { const data = R.deep(d); return { id: uid('it'), slug: slugify(String(data.title ?? data.name ?? data.dish ?? uid())), status: 'published' as const, data }; }),
  }));
  const colId = (slug?: string) => collections.find((c) => c.slug === slug)?.id ?? collections[0]?.id ?? '';
  const staff = (tb.staff ?? []).map((s) => ({ ...R.deep(s), id: uid('st') }));
  const business: SiteBusiness = {
    ...b0,
    commerce: { ...b0.commerce, categories: tb.categories ?? Array.from(new Set((t.products ?? []).map((p) => p.category).filter(Boolean) as string[])) },
    bookings: { ...b0.bookings, staff, services: (tb.services ?? []).map((s) => ({ ...R.deep(s), id: uid('svc'), staffIds: s.staffIds?.length ? staff.map((x) => x.id) : [] })) },
    events: (tb.events ?? []).map((e) => ({ ...R.deep(e), id: uid('ev'), tickets: e.tickets.map((k) => ({ ...k, id: uid('tk') })) })),
    cms: { ...b0.cms, collections },
    courses: (tb.courses ?? []).map((c) => ({ ...R.deep(c), id: uid('crs'), lessons: c.lessons.map((l) => ({ videoUrl: '', ...R.deep(l), id: uid('ls') })) })),
    members: tb.members ?? b0.members,
    globalStyles: { ...b0.globalStyles, ...(t.globalStyles ?? {}) },
  };

  const pages: Page[] = t.pages.map((p) => ({
    id: uid('p'), title: R.str(p.title), path: p.path, access: p.access,
    seo: {
      title: R.str(p.seo?.title ?? (p.path === '/' ? `{{name}} | ${t.tagline}` : `${p.title} | {{name}}`)),
      description: R.str(p.seo?.description ?? t.description).slice(0, 158),
    },
    blocks: p.blocks.map((b): Block => {
      const props = R.deep(b.props);
      if (b.type === 'collection') props.collectionId = colId(props.collection ?? props.collectionId);
      return { id: uid(), type: b.type, props, style: R.deep({ ...b.style }), ...(b.responsive ? { responsive: structuredClone(b.responsive) } : {}) };
    }),
  }));

  const posts = (t.posts ?? []).map((p, i) => {
    const d = R.deep(p);
    return { ...d, id: uid('post'), slug: slugify(d.title), status: 'published' as const, date: new Date(Date.now() - (i + 1) * 6 * 864e5).toISOString().slice(0, 10) };
  });
  const products = (t.products ?? []).map((p) => ({ inStock: true, stock: 25, type: 'physical' as const, ...R.deep(p), id: uid('prod'), currency: 'ZAR' }));

  return {
    id: uid('site'), ownerId: o.ownerId, name: R.name, slug: R.slug, description: o.description || R.str(t.description),
    theme: { ...t.theme }, pages, collections: { posts, products },
    settings: { customHead: '', customBodyEnd: '', analyticsEnabled: true, language: 'en' },
    status: 'draft', templateId: t.id, business, createdAt: now(), updatedAt: now(),
  };
}

/** Convert an existing website into a reusable template (admin "save as template"). */
export function siteToTemplate(site: Site, meta: Partial<TemplateDef> & Pick<TemplateDef, 'id' | 'name' | 'category'>): TemplateDef {
  const strip = <T,>(v: T): T => JSON.parse(JSON.stringify(v).split(site.name).join('{{name}}'));
  const b = site.business;
  return {
    tagline: site.description.slice(0, 60) || meta.name, description: site.description || meta.name, industries: [], styles: [], keywords: [], features: [],
    premium: false, featured: false, popularity: 0, addedAt: now(), version: 1, status: 'draft', source: 'custom', defaultName: site.name,
    palette: [site.theme.text, site.theme.primary, site.theme.surface, site.theme.background, site.theme.accent],
    ...meta,
    theme: { ...site.theme },
    globalStyles: b?.globalStyles,
    pages: strip(site.pages.map((p) => ({ title: p.title, path: p.path, seo: p.seo, access: p.access, blocks: p.blocks.map(({ type, props, style, responsive }) => ({ type, props: type === 'collection' ? { ...props, collection: b?.cms.collections.find((c) => c.id === props.collectionId)?.slug ?? '' } : props, style, ...(responsive ? { responsive } : {}) })) }))),
    products: strip(site.collections.products.map(({ id: _i, currency: _c, ...p }) => p)),
    posts: strip(site.collections.posts.map(({ id: _i, slug: _s, status: _st, date: _d, ...p }) => p)),
    business: b ? strip({
      services: b.bookings.services.map(({ id: _i, ...s }) => s), staff: b.bookings.staff.map(({ id: _i, ...s }) => s),
      events: b.events.map(({ id: _i, tickets, ...e }) => ({ ...e, tickets: tickets.map(({ id: _t, ...k }) => k) })),
      collections: b.cms.collections.map(({ id: _i, items, ...c }) => ({ ...c, items: items.map((x) => x.data) })),
      courses: b.courses.map(({ id: _i, lessons, ...c }) => ({ ...c, lessons: lessons.map(({ id: _l, ...l }) => l) })),
      members: b.members, categories: b.commerce.categories,
    }) : undefined,
  };
}
