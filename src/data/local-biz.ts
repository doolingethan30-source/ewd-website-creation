/** Demo-mode business persistence: runs the real engine against browser storage. */
import { createBlock, uid } from '@/core/blocks';
import { biz, defaultBusiness, splitPublic } from '@/core/biz/defaults';
import { dispatch, formSubmitted, markBookingPaid, markOrderPaid, markRsvpPaid, type BizStore, type EngineCtx } from '@/core/biz/engine';
import { ownerOp } from '@/core/biz/owner';
import { parseKey, runApi } from '@/core/api';
import { moduleActive } from '@/core/modules';
import { PLANS } from '@/core/plans';
import { BizError } from '@/core/biz/pricing';
import type { BizRecord, Booking, Order, Rsvp, TeamMember } from '@/core/biz/types';
import type { Site } from '@/core/types';
import { load, me, save, wait, type DB } from './local-repo';
import { RepoError, type Repo } from './repo';

const now = () => new Date().toISOString();

function store(): BizStore {
  return {
    async list(siteId, kind) { return load().records.filter((r) => r.siteId === siteId && r.kind === kind).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) as any; },
    async put(siteId, kind, data, id) {
      const db = load();
      const existing = id ? db.records.find((r) => r.id === id) : undefined;
      if (existing) { existing.data = structuredClone(data); existing.updatedAt = now(); save(); return structuredClone(existing) as any; }
      const rec: BizRecord = { id: id ?? uid(kind.slice(0, 3)), siteId, kind, data: structuredClone(data), createdAt: now(), updatedAt: now() };
      db.records.push(rec); save();
      return structuredClone(rec) as any;
    },
    async remove(id) { const db = load(); db.records = db.records.filter((r) => r.id !== id); save(); },
    async getSite(siteId) {
      const db = load();
      return (Object.values(db.published).find((s) => s.id === siteId) as Site | undefined) ?? null;
    },
    async getPrivate(siteId) { return load().privates[siteId] ?? null; },
    async updateCatalog(siteId, fn) {
      const db = load();
      const draft = db.sites.find((s) => s.id === siteId);
      if (draft) Object.assign(draft, fn(draft));
      const slug = Object.keys(db.published).find((k) => db.published[k].id === siteId);
      if (slug) db.published[slug] = fn(db.published[slug]);
      save();
    },
  };
}

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('');
async function sha(s: string) { return hex(await crypto.subtle.digest('SHA-256', enc.encode(s))); }
const ALNUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
function randomString(n: number) { const r = crypto.getRandomValues(new Uint32Array(n)); return Array.from(r, (x) => ALNUM[x % ALNUM.length]).join(''); }

function ctxFor(siteId: string): EngineCtx {
  const db = load();
  const site = db.sites.find((s) => s.id === siteId);
  const owner = site ? db.users.find((u) => u.id === site.ownerId) : undefined;
  return {
    store: store(), siteId, ownerEmail: owner?.email,
    baseUrl: `https://${site?.slug ?? 'site'}.ewdmarketing.co.za`,
    // Demo: messages are recorded in the outbox (status "demo"), never actually sent.
    messenger: { send: async () => ({ status: 'demo' as const }) },
    payments: { mode: 'demo', ready: true, create: async () => null },
    // Demo: the assistant answers with a built-in keyword responder (no AI call, no credits).
    chat: {
      async begin() { return owner && (owner.plan === 'pro' || owner.plan === 'business') ? { ok: true } : { ok: false, reason: 'plan' }; },
      async reply(_system, messages, s) { await wait(500); return (await import('@/core/biz/chat')).demoChatReply(s, messages[messages.length - 1].content); },
      async charge() { const d = load(); const u = d.users.find((x) => x.id === owner?.id); if (u) { u.aiCreditsUsed += 1; save(); } },
    },
    crypto: {
      async hashPassword(pw, salt) { const s = salt ?? uid('s'); return { hash: await sha(s + ':' + pw), salt: s }; },
      async sign(payload) { const body = btoa(JSON.stringify(payload)); return `${body}.${(await sha('demo-secret' + body)).slice(0, 32)}`; },
      async verify(token) {
        const [body, sig] = token.split('.');
        if (!body || sig !== (await sha('demo-secret' + body)).slice(0, 32)) return null;
        const p = JSON.parse(atob(body));
        return Number(p.exp) > Date.now() ? p : null;
      },
      sha256: sha,
      random: randomString,
    },
  };
}

