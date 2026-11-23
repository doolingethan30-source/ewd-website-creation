/**
 * Business engine — the single implementation of every customer-facing business action
 * (checkout, bookings, RSVPs, newsletter, members, automations). It runs on the server
 * in production (Supabase store, real email/SMS, Stripe/PayFast) and in the browser in
 * demo mode (local store, messages recorded in the outbox). Same rules either way.
 */
import type { Site } from '../types';
import { biz, mergePrivate, money, type PrivateContent } from './defaults';
import { BizError, code, computeTotals, resolveItems, type CartLine } from './pricing';
import { addDays, addMinutes, computeSlots, localNow, nights, prettyTime, roomAvailable } from './slots';
import type {
  Automation, AutomationStep, AutomationTrigger, BizRecord, Booking, Cart, Contact, Coupon, Download, GiftCard, Job,
  Member, Order, OutboxMessage, RecordKind, ReviewRecord, Rsvp, WaitlistEntry, Webhook, WebhookDelivery, WebhookEvent,
} from './types';

export interface BizStore {
  list<T = any>(siteId: string, kind: RecordKind): Promise<BizRecord<T>[]>;
  put<T = any>(siteId: string, kind: RecordKind, data: T, id?: string): Promise<BizRecord<T>>;
  remove(id: string): Promise<void>;
  /** Latest published (public) snapshot used to price & validate. */
  getSite(siteId: string): Promise<Site | null>;
  /** Members-only content for the site. */
  getPrivate(siteId: string): Promise<PrivateContent | null>;
  /** Apply a catalogue change (stock) to both the draft and published snapshot. */
  updateCatalog(siteId: string, fn: (s: Site) => Site): Promise<void>;
}

export interface Messenger { send(m: { channel: 'email' | 'sms'; to: string; subject: string; body: string }): Promise<{ status: OutboxMessage['status']; error?: string }> }

export interface Crypto {
  hashPassword(password: string, salt?: string): Promise<{ hash: string; salt: string }>;
  sign(payload: Record<string, string>): Promise<string>;
  verify(token: string): Promise<Record<string, string> | null>;
  sha256(text: string): Promise<string>;
  /** Cryptographically random alphanumeric string. */
  random(length: number): string;
}

export interface Payments {
  mode: 'demo' | 'live';
  /** True when online payment is set up (the owner connected PayFast). Absent means unknown. */
  ready?: boolean;
  /** Returns how the customer pays (redirect / form post) or null when no provider is configured. */
  create(input: { kind: 'order' | 'booking' | 'rsvp' | 'paylink'; id: string; siteId: string; amount: number; currency: string; description: string; email: string; returnUrl: string }): Promise<{ redirectUrl?: string; form?: { action: string; fields: Record<string, string> } } | null>;
}

/** Outbound HTTP for webhooks. Absent in demo mode, where deliveries are recorded but not sent. */
export interface Hooks { deliver(input: { url: string; body: string; secret: string }): Promise<{ status: number; ok: boolean; error?: string }> }

export interface EngineCtx { store: BizStore; messenger: Messenger; crypto: Crypto; payments: Payments; siteId: string; baseUrl: string; ownerEmail?: string; hooks?: Hooks; /** AI chat assistant (absent = assistant offline). */ chat?: import('./chat').ChatAI }

const now = () => new Date().toISOString();
const findOne = async <T,>(ctx: EngineCtx, kind: RecordKind, pred: (d: T) => boolean) => (await ctx.store.list<T>(ctx.siteId, kind)).find((r) => pred(r.data));
const clean = (s: unknown, max = 500) => String(s ?? '').trim().slice(0, max);
const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

async function site(ctx: EngineCtx) {
  const s = await ctx.store.getSite(ctx.siteId);
  if (!s) throw new BizError('This website is not published.', 'not_found');
  return s;
}

export function render(tpl: string, vars: Record<string, string | number | undefined>) {
  return tpl.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => String(vars[k] ?? ''));
}

// ---------- CRM ----------
export async function upsertContact(ctx: EngineCtx, input: { email: string; name?: string; phone?: string; source: string; tags?: string[]; optIn?: boolean }) {
  const email = input.email.trim().toLowerCase();
  const existing = await findOne<Contact>(ctx, 'contact', (c) => c.email === email);
  if (existing) {
    const d = existing.data;
    const tags = Array.from(new Set([...d.tags, ...(input.tags ?? [])]));
    const rec = await ctx.store.put<Contact>(ctx.siteId, 'contact', { ...d, name: d.name || input.name || '', phone: d.phone || input.phone || '', tags, lastSeen: now(), marketingOptIn: d.marketingOptIn || !!input.optIn }, existing.id);
    for (const t of tags.filter((t) => !d.tags.includes(t))) await emit(ctx, 'tag_added', rec.id, { tag: t });
    return rec;
  }
  const rec = await ctx.store.put<Contact>(ctx.siteId, 'contact', { name: input.name ?? '', email, phone: input.phone ?? '', tags: input.tags ?? [], source: input.source, notes: '', points: 0, totalSpent: 0, orders: 0, lastSeen: now(), marketingOptIn: !!input.optIn });
  await log(ctx, rec.id, 'created', `Contact created from ${input.source}`);
  await emit(ctx, 'contact_created', rec.id, {});
  await fireWebhooks(ctx, 'contact.created', { id: rec.id, name: rec.data.name, email, phone: rec.data.phone, source: input.source, tags: rec.data.tags });
  return rec;
}

export async function log(ctx: EngineCtx, contactId: string, type: string, text: string, ref?: string) {
  await ctx.store.put(ctx.siteId, 'activity', { contactId, type, text, ref });
}

export async function sendMessage(ctx: EngineCtx, m: { channel: 'email' | 'sms'; to: string; subject: string; body: string }, source: string) {
  if (!m.to) return;
  const res = await ctx.messenger.send(m).catch((e) => ({ status: 'failed' as const, error: String(e?.message ?? e) }));
  await ctx.store.put<OutboxMessage>(ctx.siteId, 'outbox', { ...m, status: res.status, error: res.error, source });
}

// ---------- Webhooks ----------
const SLACK_TEXT: Record<WebhookEvent, (d: any, site: string) => string> = {
  'order.created': (d, s) => `🛒 New order #${d.number} on ${s} — ${d.total_formatted}`,
  'order.paid': (d, s) => `💰 Order #${d.number} paid on ${s} — ${d.total_formatted} from ${d.name}`,
  'booking.created': (d, s) => `📅 New booking on ${s}: ${d.service} for ${d.name} (${d.start})`,
  'rsvp.created': (d, s) => `🎟 ${d.name} booked ${d.qty} × ${d.ticket} for ${d.event} (${s})`,
  'contact.created': (d, s) => `👤 New contact on ${s}: ${d.name || d.email}`,
  'form.submitted': (d, s) => `✉️ New “${d.form}” submission on ${s}: ${Object.entries(d.fields ?? {}).map(([k, v]) => `${k}: ${v}`).join(' · ').slice(0, 300)}`,
  'review.submitted': (d, s) => `⭐ ${d.rating}/5 review of ${d.product} on ${s} by ${d.name}: “${String(d.body).slice(0, 200)}”`,
  'member.joined': (d, s) => `🙌 ${d.name || d.email} joined ${s} as a member`,
};

