import { biz, money } from './defaults';
import { type EngineCtx, deliverWebhook, log, markOrderPaid, processDue, remindCart, render, sendMessage, syncReviews } from './engine';
import { appDef } from '../apps';
import { newKeyParts } from '../api';
import { planIncludes } from '../modules';
import type { PlanId } from '../types';
import { BizError } from './pricing';
import { prettyTime } from './slots';
import type { ApiKey, ApiScope, Booking, Campaign, Cart, Contact, Invoice, Order, ReviewRecord, WaitlistEntry, Webhook, WebhookDelivery, WebhookEvent } from './types';

export const invoiceTotals = (inv: Invoice) => {
  const subtotal = inv.items.reduce((n, l) => n + l.qty * l.price, 0);
  const tax = Math.round(subtotal * inv.taxRate) / 100;
  const total = subtotal + tax;
  const paid = inv.payments.reduce((n, p) => n + p.amount, 0);
  return { subtotal, tax, total, paid, due: Math.max(0, total - paid) };
};

/** Owner-side operations (dashboard), executed with the same engine as public actions. */
const SCOPES: ApiScope[] = ['read:content', 'read:products', 'write:products', 'read:orders', 'read:contacts', 'write:contacts', 'read:bookings'];
const EVENTS: WebhookEvent[] = ['order.created', 'order.paid', 'booking.created', 'rsvp.created', 'contact.created', 'form.submitted', 'review.submitted', 'member.joined'];
const mask = (secret: string) => `whsec_••••${secret.slice(-4)}`;

function requirePlan(plan: PlanId | undefined, min: PlanId, what: string) {
  if (!planIncludes(plan ?? 'free', min)) throw new BizError(`${what} needs the ${min[0].toUpperCase() + min.slice(1)} plan or higher.`);
}

export function validWebhookUrl(url: string) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:') return false;
    if (/^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|\[)/.test(u.hostname) || /^172\.(1[6-9]|2\d|3[01])\./.test(u.hostname) || !u.hostname.includes('.')) return false;
    return url.length <= 500;
  } catch { return false; }
}