function assertOwner(siteId: string) {
  const db = load(); const u = me(db);
  const s = db.sites.find((x) => x.id === siteId);
  if (!s || s.ownerId !== u.id) throw new RepoError('Site not found.', 'not_found');
}

const wrap = async <T,>(fn: () => Promise<T>) => {
  try { return await fn(); } catch (e: any) { if (e instanceof BizError) throw new RepoError(e.message, e.code === 'auth' ? 'auth' : e.code === 'not_found' ? 'not_found' : 'validation'); throw e; }
};

export async function localFormHook(siteId: string, form: string, data: Record<string, string>) {
  try { await formSubmitted(ctxFor(siteId), { form, data }); } catch { /* CRM capture is best-effort */ }
}

export const localBizMethods: Pick<Repo, 'listRecords' | 'saveRecord' | 'deleteRecord' | 'bizOp' | 'siteAction' | 'listTeam' | 'inviteTeam' | 'updateTeam' | 'removeTeam' | 'apiRequest'> = {
  async listRecords(siteId, kind) { assertOwner(siteId); return store().list(siteId, kind); },
  async saveRecord(siteId, kind, data, id) { assertOwner(siteId); return store().put(siteId, kind, data, id); },
  async deleteRecord(siteId, id) { assertOwner(siteId); await store().remove(id); },
  async bizOp(siteId, op, payload) { assertOwner(siteId); return wrap(() => ownerOp(ctxFor(siteId), op, payload ?? {}, me(load()).plan)); },
  async apiRequest(method, path, rawKey, body) {
    await wait(150);
    const parsed = parseKey('Bearer ' + rawKey.trim());
    if (!parsed) return { status: 401, body: { error: 'Missing or malformed API key. Use: Authorization: Bearer ewd_live_…' } };
    const db = load();
    const hash = await sha(parsed.key);
    const hit = db.records.find((r) => r.kind === 'apikey' && r.data.prefix === parsed.prefix && r.data.hash === hash && !r.data.revoked);
    if (!hit) return { status: 401, body: { error: 'Invalid or revoked API key.' } };
    const site = db.sites.find((x) => x.id === hit.siteId); const owner = site && db.users.find((u) => u.id === site.ownerId);
    if (!site || !owner || !moduleActive(site, 'developers', owner.plan)) return { status: 403, body: { error: 'The developer platform is not enabled for this site (Pro plan).' } };
    hit.data = { ...hit.data, lastUsedAt: now() }; save();
    const [p, q = ''] = path.split('?');
    return runApi(ctxFor(hit.siteId), hit.data, method, p, new URLSearchParams(q), body);
  },
  async siteAction(siteId, action, payload) {
    await wait(250);
    const ctx = ctxFor(siteId);
    return wrap(async () => {
      if (action === 'demo_pay') {
        // Demo stand-in for the Stripe/PayFast webhook.
        const { kind, id } = payload as { kind: 'order' | 'booking' | 'rsvp' | 'paylink'; id: string };
        if (kind === 'paylink') return (await import('@/core/biz/paylinks')).markPayLinkPaid(ctx, id, { provider: 'demo', ref: 'demo-' + Date.now() });
        if (kind === 'order') return markOrderPaid(ctx, id, { provider: 'demo', ref: 'demo-' + Date.now() });
        if (kind === 'booking') { const b = (await ctx.store.list<Booking>(siteId, 'booking')).find((x) => x.id === id); return markBookingPaid(ctx, id, b?.data.deposit ?? 0); }
        return markRsvpPaid(ctx, id);
      }
      return dispatch(ctx, action, payload) as any;
    });
  },
  async listTeam() { const db = load(); const u = me(db); return db.team.filter((t) => t.ownerId === u.id); },
  async inviteTeam(email, role) {
    const db = load(); const u = me(db);
    if (u.isGuest) throw new RepoError('Create a free account to invite your team.', 'signup');
    email = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new RepoError('Enter a valid email.', 'validation');
    if (db.team.some((t) => t.ownerId === u.id && t.email === email)) throw new RepoError('That person is already on your team.', 'validation');
    const lim = PLANS[u.plan].limits.collaborators;
    if (db.team.filter((t) => t.ownerId === u.id).length >= lim) throw new RepoError(lim ? `Your ${PLANS[u.plan].name} plan includes ${lim} collaborator${lim === 1 ? '' : 's'}. Upgrade to invite more.` : 'Collaborators are available on Starter, Pro and Business.', 'limit');
    const t = { id: uid('tm'), ownerId: u.id, email, role, status: 'invited' as const, invitedAt: now() };
    db.team.push(t); save();
    return t;
  },
  async updateTeam(id, role) { const db = load(); const t = db.team.find((x) => x.id === id); if (t) { t.role = role; save(); } },
  async removeTeam(id) { const db = load(); db.team = db.team.filter((x) => x.id !== id); save(); },
};