/** Deliver an event to every active webhook subscribed to it. Never throws into the customer flow. */
export async function fireWebhooks(ctx: EngineCtx, event: WebhookEvent, data: Record<string, any>) {
  try {
    const hooks = (await ctx.store.list<Webhook>(ctx.siteId, 'webhook')).filter((h) => h.data.active && h.data.events.includes(event));
    if (!hooks.length) return;
    for (const h of hooks) await deliverWebhook(ctx, h, event, data);
  } catch { /* webhooks must never break checkout or bookings */ }
}

export async function deliverWebhook(ctx: EngineCtx, h: BizRecord<Webhook>, event: WebhookEvent, data: Record<string, any>) {
  const s = await ctx.store.getSite(ctx.siteId);
  const payload = h.data.format === 'slack'
    ? { text: SLACK_TEXT[event](data, s?.name ?? 'your site') }
    : { id: code('evt_', 16), type: event, created: now(), site: { id: ctx.siteId, name: s?.name ?? '' }, data };
  const body = JSON.stringify(payload);
  const t0 = Date.now();
  let res: { status: number | 'demo' | 'error'; ok: boolean; error?: string };
  if (!ctx.hooks) res = { status: 'demo', ok: true };
  else res = await ctx.hooks.deliver({ url: h.data.url, body, secret: h.data.secret }).catch((e) => ({ status: 'error' as const, ok: false, error: String(e?.message ?? e).slice(0, 200) }));
  return ctx.store.put<WebhookDelivery>(ctx.siteId, 'delivery', { webhookId: h.id, event, url: h.data.url.replace(/(https:\/\/[^/]+\/).{6,}/, '$1…'), status: res.status, ok: res.ok, error: res.error, payload: body.slice(0, 4000), durationMs: Date.now() - t0 });
}

// ---------- Automations ----------
export async function emit(ctx: EngineCtx, trigger: AutomationTrigger, contactId: string, context: Record<string, string>) {
  const autos = (await ctx.store.list<Automation>(ctx.siteId, 'automation')).filter((a) => a.data.active && a.data.trigger === trigger);
  for (const a of autos) {
    if (a.data.tagFilter && trigger === 'tag_added' && context.tag !== a.data.tagFilter) continue;
    await ctx.store.put<Automation>(ctx.siteId, 'automation', { ...a.data, runs: a.data.runs + 1 }, a.id);
    await runSteps(ctx, a, contactId, 0, context);
  }
}

async function runSteps(ctx: EngineCtx, a: BizRecord<Automation>, contactId: string, from: number, context: Record<string, string>) {
  const contactRec = (await ctx.store.list<Contact>(ctx.siteId, 'contact')).find((c) => c.id === contactId);
  if (!contactRec) return;
  const s = await ctx.store.getSite(ctx.siteId);
  const vars = { name: contactRec.data.name.split(' ')[0] || 'there', email: contactRec.data.email, site: s?.name ?? '', ...context };
  for (let i = from; i < a.data.steps.length; i++) {
    const step: AutomationStep = a.data.steps[i];
    if (step.type === 'wait') {
      await ctx.store.put<Job>(ctx.siteId, 'job', { automationId: a.id, contactId, step: i + 1, runAt: new Date(Date.now() + step.hours * 36e5).toISOString(), context });
      return;
    }
    if (step.type === 'email') await sendMessage(ctx, { channel: 'email', to: contactRec.data.email, subject: render(step.subject, vars), body: render(step.body, vars) }, `automation:${a.data.name}`);
    if (step.type === 'sms' && contactRec.data.phone) await sendMessage(ctx, { channel: 'sms', to: contactRec.data.phone, subject: '', body: render(step.body, vars) }, `automation:${a.data.name}`);
    if (step.type === 'tag') {
      const c = (await ctx.store.list<Contact>(ctx.siteId, 'contact')).find((x) => x.id === contactId)!;
      if (!c.data.tags.includes(step.tag)) await ctx.store.put<Contact>(ctx.siteId, 'contact', { ...c.data, tags: [...c.data.tags, step.tag] }, c.id);
    }
    if (step.type === 'points') {
      const c = (await ctx.store.list<Contact>(ctx.siteId, 'contact')).find((x) => x.id === contactId)!;
      await ctx.store.put<Contact>(ctx.siteId, 'contact', { ...c.data, points: c.data.points + step.amount }, c.id);
    }
    if (step.type === 'deal') await ctx.store.put(ctx.siteId, 'deal', { title: render(step.title, vars), contactId, value: step.value, stage: 'lead', notes: `Created by automation “${a.data.name}”` });
    if (step.type === 'notify' && ctx.ownerEmail) await sendMessage(ctx, { channel: 'email', to: ctx.ownerEmail, subject: `[${vars.site}] ${render(step.text, vars).slice(0, 80)}`, body: render(step.text, vars) }, `automation:${a.data.name}`);
    await log(ctx, contactId, 'automation', `${a.data.name}: ${step.type}`);
  }
}

/** Run due automation jobs + abandoned-cart recovery + booking reminders. Called by cron (prod) or on dashboard load (demo). */
export async function processDue(ctx: EngineCtx) {
  const t = now();
  let processed = 0;
  for (const j of await ctx.store.list<Job>(ctx.siteId, 'job')) {
    if (j.data.runAt > t) continue;
    await ctx.store.remove(j.id);
    const a = (await ctx.store.list<Automation>(ctx.siteId, 'automation')).find((x) => x.id === j.data.automationId);
    if (a?.data.active) await runSteps(ctx, a, j.data.contactId, j.data.step, j.data.context);
    processed++;
  }
  const s = await ctx.store.getSite(ctx.siteId);
  if (!s) return processed;
  const cfg = biz(s);
  // Abandoned carts
  for (const c of await ctx.store.list<Cart>(ctx.siteId, 'cart')) {
    if (c.data.recoveredOrderId || c.data.remindedAt) continue;
    if (Date.now() - new Date(c.updatedAt).getTime() < cfg.commerce.abandonedCartHours * 36e5) continue;
    await remindCart(ctx, c, s);
    processed++;
  }
  // Booking reminders (24h before)
  const soon = addMinutes(localNow(), 24 * 60);
  for (const b of await ctx.store.list<Booking>(ctx.siteId, 'booking')) {
    if (b.data.remindedAt || b.data.status !== 'confirmed' || b.data.start > soon || b.data.start < localNow()) continue;
    await sendMessage(ctx, { channel: 'email', to: b.data.email, subject: `Reminder: ${b.data.serviceName} ${prettyTime(b.data.start)}`, body: `Hi ${b.data.name.split(' ')[0]},\n\nThis is a reminder of your ${b.data.serviceName} at ${s.name} on ${prettyTime(b.data.start)}.\n\nNeed to change it? ${ctx.baseUrl}?booking=${b.data.token}\n` }, 'booking-reminder');
    if (cfg.bookings.smsReminders && b.data.phone) await sendMessage(ctx, { channel: 'sms', to: b.data.phone, subject: '', body: `${s.name}: reminder of your ${b.data.serviceName} ${prettyTime(b.data.start)}.` }, 'booking-reminder');
    await ctx.store.put<Booking>(ctx.siteId, 'booking', { ...b.data, remindedAt: now() }, b.id);
    processed++;
  }
  return processed;
}

