/**
 * EWD REST API v1 — one implementation used by the Next.js route (/api/v1/...) and by the
 * in-dashboard API explorer in demo mode. Callers authenticate the key first; this module
 * enforces scopes and validates every input.
 */
import { biz } from './biz/defaults';
import { type EngineCtx, upsertContact } from './biz/engine';
import { BizError } from './biz/pricing';
import type { ApiKey, ApiScope, Booking, Contact, Order } from './biz/types';

export const API_SCOPES: { id: ApiScope; label: string }[] = [
  { id: 'read:content', label: 'Read pages, blog posts and CMS collections' },
  { id: 'read:products', label: 'Read products and stock' },
  { id: 'write:products', label: 'Update prices and stock' },
  { id: 'read:orders', label: 'Read orders' },
  { id: 'read:contacts', label: 'Read contacts' },
  { id: 'write:contacts', label: 'Create and update contacts' },
  { id: 'read:bookings', label: 'Read bookings' },
];

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }

/** Key format: ewd_live_{prefix 10}_{secret 32}. Only sha256(key) is stored. */
export function parseKey(raw: string | null | undefined): { prefix: string; key: string } | null {
  const m = /^Bearer\s+(ewd_live_([a-z0-9]{10})_[A-Za-z0-9]{32})$/.exec(String(raw ?? '').trim());
  return m ? { key: m[1], prefix: m[2] } : null;
}

export function newKeyParts(rand: (n: number) => string) {
  const prefix = rand(10).toLowerCase().replace(/[^a-z0-9]/g, 'x');
  const secret = rand(32);
  return { prefix, key: `ewd_live_${prefix}_${secret}` };
}

const need = (k: ApiKey, s: ApiScope) => { if (!k.scopes.includes(s)) throw new ApiError(403, `This API key is missing the “${s}” scope.`); };
const page = (q: URLSearchParams) => ({ limit: Math.max(1, Math.min(100, Number(q.get('limit')) || 25)), offset: Math.max(0, Number(q.get('offset')) || 0) });
const list = <T,>(rows: T[], q: URLSearchParams) => { const { limit, offset } = page(q); return { data: rows.slice(offset, offset + limit), total: rows.length, limit, offset }; };