export async function ownerOp(ctx: EngineCtx, op: string, p: any, plan?: PlanId) {
  const s = await ctx.store.getSite(ctx.siteId);
  switch (op) {
    // ----- Reviews -----
    case 'moderate_review': {
      const r = (await ctx.store.list<ReviewRecord>(ctx.siteId, 'review')).find((x) => x.id === p.reviewId);
      if (!r) throw new BizError('Review not found.', 'not_found');
      const status = ['approved', 'rejected', 'pending'].includes(p.status) ? p.status : r.data.status;
      const reply = p.reply !== undefined ? String(p.reply).slice(0, 1000) : r.data.reply;
      await ctx.store.put<ReviewRecord>(ctx.siteId, 'review', { ...r.data, status, reply }, r.id);
      return { published: await syncReviews(ctx) };
    }
    // ----- Restaurant kitchen -----
    case 'kitchen_status': {
      const o = (await ctx.store.list<Order>(ctx.siteId, 'order')).find((x) => x.id === p.orderId);
      if (!o) throw new BizError('Order not found.', 'not_found');
      const st = p.status as Order['kitchen'];
      if (!['new', 'preparing', 'ready', 'completed'].includes(st as string)) throw new BizError('Unknown kitchen status.');
      await ctx.store.put<Order>(ctx.siteId, 'order', { ...o.data, kitchen: st, status: st === 'completed' && o.data.status === 'paid' ? 'fulfilled' : o.data.status }, o.id);
      if (st === 'ready' && p.notify !== false) {
        const collect = /collect/i.test(o.data.shippingMethod ?? '');
        await sendMessage(ctx, { channel: 'email', to: o.data.email, subject: `Order #${o.data.number} is ready${collect ? ' for collection' : ''} — ${s?.name}`, body: `Hi ${o.data.name.split(' ')[0]}, your order #${o.data.number} is ${collect ? 'ready for collection' : 'ready and on its way'}. Thank you!` }, 'kitchen');
        if (o.data.phone) await sendMessage(ctx, { channel: 'sms', to: o.data.phone, subject: '', body: `${s?.name}: order #${o.data.number} is ${collect ? 'ready for collection' : 'on its way'}.` }, 'kitchen');
      }
      return { ok: true };
    }
    // ----- Event waitlists -----
    case 'notify_waitlist': {
      const w = (await ctx.store.list<WaitlistEntry>(ctx.siteId, 'waitlist')).find((x) => x.id === p.entryId);
      if (!w) throw new BizError('Waitlist entry not found.', 'not_found');
      await sendMessage(ctx, { channel: 'email', to: w.data.email, subject: `A ticket is available: ${w.data.eventTitle}`, body: `Good news ${w.data.name.split(' ')[0] || ''}! A ticket for ${w.data.eventTitle} has become available. Book now before it goes: ${ctx.baseUrl}` }, 'event-waitlist');
      await ctx.store.put<WaitlistEntry>(ctx.siteId, 'waitlist', { ...w.data, status: 'notified' }, w.id);
      return { ok: true };
    }
    // ----- Developer platform -----
    case 'dev_list': {
      const [keys, hooks, deliveries] = await Promise.all([ctx.store.list<ApiKey>(ctx.siteId, 'apikey'), ctx.store.list<Webhook>(ctx.siteId, 'webhook'), ctx.store.list<WebhookDelivery>(ctx.siteId, 'delivery')]);
      return {
        keys: keys.map((k) => ({ id: k.id, createdAt: k.createdAt, name: k.data.name, prefix: k.data.prefix, scopes: k.data.scopes, lastUsedAt: k.data.lastUsedAt, revoked: k.data.revoked })),
        webhooks: hooks.map((h) => ({ id: h.id, createdAt: h.createdAt, url: h.data.url, events: h.data.events, format: h.data.format, active: h.data.active, description: h.data.description, secret: mask(h.data.secret) })),
        deliveries: deliveries.slice(0, 50).map((d) => ({ id: d.id, createdAt: d.createdAt, ...d.data })),
      };
    }
    case 'create_api_key': {
      requirePlan(plan, 'pro', 'The developer API');
      const name = String(p.name ?? '').trim().slice(0, 60) || 'API key';
      const scopes = (Array.isArray(p.scopes) ? p.scopes : []).filter((x: string) => SCOPES.includes(x as ApiScope)) as ApiScope[];
      if (!scopes.length) throw new BizError('Choose at least one permission for this key.');
      if ((await ctx.store.list<ApiKey>(ctx.siteId, 'apikey')).filter((k) => !k.data.revoked).length >= 10) throw new BizError('A site can have up to 10 active API keys. Revoke one first.');
      const { prefix, key } = newKeyParts((n) => ctx.crypto.random(n));
      const rec = await ctx.store.put<ApiKey>(ctx.siteId, 'apikey', { name, prefix, hash: await ctx.crypto.sha256(key), scopes, revoked: false });
      return { id: rec.id, key, prefix, name, scopes };
    }
    case 'revoke_api_key': {
      const k = (await ctx.store.list<ApiKey>(ctx.siteId, 'apikey')).find((x) => x.id === p.id);
      if (!k) throw new BizError('Key not found.', 'not_found');
      await ctx.store.put<ApiKey>(ctx.siteId, 'apikey', { ...k.data, revoked: true }, k.id);
      return { ok: true };
    }
    case 'save_webhook': {
      const app = p.appId ? appDef(String(p.appId)) : undefined;
      if (p.appId && (!app || app.kind !== 'webhook')) throw new BizError('Unknown integration.');
      requirePlan(plan, app ? app.minPlan : 'pro', app ? app.name : 'Webhooks');
      const url = String(p.url ?? '').trim();
      if (app ? !app.fields[0].pattern.test(url) : !validWebhookUrl(url)) throw new BizError(app ? `That doesn’t look like a ${app.name} URL.` : 'Enter a public https:// URL.');
      const events = (app?.events ?? (Array.isArray(p.events) ? p.events : [])).filter((e: string) => EVENTS.includes(e as WebhookEvent)) as WebhookEvent[];
      if (!events.length) throw new BizError('Choose at least one event.');
      const existing = p.id ? (await ctx.store.list<Webhook>(ctx.siteId, 'webhook')).find((x) => x.id === p.id) : undefined;
      if (p.id && !existing) throw new BizError('Webhook not found.', 'not_found');
      if (!existing && (await ctx.store.list(ctx.siteId, 'webhook')).length >= 20) throw new BizError('A site can have up to 20 webhooks.');
      const secret = existing?.data.secret ?? 'whsec_' + ctx.crypto.random(32);
      const rec = await ctx.store.put<Webhook>(ctx.siteId, 'webhook', { url, events, secret, format: app?.format ?? (p.format === 'slack' ? 'slack' : 'json'), active: p.active !== false, description: String(p.description ?? app?.name ?? '').slice(0, 120) }, existing?.id);
      return { id: rec.id, secret: existing ? mask(secret) : secret };
    }
    case 'delete_webhook': {
      const h = (await ctx.store.list<Webhook>(ctx.siteId, 'webhook')).find((x) => x.id === p.id);
      if (!h) throw new BizError('Webhook not found.', 'not_found');
      await ctx.store.remove(h.id);
      return { ok: true };
    }
    case 'test_webhook': {
      const h = (await ctx.store.list<Webhook>(ctx.siteId, 'webhook')).find((x) => x.id === p.id);
      if (!h) throw new BizError('Webhook not found.', 'not_found');
      const d = await deliverWebhook(ctx, h, h.data.events[0], { test: true, message: 'This is a test event from EWD.', name: 'Test Customer', email: 'test@example.com', number: 1000, total_formatted: 'R0', service: 'Test service', start: '', product: 'Test product', rating: 5, body: 'Test review', qty: 1, ticket: 'General', event: 'Test event', form: 'Test form', fields: { Message: 'Hello from EWD' } });
      return { delivery: { id: d.id, ...d.data } };
    }
    case 'set_webhook_active': {
      const h = (await ctx.store.list<Webhook>(ctx.siteId, 'webhook')).find((x) => x.id === p.id);
      if (!h) throw new BizError('Webhook not found.', 'not_found');
      await ctx.store.put<Webhook>(ctx.siteId, 'webhook', { ...h.data, active: !!p.active }, h.id);
      return { ok: true };
    }
    case 'webhook_secret': {
      const h = (await ctx.store.list<Webhook>(ctx.siteId, 'webhook')).find((x) => x.id === p.id);
      if (!h) throw new BizError('Webhook not found.', 'not_found');
      return { secret: h.data.secret };
    }
    // ----- Site payment account (demo/local only — the live server handles these in /api/biz with encryption) -----
    case 'payments_get':
    case 'payments_save':
    case 'payments_disconnect': {
      const cur = (await ctx.store.list<any>(ctx.siteId, 'paycfg'))[0];
      const view = (d: any) => (d ? { connected: true, merchantId: d.merchantId, merchantKey: '••••' + String(d.merchantKey).slice(-4), hasPassphrase: !!d.passphrase, sandbox: !!d.sandbox } : { connected: false });
      if (op === 'payments_get') return { payfast: view(cur?.data) };
      if (op === 'payments_disconnect') { if (cur) await ctx.store.remove(cur.id); return { payfast: { connected: false } }; }
      const merchantId = String(p.merchantId ?? '').trim(), merchantKey = String(p.merchantKey ?? '').trim(), passphrase = String(p.passphrase ?? '').trim();
      if (!/^\d{6,12}$/.test(merchantId)) throw new BizError('Your Merchant ID is the number in PayFast under Settings → Developer Settings (e.g. 10000100).');
      if (!/^[a-z0-9]{8,32}$/i.test(merchantKey)) throw new BizError('Your Merchant Key is the letters-and-numbers code next to your Merchant ID in PayFast.');
      if (passphrase && (passphrase.length < 6 || passphrase.length > 100)) throw new BizError('The passphrase must match the one you set in PayFast exactly (6–100 characters).');
      const d = { merchantId, merchantKey, passphrase, sandbox: !!p.sandbox };
      await ctx.store.put(ctx.siteId, 'paycfg', d, cur?.id);
      return { payfast: view(d) };
    }
    case 'process_due':
      return { processed: await processDue(ctx) };
    case 'mark_order_paid':
      return markOrderPaid(ctx, p.orderId, { provider: 'manual', ref: p.ref ?? 'Marked paid by owner' });
    case 'remind_cart': {
      const c = (await ctx.store.list<Cart>(ctx.siteId, 'cart')).find((x) => x.id === p.cartId);
      if (!c || !s) throw new BizError('Cart not found.', 'not_found');
      await remindCart(ctx, c, s);
      return { ok: true };
    }
    case 'send_campaign': {
      const rec = (await ctx.store.list<Campaign>(ctx.siteId, 'campaign')).find((x) => x.id === p.campaignId);
      if (!rec) throw new BizError('Campaign not found.', 'not_found');
      if (rec.data.status === 'sent') throw new BizError('This campaign has already been sent.');
      const audience = (await ctx.store.list<Contact>(ctx.siteId, 'contact')).filter((c) => c.data.marketingOptIn && c.data.email && (!rec.data.audienceTag || c.data.tags.includes(rec.data.audienceTag)));
      for (const c of audience) {
        const vars = { name: c.data.name.split(' ')[0] || 'there', email: c.data.email, site: s?.name ?? '' };
        await sendMessage(ctx, { channel: 'email', to: c.data.email, subject: render(rec.data.subject, vars), body: render(rec.data.body, vars) + `\n\n—\nYou receive this because you subscribed to ${s?.name}. Reply STOP to unsubscribe.` }, `campaign:${rec.data.name}`);
        await log(ctx, c.id, 'campaign', `Received campaign “${rec.data.name}”`);
      }
      await ctx.store.put<Campaign>(ctx.siteId, 'campaign', { ...rec.data, status: 'sent', sentAt: new Date().toISOString(), recipients: audience.length }, rec.id);
      return { recipients: audience.length };
    }
    case 'send_message': {
      const c = (await ctx.store.list<Contact>(ctx.siteId, 'contact')).find((x) => x.id === p.contactId);
      if (!c) throw new BizError('Contact not found.', 'not_found');
      const to = p.channel === 'sms' ? c.data.phone : c.data.email;
      if (!to) throw new BizError(p.channel === 'sms' ? 'This contact has no phone number.' : 'This contact has no email.');
      await sendMessage(ctx, { channel: p.channel ?? 'email', to, subject: String(p.subject ?? '').slice(0, 200), body: String(p.body ?? '').slice(0, 5000) }, 'manual');
      await log(ctx, c.id, 'message', `${p.channel === 'sms' ? 'SMS' : 'Email'} sent: ${p.subject || String(p.body).slice(0, 60)}`);
      return { ok: true };
    }
    case 'confirm_booking': {
      const b = (await ctx.store.list<Booking>(ctx.siteId, 'booking')).find((x) => x.id === p.bookingId);
      if (!b) throw new BizError('Booking not found.', 'not_found');
      await ctx.store.put<Booking>(ctx.siteId, 'booking', { ...b.data, status: 'confirmed' }, b.id);
      await sendMessage(ctx, { channel: 'email', to: b.data.email, subject: `Booking confirmed: ${b.data.serviceName} — ${s?.name}`, body: `Hi ${b.data.name.split(' ')[0]}, your ${b.data.serviceName} on ${prettyTime(b.data.start)} is confirmed.\n\nManage: ${ctx.baseUrl}?booking=${b.data.token}` }, 'booking');
      await log(ctx, b.data.contactId, 'booking', `Booking confirmed by business`);
      return { ok: true };
    }
    case 'paylink_create': {
      const { createPayLink } = await import('./paylinks');
      return createPayLink(ctx, p);
    }
    case 'paylink_cancel': {
      const { cancelPayLink } = await import('./paylinks');
      return cancelPayLink(ctx, String(p.id ?? ''));
    }
    case 'send_invoice': {
      const rec = (await ctx.store.list<Invoice>(ctx.siteId, 'invoice')).find((x) => x.id === p.invoiceId);
      if (!rec) throw new BizError('Invoice not found.', 'not_found');
      const inv = rec.data;
      if (!inv.clientEmail) throw new BizError('Add the client’s email first.');
      const t = invoiceTotals(inv);
      const cur = s ? biz(s).commerce.currency : 'ZAR';
      const lines = inv.items.map((l) => `• ${l.description} — ${l.qty} × ${money(l.price, cur)} = ${money(l.qty * l.price, cur)}`).join('\n');
      const label = inv.type === 'quote' ? 'Quotation' : 'Invoice';
      await sendMessage(ctx, { channel: 'email', to: inv.clientEmail, subject: `${label} ${inv.number} from ${s?.name}`, body: `Hi ${inv.clientName.split(' ')[0] || 'there'},\n\nPlease find ${label.toLowerCase()} ${inv.number} below.\n\n${lines}\n\nSubtotal: ${money(t.subtotal, cur)}\nVAT (${inv.taxRate}%): ${money(t.tax, cur)}\nTotal: ${money(t.total, cur)}${inv.type === 'invoice' ? `\nAmount due: ${money(t.due, cur)} by ${inv.dueDate}` : ''}\n\n${inv.notes}` }, `invoice:${inv.number}`);
      await ctx.store.put<Invoice>(ctx.siteId, 'invoice', { ...inv, status: inv.status === 'draft' ? 'sent' : inv.status }, rec.id);
      if (inv.contactId) await log(ctx, inv.contactId, 'invoice', `${label} ${inv.number} sent (${money(t.total, cur)})`);
      return { ok: true };
    }
    default:
      throw new BizError('Unknown operation.');
  }
}