export async function remindCart(ctx: EngineCtx, c: BizRecord<Cart>, s: Site) {
  const list = c.data.items.map((i) => `• ${i.qty} × ${i.name}`).join('\n');
  await sendMessage(ctx, { channel: 'email', to: c.data.email, subject: `You left something behind at ${s.name}`, body: `Hi ${c.data.name.split(' ')[0] || 'there'},\n\nYour cart is waiting:\n${list}\n\nComplete your order: ${ctx.baseUrl}?cart=${c.data.token}\n` }, 'abandoned-cart');
  await ctx.store.put<Cart>(ctx.siteId, 'cart', { ...c.data, remindedAt: now() }, c.id);
  const contact = await upsertContact(ctx, { email: c.data.email, name: c.data.name, source: 'cart' });
  await emit(ctx, 'cart_abandoned', contact.id, { cart_total: money(c.data.total) });
}

// ---------- Commerce ----------
async function couponFor(ctx: EngineCtx, codeStr?: string) {
  if (!codeStr) return undefined;
  const c = await findOne<Coupon>(ctx, 'coupon', (x) => x.code.toUpperCase() === codeStr.trim().toUpperCase());
  return c ? c : null;
}
async function giftFor(ctx: EngineCtx, codeStr?: string) {
  if (!codeStr) return undefined;
  const g = await findOne<GiftCard>(ctx, 'giftcard', (x) => x.code.toUpperCase() === codeStr.trim().toUpperCase());
  return g ? g : null;
}

export async function quote(ctx: EngineCtx, p: { items: CartLine[]; shippingId?: string; coupon?: string; giftCard?: string }) {
  const s = await site(ctx);
  const items = resolveItems(s, p.items);
  const c = await couponFor(ctx, p.coupon);
  const g = await giftFor(ctx, p.giftCard);
  return { items, totals: computeTotals(s, items, { shippingId: p.shippingId, coupon: c === undefined ? undefined : c?.data ?? null, giftCard: g === undefined ? undefined : g?.data ?? null }) };
}

export async function captureCart(ctx: EngineCtx, p: { email: string; name?: string; items: CartLine[]; token?: string }) {
  const email = clean(p.email, 200).toLowerCase();
  if (!validEmail(email) || !p.items?.length) return { ok: false };
  const s = await site(ctx);
  let items;
  try { items = resolveItems(s, p.items); } catch { return { ok: false }; }
  const total = items.reduce((n, i) => n + i.price * i.qty, 0);
  const existing = p.token ? await findOne<Cart>(ctx, 'cart', (c) => c.token === p.token) : await findOne<Cart>(ctx, 'cart', (c) => c.email === email && !c.recoveredOrderId);
  const rec = await ctx.store.put<Cart>(ctx.siteId, 'cart', { email, name: clean(p.name, 120), items, total, token: existing?.data.token ?? code('', 16), recoveredOrderId: existing?.data.recoveredOrderId, remindedAt: existing?.data.remindedAt }, existing?.id);
  return { ok: true, token: rec.data.token };
}

export async function checkout(ctx: EngineCtx, p: { items: CartLine[]; name: string; email: string; phone?: string; address?: string; shippingId?: string; coupon?: string; giftCard?: string; notes?: string; cartToken?: string; optIn?: boolean }) {
  const email = clean(p.email, 200).toLowerCase();
  if (!validEmail(email)) throw new BizError('Enter a valid email address.');
  if (!clean(p.name)) throw new BizError('Enter your name.');
  const s = await site(ctx);
  const cfg = biz(s).commerce;
  if (cfg.orderingHours && !orderingOpen(cfg.orderingHours)) throw new BizError(`We’re not taking orders right now. ${orderingHoursText(cfg.orderingHours)}`, 'unavailable');
  const { items, totals } = await quote(ctx, p);
  if (totals.couponError && p.coupon) throw new BizError(totals.couponError);
  if (totals.giftCardError && p.giftCard) throw new BizError(totals.giftCardError);
  const method = totals.needsShipping ? cfg.shipping.find((x) => x.id === p.shippingId) ?? cfg.shipping[0] : undefined;
  if (method?.kind === 'delivery' && !clean(p.address)) throw new BizError('Enter a delivery address.');
  const contact = await upsertContact(ctx, { email, name: clean(p.name, 120), phone: clean(p.phone, 40), source: 'checkout', optIn: p.optIn });
  const number = 1001 + (await ctx.store.list(ctx.siteId, 'order')).length;
  const order: Order = {
    number, contactId: contact.id, name: clean(p.name, 120), email, phone: clean(p.phone, 40), items,
    subtotal: totals.subtotal, discount: totals.discount, giftCard: totals.giftCard, shipping: totals.shipping, tax: totals.tax, total: totals.total, currency: cfg.currency,
    couponCode: totals.discount || (p.coupon && !totals.couponError) ? p.coupon?.toUpperCase() : undefined, giftCardCode: totals.giftCard ? p.giftCard?.toUpperCase() : undefined,
    shippingMethod: method?.name, address: method?.kind === 'delivery' ? clean(p.address, 400) : undefined,
    status: 'pending', payment: { provider: 'none' }, downloads: [], notes: clean(p.notes, 1000), accessToken: code('', 24),
  };
  const rec = await ctx.store.put<Order>(ctx.siteId, 'order', order);
  await log(ctx, contact.id, 'order', `Placed order #${number} (${money(order.total, order.currency)})`, rec.id);
  await fireWebhooks(ctx, 'order.created', orderPayload(rec.id, order));
  if (p.cartToken) {
    const cart = await findOne<Cart>(ctx, 'cart', (c) => c.token === p.cartToken);
    if (cart) await ctx.store.put<Cart>(ctx.siteId, 'cart', { ...cart.data, recoveredOrderId: rec.id }, cart.id);
  }
  if (order.total <= 0) {
    await markOrderPaid(ctx, rec.id, { provider: 'manual', ref: 'zero-total' });
    return { orderId: rec.id, number, token: order.accessToken, total: 0, paid: true };
  }
  if (ctx.payments.mode === 'demo') return { orderId: rec.id, number, token: order.accessToken, total: order.total, demo: true };
  const pay = await ctx.payments.create({ kind: 'order', id: rec.id, siteId: ctx.siteId, amount: order.total, currency: order.currency, description: `${s.name} order #${number}`, email, returnUrl: `${ctx.baseUrl}?order=${order.accessToken}` });
  if (!pay) {
    await ctx.store.put<Order>(ctx.siteId, 'order', { ...order, payment: { provider: 'manual' } }, rec.id);
    await sendMessage(ctx, { channel: 'email', to: email, subject: `Order #${number} received — ${s.name}`, body: `Thanks ${order.name.split(' ')[0]}! We received order #${number} for ${money(order.total, order.currency)}. ${s.name} will contact you with payment details.` }, 'order');
    return { orderId: rec.id, number, token: order.accessToken, total: order.total, manual: true };
  }
  return { orderId: rec.id, number, token: order.accessToken, total: order.total, payment: pay };
}