// ---------- Demo seed ----------
export function seedDemoBusiness(db: DB, sites: { store: Site; stay: Site; church: Site }, ownerId: string) {
  const { store: shop, stay, church } = sites;
  const d = () => defaultBusiness();
  // Store: categories, variants, stock
  shop.business = { ...biz(shop), commerce: { ...d().commerce, categories: ['Bags', 'Home', 'Stationery'] } };
  const cat = ['Bags', 'Home', 'Home', 'Home', 'Bags', 'Stationery'];
  shop.collections.products = shop.collections.products.map((p, i) => ({
    ...p, category: cat[i] ?? 'Home', stock: i === 3 ? 3 : 25, type: 'physical' as const,
    compareAtPrice: i === 0 ? 1099 : undefined, featured: i < 3,
    ...(i === 0 ? { variantLabel: 'Colour', variants: [{ id: 'v-olive', name: 'Olive', price: 899, stock: 8 }, { id: 'v-sand', name: 'Sand', price: 899, stock: 2 }, { id: 'v-ink', name: 'Ink', price: 949, stock: 0 }] } : {}),
  }));
  shop.collections.products.push({ id: uid('prod'), name: 'Field Guide (PDF)', price: 149, currency: 'ZAR', description: 'Instant digital download.', image: shop.collections.products[5].image, inStock: true, category: 'Stationery', type: 'digital', stock: null });
  // Guesthouse: rooms + spa appointments with staff
  stay.business = {
    ...biz(stay),
    bookings: {
      ...d().bookings,
      staff: [
        { id: 'st-lerato', name: 'Lerato', role: 'Spa therapist', photo: '', bio: '', hours: { 1: ['09:00', '17:00'], 2: ['09:00', '17:00'], 3: ['09:00', '17:00'], 4: ['09:00', '17:00'], 5: ['09:00', '17:00'], 6: ['09:00', '13:00'] } },
        { id: 'st-james', name: 'James', role: 'Massage therapist', photo: '', bio: '', hours: { 2: ['10:00', '18:00'], 3: ['10:00', '18:00'], 4: ['10:00', '18:00'], 5: ['10:00', '18:00'], 6: ['10:00', '15:00'] } },
      ],
      services: [
        { id: 'svc-deluxe', name: 'Deluxe Room', description: 'King bed, garden view, breakfast included.', kind: 'room', duration: 0, price: 1350, deposit: 400, capacity: 4, staffIds: [], schedule: [], bufferMinutes: 0, active: true },
        { id: 'svc-standard', name: 'Standard Room', description: 'Queen bed, breakfast included.', kind: 'room', duration: 0, price: 950, deposit: 300, capacity: 6, staffIds: [], schedule: [], bufferMinutes: 0, active: true },
        { id: 'svc-massage', name: '60-min Massage', description: 'Full-body relaxation massage.', kind: 'appointment', duration: 60, price: 650, deposit: 0, capacity: 1, staffIds: ['st-lerato', 'st-james'], schedule: [], bufferMinutes: 15, active: true },
        { id: 'svc-dinner', name: 'Dinner reservation', description: 'Three-course set menu in our garden restaurant.', kind: 'table', duration: 90, price: 0, deposit: 0, capacity: 24, staffIds: [], schedule: [], bufferMinutes: 0, active: true },
      ],
    },
  };
  // Church: events, members, course
  church.business = {
    ...biz(church),
    members: { enabled: true, allowSignup: true, welcome: 'Join our online family to access sermon notes and courses.' },
    events: [
      { id: 'ev-camp', title: 'Youth Winter Camp', description: 'Three days of worship, teaching and adventure for grades 8–12.', start: new Date(Date.now() + 21 * 864e5).toISOString().slice(0, 16), end: new Date(Date.now() + 23 * 864e5).toISOString().slice(0, 16), venue: 'Riverside Lodge, Kimberley', image: church.pages[0].blocks[1]?.props.image ?? '', tickets: [{ id: 'tk-camp', name: 'Camper', price: 450, quantity: 80 }, { id: 'tk-leader', name: 'Leader', price: 0, quantity: 12 }], rsvpOnly: false, status: 'published' },
      { id: 'ev-night', title: 'Worship Night', description: 'An evening of worship and prayer. Everyone welcome.', start: new Date(Date.now() + 6 * 864e5).toISOString().slice(0, 10) + 'T18:30', end: new Date(Date.now() + 6 * 864e5).toISOString().slice(0, 10) + 'T21:00', venue: 'Main auditorium', image: '', tickets: [{ id: 'tk-free', name: 'Free RSVP', price: 0, quantity: 300 }], rsvpOnly: true, status: 'published' },
    ],
    courses: [{ id: 'crs-alpha', title: 'Foundations of Faith', description: 'A six-week journey through the basics of following Jesus.', image: '', price: 0, status: 'published', lessons: [
      { id: 'ls-1', title: 'Who is Jesus?', content: 'Read Mark 1. What stands out to you about how Jesus begins his ministry?\n\nReflection: write down one question you want answered this week.', videoUrl: '', minutes: 12 },
      { id: 'ls-2', title: 'Prayer', content: 'Prayer is conversation with God. This week, try praying for five minutes each morning.', videoUrl: '', minutes: 10 },
      { id: 'ls-3', title: 'The Bible', content: 'Learn how the Bible fits together and start a simple reading plan.', videoUrl: '', minutes: 15 },
    ] }],
  };
  church.pages.push({ id: uid('p'), title: 'Members', path: '/members', access: 'members', seo: { title: `Members | ${church.name}`, description: 'Members area' }, blocks: [
    church.pages[0].blocks[0],
    { id: uid(), type: 'courses', props: { title: 'Your courses' }, style: { paddingY: 'lg', background: 'default' } },
    church.pages[0].blocks[church.pages[0].blocks.length - 1],
  ] });

  // Records
  const t = (daysAgo: number) => new Date(Date.now() - daysAgo * 864e5).toISOString();
  const rec = (siteId: string, kind: any, data: any, daysAgo = 0): BizRecord => ({ id: uid(kind.slice(0, 3)), siteId, kind, data, createdAt: t(daysAgo), updatedAt: t(daysAgo) });
  const people = [['Sipho Nkosi', 'sipho@example.com', '+27 82 555 0101'], ['Marike Venter', 'marike@example.com', '+27 83 555 0102'], ['Aisha Patel', 'aisha@example.com', '+27 84 555 0103'], ['Johan Botha', 'johan@example.com', '+27 72 555 0104'], ['Naledi Mokoena', 'naledi@example.com', '+27 71 555 0105']];
  const contacts = people.map(([name, email, phone], i) => rec(shop.id, 'contact', { name, email, phone, tags: i < 3 ? ['customer', 'newsletter'] : ['lead'], source: i < 3 ? 'checkout' : 'form:Contact', notes: '', points: i < 3 ? 40 + i * 25 : 0, totalSpent: i < 3 ? 899 + i * 450 : 0, orders: i < 3 ? 1 + (i % 2) : 0, lastSeen: t(i), marketingOptIn: i < 4 }, 20 - i * 3));
  db.records.push(...contacts);
  const P = shop.collections.products;
  const orderData = (i: number, status: Order['status'], items: [number, number][], daysAgo: number): BizRecord => {
    const c = contacts[i % 3];
    const lines = items.map(([pi, qty]) => ({ productId: P[pi].id, name: P[pi].name, price: P[pi].price, qty, type: 'physical' as const }));
    const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
    const shipping = subtotal >= 800 ? 0 : 99;
    const total = subtotal + shipping;
    return rec(shop.id, 'order', { number: 1001 + db.records.filter((r) => r.kind === 'order').length, contactId: c.id, name: c.data.name, email: c.data.email, phone: c.data.phone, items: lines, subtotal, discount: 0, giftCard: 0, shipping, tax: Math.round((total - total / 1.15) * 100) / 100, total, currency: 'ZAR', shippingMethod: 'Standard delivery', address: '12 Du Toitspan Rd, Kimberley', status, payment: { provider: status === 'pending' ? 'none' : 'payfast', ref: 'pf_' + i }, downloads: [], notes: '', accessToken: uid('tok') } satisfies Order, daysAgo);
  };
  for (const [i, st, items, ago] of [[0, 'fulfilled', [[0, 1]], 18], [1, 'paid', [[1, 2], [3, 1]], 9], [2, 'fulfilled', [[2, 1], [4, 1]], 6], [0, 'paid', [[5, 3]], 2], [1, 'pending', [[1, 1]], 0]] as const) db.records.push(orderData(i, st, items as any, ago));
  db.records.push(
    rec(shop.id, 'coupon', { code: 'WELCOME10', type: 'percent', value: 10, minSpend: 0, usageLimit: 0, used: 4, expiresAt: '', active: true }, 30),
    rec(shop.id, 'coupon', { code: 'FREESHIP', type: 'free_shipping', value: 0, minSpend: 300, usageLimit: 100, used: 12, expiresAt: '', active: true }, 30),
    rec(shop.id, 'giftcard', { code: 'GIFT-DEMO500', initial: 500, balance: 500, recipient: 'naledi@example.com', active: true }, 10),
    rec(shop.id, 'cart', { email: 'johan@example.com', name: 'Johan Botha', items: [{ productId: P[2].id, name: P[2].name, price: P[2].price, qty: 1, type: 'physical' }], total: P[2].price, token: uid('cart') }, 1),
    rec(shop.id, 'download', { productId: P[P.length - 1].id, name: 'Field Guide.pdf', url: 'https://example.com/downloads/field-guide.pdf' }, 30),
    rec(shop.id, 'deal', { title: 'Corporate gifting — 40 hampers', contactId: contacts[3].id, value: 18000, stage: 'proposal', notes: '' }, 5),
    rec(shop.id, 'deal', { title: 'Café wholesale mugs', contactId: contacts[4].id, value: 6500, stage: 'qualified', notes: '' }, 3),
    rec(shop.id, 'deal', { title: 'Wedding favours', contactId: contacts[2].id, value: 4200, stage: 'won', notes: '' }, 12),
    rec(shop.id, 'invoice', { type: 'invoice', number: 'INV-0001', contactId: contacts[3].id, clientName: 'Johan Botha', clientEmail: 'johan@example.com', items: [{ id: 'l1', description: 'Branded hampers (deposit)', qty: 1, price: 9000 }], taxRate: 15, status: 'sent', issueDate: t(4).slice(0, 10), dueDate: t(-10).slice(0, 10), notes: 'EFT: FNB 62000000000, ref INV-0001', payments: [] }, 4),
    rec(shop.id, 'automation', { name: 'Welcome new subscribers', trigger: 'tag_added', tagFilter: 'newsletter', active: true, runs: 3, steps: [{ type: 'email', subject: 'Welcome to {{site}}, {{name}}!', body: 'Hi {{name}},\n\nThanks for joining us. Here is 10% off your first order: WELCOME10' }, { type: 'wait', hours: 72 }, { type: 'email', subject: 'Our bestsellers', body: 'Hi {{name}}, here are the pieces our customers love most.' }] }, 25),
    rec(shop.id, 'automation', { name: 'Recover abandoned carts', trigger: 'cart_abandoned', tagFilter: '', active: true, runs: 1, steps: [{ type: 'wait', hours: 24 }, { type: 'email', subject: 'Still thinking it over?', body: 'Hi {{name}}, use FREESHIP for free delivery today.' }] }, 25),
    rec(shop.id, 'campaign', { name: 'Spring collection', subject: 'New in: the spring collection', body: 'Hi {{name}},\n\nFresh linen, new mugs and a limited run of weekenders.', audienceTag: 'newsletter', status: 'sent', sentAt: t(7), recipients: 3 }, 8),
  );
  const ymd = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  db.records.push(
    rec(stay.id, 'booking', { serviceId: 'svc-deluxe', serviceName: 'Deluxe Room', start: `${ymd(3)}T14:00`, end: `${ymd(5)}T10:00`, seats: 1, contactId: '', name: 'Sipho Nkosi', email: 'sipho@example.com', phone: '+27 82 555 0101', notes: 'Late arrival', status: 'confirmed', price: 2700, deposit: 800, paid: 800, token: uid('bk') } satisfies Booking, 2),
    rec(stay.id, 'booking', { serviceId: 'svc-massage', serviceName: '60-min Massage', staffId: 'st-lerato', staffName: 'Lerato', start: `${ymd(1)}T10:00`, end: `${ymd(1)}T11:00`, seats: 1, contactId: '', name: 'Marike Venter', email: 'marike@example.com', phone: '', notes: '', status: 'confirmed', price: 650, deposit: 0, paid: 0, token: uid('bk') } satisfies Booking, 1),
    rec(stay.id, 'booking', { serviceId: 'svc-dinner', serviceName: 'Dinner reservation', start: `${ymd(2)}T19:00`, end: `${ymd(2)}T20:30`, seats: 4, contactId: '', name: 'Aisha Patel', email: 'aisha@example.com', phone: '', notes: 'Anniversary', status: 'pending', price: 0, deposit: 0, paid: 0, token: uid('bk') } satisfies Booking, 0),
    rec(church.id, 'rsvp', { eventId: 'ev-camp', eventTitle: 'Youth Winter Camp', ticketTypeId: 'tk-camp', ticketName: 'Camper', qty: 2, name: 'Naledi Mokoena', email: 'naledi@example.com', contactId: '', code: 'EWD-K7Q2PA', status: 'paid', amount: 900 } satisfies Rsvp, 3),
  );
  // Business blocks on the demo sites
  const before = (site: Site, path: string, block: ReturnType<typeof createBlock>) => { const pg = site.pages.find((p) => p.path === path); if (pg) pg.blocks.splice(pg.blocks.length - 1, 0, block); };
  before(stay, '/rooms', createBlock('booking', { title: 'Book your stay', subtitle: 'Live availability for rooms, spa treatments and dinner.' }));
  before(stay, '/', createBlock('booking', { title: 'Reserve in seconds', subtitle: 'Rooms, massages and dinner — confirmed instantly.' }));
  before(church, '/', createBlock('events', { title: 'Coming up' }));
  before(church, '/', createBlock('members', { title: 'Join our online family', subtitle: 'Members get sermon notes and free courses.' }));
  void ownerId; void ({} as TeamMember);
  return [shop, stay, church].map((s) => ({ s, pub: splitPublic(s) }));
}
