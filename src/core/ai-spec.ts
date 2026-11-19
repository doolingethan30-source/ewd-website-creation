import { z } from 'zod';
import { BLOCKS, uid } from './blocks';
import { slugify } from './factory';
import { art } from './images';
import { hydrateImages, materializeBlock } from './ops';
import { directionById } from './design';
import { defaultBusiness } from './biz/defaults';
import { presetById } from './presets';
import type { BlockType, Site } from './types';

const blockTypes = Object.keys(BLOCKS) as [BlockType, ...BlockType[]];

export const SiteSpecSchema = z.object({
  name: z.string().min(1).max(80),
  presetId: z.string().optional(),
  location: z.string().optional(),
  description: z.string().max(400).default(''),
  theme: z.object({
    primary: z.string(), accent: z.string(), background: z.string(), surface: z.string(), text: z.string(),
    headingFont: z.string(), bodyFont: z.string(), radius: z.enum(['none', 'sm', 'md', 'lg', 'full']),
  }).partial().optional(),
  pages: z.array(z.object({
    title: z.string(),
    path: z.string(),
    seo: z.object({ title: z.string(), description: z.string() }).partial().optional(),
    blocks: z.array(z.object({ type: z.enum(blockTypes), props: z.record(z.string(), z.any()).optional(), style: z.record(z.string(), z.any()).optional() })).min(1).max(20),
  })).min(1).max(12),
  posts: z.array(z.object({ title: z.string(), excerpt: z.string(), content: z.string() })).max(10).optional(),
  products: z.array(z.object({ name: z.string(), price: z.number(), description: z.string(), category: z.string().optional() })).max(24).optional(),
  direction: z.string().optional(),
  globalStyles: z.object({ headingScale: z.number().min(0.8).max(1.4), sectionSpacing: z.number().min(0.8).max(1.4), buttonStyle: z.enum(['solid', 'outline', 'pill', 'sharp']) }).partial().optional(),
  services: z.array(z.object({ name: z.string(), kind: z.enum(['appointment', 'class', 'table', 'room']), duration: z.number().default(60), price: z.number().default(0), deposit: z.number().default(0), capacity: z.number().default(1), description: z.string().default('') })).max(20).optional(),
  events: z.array(z.object({ title: z.string(), description: z.string().default(''), start: z.string(), end: z.string().optional(), venue: z.string().default(''), tickets: z.array(z.object({ name: z.string(), price: z.number(), quantity: z.number() })).min(1) })).max(12).optional(),
  collections: z.array(z.object({ name: z.string(), fields: z.array(z.object({ key: z.string(), label: z.string(), type: z.enum(['text', 'longtext', 'number', 'image', 'select', 'boolean', 'date', 'url']), options: z.array(z.string()).optional() })).min(1).max(15), items: z.array(z.record(z.string(), z.any())).max(40) })).max(5).optional(),
});
export type SiteSpec = z.infer<typeof SiteSpecSchema>;

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Turn a validated AI spec into a fully editable Site document. */
export function specToSite(spec: SiteSpec, ownerId: string): Site {
  const preset = presetById(spec.presetId ?? 'agency');
  const theme = { ...preset.theme };
  for (const [k, v] of Object.entries(spec.theme ?? {})) {
    if (['primary', 'accent', 'background', 'surface', 'text'].includes(k) && typeof v === 'string' && !HEX.test(v)) continue;
    (theme as any)[k] = v;
  }
  const seed = slugify(spec.name);
  const now = new Date().toISOString();
  const dir = directionById(spec.direction);
  if (dir && !spec.theme?.headingFont) Object.assign(theme, { headingFont: dir.headingFont, bodyFont: dir.bodyFont, radius: dir.radius });
  const collections = (spec.collections ?? []).map((c) => ({ id: uid('col'), name: c.name, slug: slugify(c.name), fields: c.fields, items: c.items.map((d, i) => ({ id: uid('it'), slug: slugify(String(d[c.fields[0].key] ?? i)), status: 'published' as const, data: hydrateImages(d, seed + c.name + i) })) }));
  const colId = (v: string) => collections.find((c) => c.id === v || c.name.toLowerCase() === String(v).toLowerCase())?.id ?? collections[0]?.id ?? '';
  const base = defaultBusiness();
  const business = {
    ...base,
    globalStyles: { ...base.globalStyles, ...(dir ? { buttonStyle: dir.buttonStyle, headingScale: dir.headingScale, sectionSpacing: dir.sectionSpacing } : {}), ...spec.globalStyles },
    bookings: { ...base.bookings, services: (spec.services ?? []).map((x) => ({ id: uid('svc'), staffIds: [], schedule: x.kind === 'class' ? [1, 3, 5].map((day) => ({ day, time: '18:00' })) : [], bufferMinutes: 0, active: true, ...x, capacity: Math.max(1, x.capacity) })) },
    events: (spec.events ?? []).map((e) => ({ id: uid('ev'), image: '', rsvpOnly: e.tickets.every((t) => !t.price), status: 'published' as const, end: e.end ?? e.start, ...e, tickets: e.tickets.map((t) => ({ id: uid('tk'), ...t })) })),
    cms: { ...base.cms, collections },
    commerce: { ...base.commerce, categories: Array.from(new Set((spec.products ?? []).map((p) => p.category).filter(Boolean) as string[])) },
  };
  const seen = new Set<string>();
  return {
    id: uid('site'), ownerId, name: spec.name, slug: seed, description: spec.description,
    theme,
    pages: spec.pages.map((p, i) => {
      let path = i === 0 ? '/' : '/' + slugify(p.path.replace(/^\//, '') || p.title);
      while (seen.has(path)) path += '-2';
      seen.add(path);
      return {
        id: uid('p'), title: p.title, path,
        seo: { title: p.seo?.title || `${p.title} | ${spec.name}`, description: p.seo?.description || spec.description.slice(0, 158) },
        blocks: p.blocks.map(materializeBlock).map((b) => (b.type === 'collection' ? { ...b, props: { ...b.props, collectionId: colId(b.props.collectionId) } } : b)),
      };
    }),
    collections: {
      posts: (spec.posts ?? []).map((x, i) => ({ id: uid('post'), title: x.title, slug: slugify(x.title), excerpt: x.excerpt, content: x.content, cover: art(seed + 'post' + i, 'abstract', preset.palette), author: spec.name, date: new Date(Date.now() - i * 864e5 * 7).toISOString().slice(0, 10), status: 'published' as const })),
      products: (spec.products ?? []).map((x, i) => ({ id: uid('prod'), name: x.name, price: x.price, currency: 'ZAR', description: x.description, category: x.category, type: 'physical' as const, stock: 20, image: art(seed + x.name + i, 'product', preset.palette, 800, 800), inStock: true })),
    },
    business,
    settings: { customHead: '', customBodyEnd: '', analyticsEnabled: true, language: 'en' },
    status: 'draft', templateId: preset.id, createdAt: now, updatedAt: now,
  };
}