export async function markOrderPaid(ctx: EngineCtx, orderId: string, payment: Order['payment']) {
  const rec = (await ctx.store.list<Order>(ctx.siteId, 'order')).find((o) => o.id === orderId);
  if (!rec || rec.data.status !== 'pending') return rec;
  const s = await site(ctx);
  const o = rec.data;
  // Stock
  await ctx.store.updateCatalog(ctx.siteId, (x) => ({ ...x, collections: { ...x.collections, products: x.collections.products.map((p) => {
    const lines = o.items.filter((i) => i.productId === p.id);
    if (!lines.length) return p;
    let next = { ...p };
    for (const l of lines) {
      if (l.variantId && next.variants) next = { ...next, variants: next.variants.map((v) => (v.id === l.variantId && v.stock !== null ? { ...v, stock: Math.max(0, v.stock - l.qty) } : v)) };
      else if (typeof next.stock === 'number') next = { ...next, stock: Math.max(0, next.stock - l.qty) };
    }
    return next;
  }) } }));
  // Coupon & gift card
  if (o.couponCode) { const c = await couponFor(ctx, o.couponCode); if (c) await ctx.store.put<Coupon>(ctx.siteId, 'coupon', { ...c.data, used: c.data.used + 1 }, c.id); }
  if (o.giftCardCode && o.giftCard) { const g = await giftFor(ctx, o.giftCardCode); if (g) await ctx.store.put<GiftCard>(ctx.siteId, 'giftcard', { ...g.data, balance: Math.max(0, g.data.balance - o.giftCard) }, g.id); }
  // Digital downloads
  const files = await ctx.store.list<Download>(ctx.siteId, 'download');
  const downloads = files.filter((f) => o.items.some((i) => i.productId === f.data.productId)).map((f) => ({ name: f.data.name, url: f.data.url }));
  const updated = await ctx.store.put<Order>(ctx.siteId, 'order', { ...o, status: 'paid', payment, downloads, ...(biz(s).commerce.kitchen ? { kitchen: 'new' as const } : {}) }, rec.id);
  // CRM + loyalty
  const contact = (await ctx.store.list<Contact>(ctx.siteId, 'contact')).find((c) => c.id === o.contactId);
  const pts = Math.floor(o.total * biz(s).commerce.loyaltyPointsPerCurrency);
  if (contact) await ctx.store.put<Contact>(ctx.siteId, 'contact', { ...contact.data, totalSpent: contact.data.totalSpent + o.total, orders: contact.data.orders + 1, points: contact.data.points + pts, tags: Array.from(new Set([...contact.data.tags, 'customer'])) }, contact.id);
  await log(ctx, o.contactId, 'payment', `Paid order #${o.number}${pts ? ` · earned ${pts} points` : ''}`, rec.id);
  const lines = o.items.map((i) => `• ${i.qty} × ${i.name} — ${money(i.price * i.qty, o.currency)}`).join('\n');
  await sendMessage(ctx, { channel: 'email', to: o.email, subject: `Order #${o.number} confirmed — ${s.name}`, body: `Thank you ${o.name.split(' ')[0]}!\n\n${lines}\n\nTotal paid: ${money(o.total, o.currency)}${o.shippingMethod ? `\nShipping: ${o.shippingMethod}` : ''}${downloads.length ? `\n\nYour downloads:\n${downloads.map((d) => `${d.name}: ${d.url}`).join('\n')}` : ''}\n\nView your order: ${ctx.baseUrl}?order=${o.accessToken}` }, 'order');
  if (ctx.ownerEmail) await sendMessage(ctx, { channel: 'email', to: ctx.ownerEmail, subject: `New order #${o.number} — ${money(o.total, o.currency)}`, body: `${o.name} (${o.email}) placed order #${o.number}.\n\n${lines}` }, 'order-owner');
  await emit(ctx, 'order_paid', o.contactId, { order_number: String(o.number), order_total: money(o.total, o.currency) });
  await fireWebhooks(ctx, 'order.paid', orderPayload(rec.id, { ...o, status: 'paid', payment }));
  return updated;
}

export async function orderByToken(ctx: EngineCtx, token: string) {
  const o = await findOne<Order>(ctx, 'order', (x) => x.accessToken === token);
  if (!o) throw new BizError('Order not found.', 'not_found');
  const { accessToken, contactId, ...pub } = o.data;
  return { id: o.id, ...pub, downloads: o.data.status === 'paid' || o.data.status === 'fulfilled' ? o.data.downloads : [] };
}

// ---------- Bookings ----------
export async function slots(ctx: EngineCtx, p: { serviceId: string; date: string }) {
  const s = await site(ctx);
  const cfg = biz(s).bookings;
  const svc = cfg.services.find((x) => x.id === p.serviceId);
  if (!svc) throw new BizError('Service not found.', 'not_found');
  const bookings = (await ctx.store.list<Booking>(ctx.siteId, 'booking')).map((b) => b.data);
  return computeSlots(cfg, svc, p.date, bookings);
}