export async function handleApi(ctx: EngineCtx, key: ApiKey, method: string, path: string, query: URLSearchParams, body: any): Promise<any> {
  const seg = path.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  const site = await ctx.store.getSite(ctx.siteId);
  if (!site) throw new ApiError(404, 'This site is not published yet. Publish it to use the API.');
  const shape = seg.length === 1 ? `/${seg[0]}` : seg.length === 2 ? `/${seg[0]}/:id` : seg.length === 3 && seg[0] === 'collections' && seg[2] === 'items' ? '/collections/:slug/items' : '/' + seg.join('/');
  const route = `${method} ${shape}`;

  switch (route) {
    case 'GET /site':
      need(key, 'read:content');
      return { id: site.id, name: site.name, description: site.description, language: site.settings.language, languages: biz(site).i18n.languages, pages: site.pages.map((p) => ({ id: p.id, title: p.title, path: p.path, seo: p.seo })), theme: site.theme };
    case 'GET /posts':
      need(key, 'read:content');
      return list(site.collections.posts.filter((p) => !p.membersOnly).map(({ content, ...p }) => ({ ...p, content })), query);
    case 'GET /posts/:id': {
      need(key, 'read:content');
      const p = site.collections.posts.find((x) => x.id === seg[1] || x.slug === seg[1]);
      if (!p || p.membersOnly) throw new ApiError(404, 'Post not found.');
      return p;
    }
    case 'GET /collections':
      need(key, 'read:content');
      return { data: biz(site).cms.collections.map((c) => ({ id: c.id, name: c.name, slug: c.slug, fields: c.fields, items: c.items.filter((i) => i.status === 'published').length })) };
    case 'GET /collections/:slug/items': {
      need(key, 'read:content');
      const c = biz(site).cms.collections.find((x) => x.slug === seg[1] || x.id === seg[1]);
      if (!c) throw new ApiError(404, 'Collection not found.');
      return list(c.items.filter((i) => i.status === 'published').map((i) => ({ id: i.id, slug: i.slug, ...i.data })), query);
    }
    case 'GET /products':
      need(key, 'read:products');
      return list(site.collections.products.map(publicProduct), query);
    case 'GET /products/:id': {
      need(key, 'read:products');
      const p = site.collections.products.find((x) => x.id === seg[1] || x.sku === seg[1]);
      if (!p) throw new ApiError(404, 'Product not found.');
      return publicProduct(p);
    }
    case 'PATCH /products/:id': {
      need(key, 'write:products');
      const p = site.collections.products.find((x) => x.id === seg[1] || x.sku === seg[1]);
      if (!p) throw new ApiError(404, 'Product not found.');
      const patch: Record<string, any> = {};
      if (body?.price !== undefined) { const v = Number(body.price); if (!(v >= 0 && v < 1e8)) throw new ApiError(422, 'price must be a positive number.'); patch.price = Math.round(v * 100) / 100; }
      if (body?.stock !== undefined) { if (body.stock !== null && !(Number.isInteger(body.stock) && body.stock >= 0)) throw new ApiError(422, 'stock must be a whole number or null (unlimited).'); patch.stock = body.stock; }
      if (body?.inStock !== undefined) { if (typeof body.inStock !== 'boolean') throw new ApiError(422, 'inStock must be true or false.'); patch.inStock = body.inStock; }
      if (!Object.keys(patch).length) throw new ApiError(422, 'Send at least one of: price, stock, inStock.');
      await ctx.store.updateCatalog(ctx.siteId, (x) => ({ ...x, collections: { ...x.collections, products: x.collections.products.map((y) => (y.id === p.id ? { ...y, ...patch } : y)) } }));
      return publicProduct({ ...p, ...patch });
    }
    case 'GET /orders': {
      need(key, 'read:orders');
      const status = query.get('status');
      const rows = (await ctx.store.list<Order>(ctx.siteId, 'order')).filter((o) => !status || o.data.status === status);
      return list(rows.map((o) => { const { accessToken, ...d } = o.data; return { id: o.id, createdAt: o.createdAt, ...d }; }), query);
    }
    case 'GET /orders/:id': {
      need(key, 'read:orders');
      const o = (await ctx.store.list<Order>(ctx.siteId, 'order')).find((x) => x.id === seg[1] || String(x.data.number) === seg[1]);
      if (!o) throw new ApiError(404, 'Order not found.');
      const { accessToken, ...d } = o.data;
      return { id: o.id, createdAt: o.createdAt, ...d };
    }
    case 'GET /contacts': {
      need(key, 'read:contacts');
      const tag = query.get('tag');
      const rows = (await ctx.store.list<Contact>(ctx.siteId, 'contact')).filter((c) => !tag || c.data.tags.includes(tag));
      return list(rows.map((c) => ({ id: c.id, createdAt: c.createdAt, ...c.data })), query);
    }
    case 'POST /contacts': {
      need(key, 'write:contacts');
      const email = String(body?.email ?? '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ApiError(422, 'A valid email is required.');
      const tags = Array.isArray(body?.tags) ? body.tags.map((t: unknown) => String(t).slice(0, 40)).slice(0, 20) : [];
      const rec = await upsertContact(ctx, { email, name: String(body?.name ?? '').slice(0, 120), phone: String(body?.phone ?? '').slice(0, 40), source: 'api', tags, optIn: body?.marketingOptIn === true });
      return { id: rec.id, ...rec.data };
    }
    case 'GET /bookings': {
      need(key, 'read:bookings');
      const from = query.get('from');
      const rows = (await ctx.store.list<Booking>(ctx.siteId, 'booking')).filter((b) => !from || b.data.start >= from);
      return list(rows.map((b) => { const { token, ...d } = b.data; return { id: b.id, createdAt: b.createdAt, ...d }; }), query);
    }
    default:
      throw new ApiError(404, `No endpoint for ${method} /${seg.join('/')}. See the developer docs for available endpoints.`);
  }
}

function publicProduct(p: any) {
  return { id: p.id, name: p.name, sku: p.sku ?? null, price: p.price, compareAtPrice: p.compareAtPrice ?? null, currency: p.currency, inStock: p.inStock, stock: p.stock ?? null, category: p.category ?? null, type: p.type ?? 'physical', image: p.image, description: p.description, variants: p.variants ?? [], modifiers: p.modifiers ?? [] };
}

export async function runApi(ctx: EngineCtx, key: ApiKey, method: string, path: string, query: URLSearchParams, body: any) {
  try { return { status: method === 'POST' ? 201 : 200, body: await handleApi(ctx, key, method, path, query, body) }; }
  catch (e: any) {
    if (e instanceof ApiError) return { status: e.status, body: { error: e.message } };
    if (e instanceof BizError) return { status: 422, body: { error: e.message } };
    throw e;
  }
}

/** Endpoint reference shown in the docs and API explorer. */
export const API_ENDPOINTS: { method: 'GET' | 'POST' | 'PATCH'; path: string; scope: ApiScope; description: string; example?: string }[] = [
  { method: 'GET', path: '/site', scope: 'read:content', description: 'Site name, languages, pages and theme.' },
  { method: 'GET', path: '/posts', scope: 'read:content', description: 'Published blog posts (paginate with ?limit=&offset=).' },
  { method: 'GET', path: '/posts/{id-or-slug}', scope: 'read:content', description: 'One blog post.' },
  { method: 'GET', path: '/collections', scope: 'read:content', description: 'CMS collections and their fields.' },
  { method: 'GET', path: '/collections/{slug}/items', scope: 'read:content', description: 'Published items in a collection.' },
  { method: 'GET', path: '/products', scope: 'read:products', description: 'Products with prices, stock, variants and add-ons.' },
  { method: 'GET', path: '/products/{id-or-sku}', scope: 'read:products', description: 'One product.' },
  { method: 'PATCH', path: '/products/{id-or-sku}', scope: 'write:products', description: 'Update price, stock or inStock — e.g. sync from your inventory system.', example: '{ "stock": 24, "price": 199 }' },
  { method: 'GET', path: '/orders', scope: 'read:orders', description: 'Orders, newest first (?status=paid).' },
  { method: 'GET', path: '/orders/{id-or-number}', scope: 'read:orders', description: 'One order.' },
  { method: 'GET', path: '/contacts', scope: 'read:contacts', description: 'CRM contacts (?tag=customer).' },
  { method: 'POST', path: '/contacts', scope: 'write:contacts', description: 'Create or update a contact by email.', example: '{ "email": "thandi@example.com", "name": "Thandi M", "tags": ["wholesale"] }' },
  { method: 'GET', path: '/bookings', scope: 'read:bookings', description: 'Bookings (?from=2026-12-01).' },
];
