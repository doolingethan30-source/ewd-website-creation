/**
 * Pay links: the owner creates a payment request (amount + what it's for), sends the link on WhatsApp,
 * and the customer pays it on the website through the owner's own PayFast account.
 * Status only ever becomes "paid" from a verified PayFast notification (or the demo stand-in in demo mode).
 */
import { biz, money } from './defaults';
import { type EngineCtx, log, sendMessage, upsertContact } from './engine';
import { BizError } from './pricing';
import type { BizRecord, PayLink } from './types';

export const PAYLINK_MIN = 5;
export const PAYLINK_MAX = 100_000;
const EXPIRY: Record<string, number | null> = { '24h': 864e5, '7d': 7 * 864e5, never: null };

const now = () => new Date().toISOString();
const clean = (s: unknown, max: number) => String(s ?? '').trim().replace(/\s+/g, ' ').slice(0, max);

/** "082 555 0142", "+27 82 555 0142" → "27825550142" (digits only, SA numbers in international form). Empty if not a phone number. */
export function normalisePhone(raw: string): string {
  let d = String(raw ?? '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  if (d.startsWith('00')) d = d.slice(2);
  if (/^0\d{9}$/.test(d)) d = '27' + d.slice(1);
  return /^\d{9,15}$/.test(d) ? d : '';
}

export const isExpired = (l: PayLink, at = Date.now()) => l.status === 'open' && !!l.expiresAt && new Date(l.expiresAt).getTime() < at;
/** What the owner sees: open links past their expiry count as expired. */
export const payLinkState = (l: PayLink): 'open' | 'paid' | 'cancelled' | 'expired' => (isExpired(l) ? 'expired' : l.status);

export function payLinkUrl(baseUrl: string, code: string) { return `${baseUrl.replace(/\/$/, '')}/pay/${code}`; }

/** The WhatsApp message the owner sends. Plain text, no emoji. */
export function payLinkMessage(l: Pick<PayLink, 'customerName' | 'description' | 'amount' | 'currency'>, url: string, siteName: string, reminder = false) {
  const first = l.customerName.split(' ')[0];
  const hi = first ? `Hi ${first}` : 'Hi';
  return reminder
    ? `${hi}, a friendly reminder about your payment for ${l.description} (${money(l.amount, l.currency)}). You can pay securely here: ${url}\n\nThank you, ${siteName}`
    : `${hi}, here is your payment link for ${l.description} (${money(l.amount, l.currency)}): ${url}\n\nThank you, ${siteName}`;
}

/** wa.me link that opens WhatsApp with the message ready (to a number if we have one). */
export function whatsappHref(phone: string, text: string) {
  const n = normalisePhone(phone);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

async function findByCode(ctx: EngineCtx, code: string) {
  if (!/^[A-Za-z0-9]{6,32}$/.test(code)) return undefined;
  return (await ctx.store.list<PayLink>(ctx.siteId, 'paylink')).find((r) => r.data.code === code);
}

// ---------- Owner ----------
export async function createPayLink(ctx: EngineCtx, p: any): Promise<BizRecord<PayLink>> {
  const s = await ctx.store.getSite(ctx.siteId);
  if (!s) throw new BizError('Publish your website first. Your customer pays on your website, so it needs to be live.');
  if (ctx.payments.ready === false) throw new BizError('Connect PayFast first so the money can go straight into your account.');
  const amount = Math.round(Number(String(p.amount ?? '').replace(',', '.')) * 100) / 100;
  if (!Number.isFinite(amount) || amount < PAYLINK_MIN) throw new BizError(`Enter an amount of at least ${money(PAYLINK_MIN)}.`);
  if (amount > PAYLINK_MAX) throw new BizError(`Pay links go up to ${money(PAYLINK_MAX)}.`);
  const description = clean(p.description, 80);
  if (!description) throw new BizError('Add a short description so your customer knows what the payment is for.');
  const customerName = clean(p.customerName, 80);
  const rawPhone = clean(p.customerPhone, 30);
  if (rawPhone && !normalisePhone(rawPhone)) throw new BizError('That WhatsApp number does not look right. Use a number like 082 555 0142.');
  const ms = Object.prototype.hasOwnProperty.call(EXPIRY, p.expires) ? EXPIRY[p.expires] : EXPIRY['7d'];
  let code = '';
  const taken = new Set((await ctx.store.list<PayLink>(ctx.siteId, 'paylink')).map((r) => r.data.code));
  do code = ctx.crypto.random(10); while (taken.has(code));
  const link: PayLink = {
    code, description, amount, currency: biz(s).commerce.currency || 'ZAR', customerName, customerPhone: rawPhone,
    status: 'open', expiresAt: ms === null ? null : new Date(Date.now() + ms).toISOString(),
  };
  return ctx.store.put<PayLink>(ctx.siteId, 'paylink', link);
}

export async function cancelPayLink(ctx: EngineCtx, id: string) {
  const r = (await ctx.store.list<PayLink>(ctx.siteId, 'paylink')).find((x) => x.id === id);
  if (!r) throw new BizError('Pay link not found.', 'not_found');
  if (r.data.status === 'paid') throw new BizError('This link has already been paid.');
  return ctx.store.put<PayLink>(ctx.siteId, 'paylink', { ...r.data, status: 'cancelled' }, r.id);
}

// ---------- Customer ----------
export interface PublicPayLink {
  code: string; description: string; amount: number; currency: string; firstName: string;
  state: 'open' | 'paid' | 'cancelled' | 'expired'; siteName: string; payable: boolean; demo: boolean;
}

export async function publicPayLink(ctx: EngineCtx, code: string): Promise<PublicPayLink> {
  const r = await findByCode(ctx, code);
  const s = await ctx.store.getSite(ctx.siteId);
  if (!r || !s) throw new BizError('This payment link does not exist.', 'not_found');
  const l = r.data;
  if (l.status === 'open' && !l.openedAt) await ctx.store.put<PayLink>(ctx.siteId, 'paylink', { ...l, openedAt: now() }, r.id);
  return {
    code: l.code, description: l.description, amount: l.amount, currency: l.currency, firstName: l.customerName.split(' ')[0] ?? '',
    state: payLinkState(l), siteName: s.name, payable: ctx.payments.ready !== false, demo: ctx.payments.mode === 'demo',
  };
}

export async function payPayLink(ctx: EngineCtx, code: string, email: string) {
  const r = await findByCode(ctx, code);
  const s = await ctx.store.getSite(ctx.siteId);
  if (!r || !s) throw new BizError('This payment link does not exist.', 'not_found');
  const st = payLinkState(r.data);
  if (st === 'paid') throw new BizError('This link has already been paid. Thank you!');
  if (st !== 'open') throw new BizError(`This link has ${st === 'expired' ? 'expired' : 'been cancelled'}. Ask ${s.name} for a new one.`);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BizError('Enter a valid email address, or leave it empty.');
  if (ctx.payments.mode === 'demo') return { demo: true, id: r.id };
  const pay = await ctx.payments.create({
    kind: 'paylink', id: r.id, siteId: ctx.siteId, amount: r.data.amount, currency: r.data.currency,
    description: `${s.name}: ${r.data.description}`, email, returnUrl: `${payLinkUrl(ctx.baseUrl, code)}?return=1`,
  });
  if (!pay) throw new BizError(`Online payment is not set up yet. Please contact ${s.name}.`, 'unavailable');
  return pay;
}

/** Called only after PayFast has verified the payment (or by the demo stand-in). Idempotent. */
export async function markPayLinkPaid(ctx: EngineCtx, id: string, info: { provider: string; ref: string; email?: string; name?: string }) {
  const r = (await ctx.store.list<PayLink>(ctx.siteId, 'paylink')).find((x) => x.id === id);
  if (!r) throw new BizError('Pay link not found.', 'not_found');
  if (r.data.status === 'paid') return r;
  const l: PayLink = { ...r.data, status: 'paid', paidAt: now(), provider: info.provider, ref: info.ref, payerEmail: info.email || undefined };
  const rec = await ctx.store.put<PayLink>(ctx.siteId, 'paylink', l, r.id);
  const s = await ctx.store.getSite(ctx.siteId);
  const who = l.customerName || info.name || info.email || 'A customer';
  if (info.email) {
    try {
      const c = await upsertContact(ctx, { email: info.email, name: l.customerName || info.name, phone: l.customerPhone, source: 'pay link' });
      await log(ctx, c.id, 'payment', `Paid ${money(l.amount, l.currency)} for ${l.description} (pay link)`, rec.id);
    } catch { /* CRM capture is best-effort */ }
  }
  if (ctx.ownerEmail) await sendMessage(ctx, { channel: 'email', to: ctx.ownerEmail, subject: `${who} paid ${money(l.amount, l.currency)}`, body: `${who} paid ${money(l.amount, l.currency)} for "${l.description}" using your pay link.\n\nPayFast reference: ${info.ref}\n\nThe money goes into your PayFast account. ${s?.name ?? ''}` }, 'paylink-owner');
  return rec;
}