export async function book(ctx: EngineCtx, p: { serviceId: string; staffId?: string; start: string; checkOut?: string; seats?: number; name: string; email: string; phone?: string; notes?: string }) {
  const email = clean(p.email, 200).toLowerCase();
  if (!validEmail(email)) throw new BizError('Enter a valid email address.');
  if (!clean(p.name)) throw new BizError('Enter your name.');
  const s = await site(ctx);
  const cfg = biz(s).bookings;
  const svc = cfg.services.find((x) => x.id === p.serviceId && x.active);
  if (!svc) throw new BizError('This service is not available.', 'not_found');
  const seats = Math.max(1, Math.min(svc.capacity || 1, Math.floor(p.seats ?? 1)));
  const existing = (await ctx.store.list<Booking>(ctx.siteId, 'booking')).map((b) => b.data);
  let start = p.start, end: string, staffId = p.staffId, price = svc.price * seats;
  if (svc.kind === 'room') {
    const checkIn = p.start.slice(0, 10), checkOut = (p.checkOut ?? '').slice(0, 10);
    if (!roomAvailable(svc, checkIn, checkOut, seats, existing)) throw new BizError('Those dates are not available. Please choose different dates.', 'unavailable');
    start = `${checkIn}T14:00`; end = `${checkOut}T10:00`;
    price = svc.price * seats * nights(checkIn, checkOut);
  } else {
    const avail = computeSlots(cfg, svc, p.start.slice(0, 10), existing).filter((x) => x.start === p.start && (!staffId || x.staffId === staffId) && x.remaining >= seats);
    if (!avail.length) throw new BizError('That time was just taken. Please choose another slot.', 'unavailable');
    staffId = staffId ?? avail[0].staffId;
    end = avail[0].end;
  }
  const staff = cfg.staff.find((x) => x.id === staffId);
  const contact = await upsertContact(ctx, { email, name: clean(p.name, 120), phone: clean(p.phone, 40), source: 'booking' });
  const deposit = Math.min(price, svc.deposit * (svc.kind === 'room' ? nights(start.slice(0, 10), end.slice(0, 10)) : 1) * seats);
  const booking: Booking = {
    serviceId: svc.id, serviceName: svc.name, staffId, staffName: staff?.name, start, end, seats, contactId: contact.id,
    name: clean(p.name, 120), email, phone: clean(p.phone, 40), notes: clean(p.notes, 1000),
    status: cfg.requireConfirmation || deposit > 0 ? 'pending' : 'confirmed', price, deposit, paid: 0, token: code('', 20),
  };
  const rec = await ctx.store.put<Booking>(ctx.siteId, 'booking', booking);
  await log(ctx, contact.id, 'booking', `Booked ${svc.name} for ${prettyTime(start)}`, rec.id);
  await emit(ctx, 'booking_created', contact.id, { service: svc.name, when: prettyTime(start) });
  await fireWebhooks(ctx, 'booking.created', { id: rec.id, service: svc.name, service_id: svc.id, staff: staff?.name ?? null, start, end, seats, name: booking.name, email, phone: booking.phone, price, deposit, status: booking.status });
  if (deposit > 0) {
    if (ctx.payments.mode === 'demo') return { bookingId: rec.id, token: booking.token, deposit, demo: true, status: booking.status };
    const pay = await ctx.payments.create({ kind: 'booking', id: rec.id, siteId: ctx.siteId, amount: deposit, currency: biz(s).commerce.currency, description: `${s.name}: ${svc.name} deposit`, email, returnUrl: `${ctx.baseUrl}?booking=${booking.token}` });
    if (pay) return { bookingId: rec.id, token: booking.token, deposit, payment: pay, status: booking.status };
  }
  await confirmationEmail(ctx, s, rec.id, booking);
  return { bookingId: rec.id, token: booking.token, deposit, status: booking.status };
}

async function confirmationEmail(ctx: EngineCtx, s: Site, id: string, b: Booking) {
  await sendMessage(ctx, { channel: 'email', to: b.email, subject: `${b.status === 'confirmed' ? 'Booking confirmed' : 'Booking received'}: ${b.serviceName} — ${s.name}`, body: `Hi ${b.name.split(' ')[0]},\n\n${b.status === 'confirmed' ? 'You’re booked' : 'We received your booking request'} for ${b.serviceName}${b.staffName ? ` with ${b.staffName}` : ''} on ${prettyTime(b.start)}.\n\nManage or cancel: ${ctx.baseUrl}?booking=${b.token}\n` }, 'booking');
  if (ctx.ownerEmail) await sendMessage(ctx, { channel: 'email', to: ctx.ownerEmail, subject: `New booking: ${b.serviceName} ${prettyTime(b.start)}`, body: `${b.name} (${b.email}, ${b.phone}) booked ${b.serviceName} for ${prettyTime(b.start)}.` }, 'booking-owner');
}

export async function markBookingPaid(ctx: EngineCtx, bookingId: string, amount: number) {
  const rec = (await ctx.store.list<Booking>(ctx.siteId, 'booking')).find((b) => b.id === bookingId);
  if (!rec) return;
  const s = await site(ctx);
  const confirmed = !biz(s).bookings.requireConfirmation;
  const next = { ...rec.data, paid: rec.data.paid + amount, status: confirmed ? 'confirmed' as const : rec.data.status };
  await ctx.store.put<Booking>(ctx.siteId, 'booking', next, rec.id);
  await log(ctx, rec.data.contactId, 'payment', `Paid ${money(amount)} deposit for ${rec.data.serviceName}`, rec.id);
  await confirmationEmail(ctx, s, rec.id, next);
}

export async function manageBooking(ctx: EngineCtx, p: { token: string; action: 'view' | 'cancel' | 'reschedule'; start?: string }) {
  const rec = await findOne<Booking>(ctx, 'booking', (b) => b.token === p.token);
  if (!rec) throw new BizError('Booking not found.', 'not_found');
  const s = await site(ctx);
  const cfg = biz(s).bookings;
  const b = rec.data;
  const pub = () => ({ id: rec.id, serviceName: b.serviceName, staffName: b.staffName, start: b.start, end: b.end, status: b.status, serviceId: b.serviceId, deposit: b.deposit, paid: b.paid, cancelHours: cfg.cancelHours });
  if (p.action === 'view') return pub();
  if (b.status === 'cancelled') throw new BizError('This booking is already cancelled.');
  if (addMinutes(localNow(), cfg.cancelHours * 60) > b.start) throw new BizError(`Changes must be made at least ${cfg.cancelHours} hours before your booking. Please contact ${s.name} directly.`);
  if (p.action === 'cancel') {
    await ctx.store.put<Booking>(ctx.siteId, 'booking', { ...b, status: 'cancelled' }, rec.id);
    await log(ctx, b.contactId, 'booking', `Cancelled ${b.serviceName} (${prettyTime(b.start)})`, rec.id);
    await sendMessage(ctx, { channel: 'email', to: b.email, subject: `Booking cancelled — ${s.name}`, body: `Your ${b.serviceName} on ${prettyTime(b.start)} has been cancelled.` }, 'booking');
    return { ...pub(), status: 'cancelled' };
  }
  const svc = cfg.services.find((x) => x.id === b.serviceId);
  if (!svc || !p.start) throw new BizError('Choose a new time.');
  const others = (await ctx.store.list<Booking>(ctx.siteId, 'booking')).filter((x) => x.id !== rec.id).map((x) => x.data);
  const slot = computeSlots(cfg, svc, p.start.slice(0, 10), others).find((x) => x.start === p.start && (!b.staffId || x.staffId === b.staffId || !x.staffId));
  if (!slot) throw new BizError('That time is not available.', 'unavailable');
  const next = { ...b, start: slot.start, end: slot.end, staffId: slot.staffId ?? b.staffId, staffName: slot.staffName ?? b.staffName, remindedAt: undefined };
  await ctx.store.put<Booking>(ctx.siteId, 'booking', next, rec.id);
  await log(ctx, b.contactId, 'booking', `Rescheduled ${b.serviceName} to ${prettyTime(slot.start)}`, rec.id);
  await sendMessage(ctx, { channel: 'email', to: b.email, subject: `Booking moved — ${s.name}`, body: `Your ${b.serviceName} is now on ${prettyTime(slot.start)}.` }, 'booking');
  return { ...pub(), start: next.start, end: next.end };
}

// ---------- Events ----------
export async function rsvp(ctx: EngineCtx, p: { eventId: string; ticketTypeId: string; qty: number; name: string; email: string }) {
  const email = clean(p.email, 200).toLowerCase();
  if (!validEmail(email)) throw new BizError('Enter a valid email address.');
  const s = await site(ctx);
  const ev = biz(s).events.find((e) => e.id === p.eventId && e.status === 'published');
  if (!ev) throw new BizError('Event not found.', 'not_found');
  if (new Date(ev.start) < new Date()) throw new BizError('This event has already started.');
  const t = ev.tickets.find((x) => x.id === p.ticketTypeId);
  if (!t) throw new BizError('Ticket type not found.', 'not_found');
  const qty = Math.max(1, Math.min(10, Math.floor(p.qty)));
  const sold = (await ctx.store.list<Rsvp>(ctx.siteId, 'rsvp')).filter((r) => r.data.eventId === ev.id && r.data.ticketTypeId === t.id && r.data.status !== 'cancelled').reduce((n, r) => n + r.data.qty, 0);
  if (sold + qty > t.quantity) throw new BizError(t.quantity - sold <= 0 ? (ev.waitlist ? 'Sold out — join the waitlist and we’ll email you if a ticket frees up.' : 'Sold out.') : `Only ${t.quantity - sold} left.`, 'stock');
  const contact = await upsertContact(ctx, { email, name: clean(p.name, 120), source: 'event', tags: ['event:' + ev.title.slice(0, 30)] });
  const amount = t.price * qty;
  const r: Rsvp = { eventId: ev.id, eventTitle: ev.title, ticketTypeId: t.id, ticketName: t.name, qty, name: clean(p.name, 120), email, contactId: contact.id, code: code('EWD-', 6), status: amount > 0 ? 'reserved' : 'paid', amount };
  const rec = await ctx.store.put<Rsvp>(ctx.siteId, 'rsvp', r);
  await log(ctx, contact.id, 'event', `${amount > 0 ? 'Reserved' : 'RSVP’d'} ${qty} × ${t.name} for ${ev.title}`, rec.id);
  await emit(ctx, 'rsvp_created', contact.id, { event: ev.title });
  await fireWebhooks(ctx, 'rsvp.created', { id: rec.id, event: ev.title, event_id: ev.id, ticket: t.name, qty, name: r.name, email, amount, code: r.code });
  if (amount > 0 && ctx.payments.mode === 'live') {
    const pay = await ctx.payments.create({ kind: 'rsvp', id: rec.id, siteId: ctx.siteId, amount, currency: biz(s).commerce.currency, description: `${ev.title} — ${t.name}`, email, returnUrl: ctx.baseUrl });
    if (pay) return { id: rec.id, code: r.code, amount, payment: pay };
  }
  if (amount > 0 && ctx.payments.mode === 'demo') return { id: rec.id, code: r.code, amount, demo: true };
  if (amount > 0) {
    // No online payments connected: the ticket is held until the organiser receives EFT/cash.
    await sendMessage(ctx, { channel: 'email', to: email, subject: `Ticket reserved: ${ev.title}`, body: `Hi ${r.name.split(' ')[0]},\n\nYour ${qty} × ${t.name} ${qty > 1 ? 'tickets are' : 'ticket is'} reserved for ${ev.title} (${new Date(ev.start).toLocaleString()}).\nAmount due: ${biz(s).commerce.currency} ${amount.toFixed(2)}\n\nThe organiser will send you payment details. Your ticket code: ${r.code}` }, 'event');
    if (ctx.ownerEmail) await sendMessage(ctx, { channel: 'email', to: ctx.ownerEmail, subject: `Ticket reserved — payment due: ${ev.title}`, body: `${r.name} (${email}) reserved ${qty} × ${t.name} for ${ev.title}. Amount due: ${biz(s).commerce.currency} ${amount.toFixed(2)}. Mark it paid in your dashboard once you receive payment.` }, 'event-owner');
    return { id: rec.id, code: r.code, amount, manual: true };
  }
  await sendMessage(ctx, { channel: 'email', to: email, subject: `You’re going to ${ev.title}`, body: `Hi ${r.name.split(' ')[0]},\n\nYour ${qty} × ${t.name} ${qty > 1 ? 'tickets are' : 'ticket is'} confirmed.\nEvent: ${ev.title}\nWhen: ${new Date(ev.start).toLocaleString()}\n${ev.online ? `Join online: ${ev.onlineUrl || 'the link will be emailed before the event'}` : `Where: ${ev.venue}`}\nTicket code: ${r.code}` }, 'event');
  return { id: rec.id, code: r.code, amount };
}

export async function markRsvpPaid(ctx: EngineCtx, id: string) {
  const rec = (await ctx.store.list<Rsvp>(ctx.siteId, 'rsvp')).find((r) => r.id === id);
  if (!rec || rec.data.status !== 'reserved') return;
  await ctx.store.put<Rsvp>(ctx.siteId, 'rsvp', { ...rec.data, status: 'paid' }, rec.id);
  await sendMessage(ctx, { channel: 'email', to: rec.data.email, subject: `Tickets confirmed: ${rec.data.eventTitle}`, body: `Your ${rec.data.qty} × ${rec.data.ticketName} for ${rec.data.eventTitle} ${rec.data.qty > 1 ? 'are' : 'is'} paid. Ticket code: ${rec.data.code}` }, 'event');
}

// ---------- Lead capture ----------
export async function subscribe(ctx: EngineCtx, p: { email: string; name?: string; tag?: string }) {
  const email = clean(p.email, 200).toLowerCase();
  if (!validEmail(email)) throw new BizError('Enter a valid email address.');
  const c = await upsertContact(ctx, { email, name: clean(p.name, 120), source: 'newsletter', tags: ['newsletter', ...(p.tag ? [clean(p.tag, 40)] : [])], optIn: true });
  await log(ctx, c.id, 'subscribe', 'Subscribed to newsletter');
  return { ok: true };
}

export async function formSubmitted(ctx: EngineCtx, p: { form: string; data: Record<string, string> }) {
  const email = Object.entries(p.data).find(([k, v]) => /e-?mail/i.test(k) && validEmail(v))?.[1];
  if (!email) return { ok: true };
  const name = Object.entries(p.data).find(([k]) => /name/i.test(k))?.[1];
  const phone = Object.entries(p.data).find(([k]) => /phone|cell|mobile/i.test(k))?.[1];
  const c = await upsertContact(ctx, { email, name, phone, source: `form:${p.form}`, tags: ['lead'] });
  await log(ctx, c.id, 'form', `Submitted “${p.form}”: ${Object.values(p.data).join(' · ').slice(0, 160)}`);
  await emit(ctx, 'form_submitted', c.id, { form: p.form });
  await fireWebhooks(ctx, 'form.submitted', { form: p.form, fields: p.data, contact_id: c.id });
  return { ok: true };
}

// ---------- Members & courses ----------
async function memberFrom(ctx: EngineCtx, token?: string) {
  if (!token) throw new BizError('Please sign in.', 'auth');
  const payload = await ctx.crypto.verify(token);
  if (!payload || payload.site !== ctx.siteId) throw new BizError('Your session has expired. Please sign in again.', 'auth');
  const m = (await ctx.store.list<Member>(ctx.siteId, 'member')).find((x) => x.id === payload.member);
  if (!m) throw new BizError('Account not found.', 'auth');
  return m;
}

export async function memberSignup(ctx: EngineCtx, p: { email: string; password: string; name: string }) {
  const s = await site(ctx);
  const cfg = biz(s).members;
  if (!cfg.enabled || !cfg.allowSignup) throw new BizError('Sign-ups are closed for this site.');
  const email = clean(p.email, 200).toLowerCase();
  if (!validEmail(email)) throw new BizError('Enter a valid email address.');
  if ((p.password ?? '').length < 8) throw new BizError('Password must be at least 8 characters.');
  if (await findOne<Member>(ctx, 'member', (m) => m.email === email)) throw new BizError('An account with this email already exists.');
  const { hash, salt } = await ctx.crypto.hashPassword(p.password);
  const c = await upsertContact(ctx, { email, name: clean(p.name, 120), source: 'member', tags: ['member'] });
  const m = await ctx.store.put<Member>(ctx.siteId, 'member', { email, name: clean(p.name, 120), hash, salt, contactId: c.id, progress: {} });
  await emit(ctx, 'member_joined', c.id, {});
  await fireWebhooks(ctx, 'member.joined', { id: m.id, name: m.data.name, email });
  return { token: await ctx.crypto.sign({ site: ctx.siteId, member: m.id, exp: String(Date.now() + 30 * 864e5) }), name: m.data.name, email };
}

export async function memberLogin(ctx: EngineCtx, p: { email: string; password: string }) {
  const m = await findOne<Member>(ctx, 'member', (x) => x.email === clean(p.email, 200).toLowerCase());
  if (!m) throw new BizError('Incorrect email or password.', 'auth');
  const { hash } = await ctx.crypto.hashPassword(p.password ?? '', m.data.salt);
  if (hash !== m.data.hash) throw new BizError('Incorrect email or password.', 'auth');
  return { token: await ctx.crypto.sign({ site: ctx.siteId, member: m.id, exp: String(Date.now() + 30 * 864e5) }), name: m.data.name, email: m.data.email };
}

/** Members receive the full site (members-only pages, posts, lessons) plus their progress. */
export async function memberContent(ctx: EngineCtx, p: { token: string }) {
  const m = await memberFrom(ctx, p.token);
  const s = await site(ctx);
  const priv = await ctx.store.getPrivate(ctx.siteId);
  return { site: priv ? mergePrivate(s, priv) : s, member: { name: m.data.name, email: m.data.email, progress: m.data.progress } };
}

export async function lessonComplete(ctx: EngineCtx, p: { token: string; lessonId: string; done: boolean }) {
  const m = await memberFrom(ctx, p.token);
  const progress = { ...m.data.progress };
  if (p.done) progress[clean(p.lessonId, 64)] = now(); else delete progress[p.lessonId];
  await ctx.store.put<Member>(ctx.siteId, 'member', { ...m.data, progress }, m.id);
  return { progress };
}

// ---------- Restaurant ordering hours ----------
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function orderingOpen(hours: NonNullable<ReturnType<typeof biz>['commerce']['orderingHours']>, at = localNow()): boolean {
  const day = new Date(at.slice(0, 10) + 'T12:00:00').getDay();
  const h = hours[day];
  if (!h) return false;
  const t = at.slice(11, 16);
  return t >= h[0] && t < h[1];
}
export function orderingHoursText(hours: NonNullable<ReturnType<typeof biz>['commerce']['orderingHours']>, at = localNow()): string {
  const today = new Date(at.slice(0, 10) + 'T12:00:00').getDay();
  for (let i = 0; i < 7; i++) {
    const d = (today + i) % 7; const h = hours[d];
    if (!h) continue;
    if (i === 0 && at.slice(11, 16) >= h[1]) continue;
    return `Orders open ${i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAYS[d]} at ${h[0]}.`;
  }
  return 'Online ordering is currently closed.';
}

function orderPayload(id: string, o: Order) {
  return { id, number: o.number, status: o.status, name: o.name, email: o.email, phone: o.phone, items: o.items, subtotal: o.subtotal, discount: o.discount, shipping: o.shipping, tax: o.tax, total: o.total, total_formatted: money(o.total, o.currency), currency: o.currency, shipping_method: o.shippingMethod ?? null, address: o.address ?? null, coupon: o.couponCode ?? null };
}

// ---------- Product reviews ----------
export async function submitReview(ctx: EngineCtx, p: { productId: string; rating: number; name: string; email: string; title?: string; body: string }) {
  const s = await site(ctx);
  const product = s.collections.products.find((x) => x.id === p.productId);
  if (!product) throw new BizError('Product not found.', 'not_found');
  const email = clean(p.email, 200).toLowerCase();
  if (!validEmail(email)) throw new BizError('Enter a valid email address.');
  if (!clean(p.name)) throw new BizError('Enter your name.');
  const rating = Math.round(Number(p.rating));
  if (!(rating >= 1 && rating <= 5)) throw new BizError('Choose a rating from 1 to 5 stars.');
  const body = clean(p.body, 2000);
  if (body.length < 10) throw new BizError('Tell other customers a little more (at least 10 characters).');
  const existing = await findOne<ReviewRecord>(ctx, 'review', (r) => r.email === email && r.productId === product.id && r.status !== 'rejected');
  if (existing) throw new BizError('You have already reviewed this product — thank you!');
  const orders = await ctx.store.list<Order>(ctx.siteId, 'order');
  const verified = orders.some((o) => o.data.email === email && ['paid', 'fulfilled'].includes(o.data.status) && o.data.items.some((i) => i.productId === product.id));
  const contact = await upsertContact(ctx, { email, name: clean(p.name, 120), source: 'review', tags: ['reviewer'] });
  const auto = !biz(s).commerce.reviewsRequireApproval;
  const rec = await ctx.store.put<ReviewRecord>(ctx.siteId, 'review', { productId: product.id, productName: product.name, name: clean(p.name, 80), email, rating, title: clean(p.title, 120), body, status: auto ? 'approved' : 'pending', verified, contactId: contact.id });
  if (auto) await syncReviews(ctx);
  await log(ctx, contact.id, 'review', `Reviewed ${product.name}: ${rating}/5`, rec.id);
  await emit(ctx, 'review_submitted', contact.id, { product: product.name, rating: String(rating) });
  await fireWebhooks(ctx, 'review.submitted', { id: rec.id, product: product.name, product_id: product.id, rating, name: rec.data.name, body, verified });
  if (ctx.ownerEmail) await sendMessage(ctx, { channel: 'email', to: ctx.ownerEmail, subject: `New ${rating}★ review of ${product.name}`, body: `${rec.data.name} wrote:\n\n${body}\n\n${auto ? 'It is live on your site.' : 'Approve it in your dashboard to publish it.'}` }, 'review');
  return { ok: true, pending: !auto };
}

/** Publish approved reviews into the live catalogue (draft + published snapshot). */
export async function syncReviews(ctx: EngineCtx) {
  const approved = (await ctx.store.list<ReviewRecord>(ctx.siteId, 'review')).filter((r) => r.data.status === 'approved');
  const reviews = approved.slice(0, 300).map((r) => ({ id: r.id, productId: r.data.productId, name: r.data.name, rating: r.data.rating, title: r.data.title, body: r.data.body, date: r.createdAt, reply: r.data.reply, verified: r.data.verified }));
  await ctx.store.updateCatalog(ctx.siteId, (x) => ({ ...x, business: { ...biz(x), reviews } }));
  return reviews.length;
}

// ---------- Event waitlists ----------
export async function joinWaitlist(ctx: EngineCtx, p: { eventId: string; ticketTypeId: string; qty?: number; name: string; email: string }) {
  const s = await site(ctx);
  const ev = biz(s).events.find((e) => e.id === p.eventId && e.status === 'published');
  if (!ev) throw new BizError('Event not found.', 'not_found');
  if (!ev.waitlist) throw new BizError('This event does not have a waitlist.');
  const email = clean(p.email, 200).toLowerCase();
  if (!validEmail(email)) throw new BizError('Enter a valid email address.');
  const t = ev.tickets.find((x) => x.id === p.ticketTypeId) ?? ev.tickets[0];
  if (await findOne<WaitlistEntry>(ctx, 'waitlist', (w) => w.email === email && w.eventId === ev.id && w.status === 'waiting')) return { ok: true, already: true };
  const contact = await upsertContact(ctx, { email, name: clean(p.name, 120), source: 'event-waitlist', tags: ['waitlist:' + ev.title.slice(0, 30)] });
  const all = await ctx.store.list<WaitlistEntry>(ctx.siteId, 'waitlist');
  await ctx.store.put<WaitlistEntry>(ctx.siteId, 'waitlist', { eventId: ev.id, eventTitle: ev.title, ticketTypeId: t?.id ?? '', name: clean(p.name, 120), email, qty: Math.max(1, Math.min(10, Math.floor(p.qty ?? 1))), status: 'waiting' });
  await log(ctx, contact.id, 'event', `Joined the waitlist for ${ev.title}`);
  await sendMessage(ctx, { channel: 'email', to: email, subject: `You’re on the waitlist for ${ev.title}`, body: `Hi ${clean(p.name, 60).split(' ')[0] || 'there'},\n\nYou’re on the waitlist for ${ev.title}. We’ll email you as soon as a ticket becomes available.` }, 'event');
  return { ok: true, position: all.filter((w) => w.data.eventId === ev.id && w.data.status === 'waiting').length + 1 };
}

// ---------- Dispatcher ----------
export type PublicAction = 'quote' | 'cart' | 'checkout' | 'order' | 'slots' | 'book' | 'booking' | 'rsvp' | 'subscribe' | 'form' | 'member_signup' | 'member_login' | 'member_content' | 'lesson' | 'review' | 'waitlist' | 'paylink' | 'paylink_pay' | 'chat' | 'chat_lead' | 'chat_booked';

export async function dispatch(ctx: EngineCtx, action: PublicAction, payload: any) {
  switch (action) {
    case 'quote': return quote(ctx, payload);
    case 'cart': return captureCart(ctx, payload);
    case 'checkout': return checkout(ctx, payload);
    case 'order': return orderByToken(ctx, clean(payload.token, 64));
    case 'slots': return slots(ctx, payload);
    case 'book': return book(ctx, payload);
    case 'booking': return manageBooking(ctx, payload);
    case 'rsvp': return rsvp(ctx, payload);
    case 'subscribe': return subscribe(ctx, payload);
    case 'form': return formSubmitted(ctx, payload);
    case 'member_signup': return memberSignup(ctx, payload);
    case 'member_login': return memberLogin(ctx, payload);
    case 'member_content': return memberContent(ctx, payload);
    case 'lesson': return lessonComplete(ctx, payload);
    case 'review': return submitReview(ctx, payload);
    case 'waitlist': return joinWaitlist(ctx, payload);
    case 'paylink': return (await import('./paylinks')).publicPayLink(ctx, clean(payload.code, 32));
    case 'paylink_pay': return (await import('./paylinks')).payPayLink(ctx, clean(payload.code, 32), clean(payload.email, 200));
    case 'chat': return (await import('./chat')).chatTurn(ctx, payload);
    case 'chat_lead': return (await import('./chat')).chatLead(ctx, payload);
    case 'chat_booked': return (await import('./chat')).chatBooked(ctx, payload);
    default: throw new BizError('Unknown action.');
  }
}

export { addDays, localNow };
