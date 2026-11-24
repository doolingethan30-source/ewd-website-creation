import 'server-only';
import { createHash } from 'node:crypto';
import Stripe from 'stripe';
import { PLANS, TERM_MONTHS, checkoutAmounts, isLongTerm, planPrice, termLength, type BillingInterval, type BillingTerm } from '@/core/plans';
import type { PlanId } from '@/core/types';
import { HttpError } from './http';
import { serviceClient } from './supabase';

export const appUrl = (req: Request) => process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;

let stripeClient: Stripe | null = null;
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY) throw new HttpError(503, 'Stripe is not configured (STRIPE_SECRET_KEY).');
  if (!stripeClient) stripeClient = new Stripe(process.env.STRIPE_SECRET_KEY);
  return stripeClient;
}

export function stripePrice(plan: PlanId, interval: BillingInterval = 'month') {
  if (interval !== 'month' && interval !== 'year') throw new HttpError(400, '2 and 3 year plans are paid with PayFast.');
  const id = interval === 'year'
    ? { free: '', starter: process.env.STRIPE_PRICE_STARTER_ANNUAL, pro: process.env.STRIPE_PRICE_PRO_ANNUAL, business: process.env.STRIPE_PRICE_BUSINESS_ANNUAL }[plan]
    : { free: '', starter: process.env.STRIPE_PRICE_STARTER, pro: process.env.STRIPE_PRICE_PRO, business: process.env.STRIPE_PRICE_BUSINESS }[plan];
  const name = `STRIPE_PRICE_${plan.toUpperCase()}${interval === 'year' ? '_ANNUAL' : ''}`;
  if (!id) throw new HttpError(503, `Stripe price for ${plan} (${interval}ly) is not configured (${name}).`);
  return id;
}
export function planFromStripePrice(priceId: string): PlanId | null {
  if (!priceId) return null;
  if (priceId === process.env.STRIPE_PRICE_STARTER || priceId === process.env.STRIPE_PRICE_STARTER_ANNUAL) return 'starter';
  if (priceId === process.env.STRIPE_PRICE_PRO || priceId === process.env.STRIPE_PRICE_PRO_ANNUAL) return 'pro';
  if (priceId === process.env.STRIPE_PRICE_BUSINESS || priceId === process.env.STRIPE_PRICE_BUSINESS_ANNUAL) return 'business';
  return null;
}

export async function setPlan(userId: string, plan: PlanId, provider: 'stripe' | 'payfast' | 'paystack', sub: { id: string; status: string; periodEnd?: number | null; raw?: unknown; term?: BillingTerm; renewAmount?: number; cardToken?: string | null; paymentId?: string }) {
  const admin = serviceClient();
  await admin.from('profiles').update({ plan, billing_provider: provider }).eq('id', userId);
  await ensurePremiumSite(userId, plan);
  await admin.from('subscriptions').upsert({
    id: sub.id, user_id: userId, provider, plan, status: sub.status, current_period_end: sub.periodEnd ? new Date(sub.periodEnd * 1000).toISOString() : null, raw: sub.raw ?? null, updated_at: new Date().toISOString(),
    ...(sub.term ? { term: sub.term } : {}), ...(sub.renewAmount ? { renew_amount: sub.renewAmount } : {}), ...(sub.cardToken ? { card_token: sub.cardToken } : {}), ...(sub.paymentId ? { last_payment_id: sub.paymentId, renewal_attempts: 0 } : {}),
  });
}

/** A paid account always has a premium website (the most recently published one) until the owner chooses. Extra slots stay empty until they pick. */
export async function ensurePremiumSite(userId: string, plan: PlanId) {
  if (plan === 'free') return;
  const admin = serviceClient();
  const { data: prof } = await admin.from('profiles').select('premium_sites').eq('id', userId).maybeSingle();
  const { data: sites } = await admin.from('sites').select('id, published_at, updated_at').eq('owner_id', userId).order('published_at', { ascending: false, nullsFirst: false }).order('updated_at', { ascending: false });
  const own = new Set((sites ?? []).map((s) => s.id));
  const current = ((prof?.premium_sites as string[] | null) ?? []).filter((id) => own.has(id)).slice(0, PLANS[plan].limits.premiumSites);
  if (!current.length && sites?.length) current.push(sites[0].id);
  await admin.from('profiles').update({ premium_sites: current }).eq('id', userId);
}

// ---------- PayFast ----------
export const payfastHost = () => (process.env.PAYFAST_SANDBOX === '1' ? 'https://sandbox.payfast.co.za' : 'https://www.payfast.co.za');
const pfEncode = (v: string) => encodeURIComponent(v.trim()).replace(/%20/g, '+').replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());

/** PayFast signature: MD5 of the url-encoded, ordered, non-empty fields + passphrase. */
export function payfastSignature(fields: [string, string][], passphrase = process.env.PAYFAST_PASSPHRASE) {
  let str = fields.filter(([k, v]) => k !== 'signature' && v !== '').map(([k, v]) => `${k}=${pfEncode(v)}`).join('&');
  if (passphrase) str += `&passphrase=${pfEncode(passphrase)}`;
  return createHash('md5').update(str).digest('hex');
}

/**
 * Verify the signature on a PayFast ITN. PayFast signs *every* field it posts, in the order received —
 * including empty ones (custom_str4=, name_last= …) — unlike the checkout form, where empty fields are left out.
 * Both forms are accepted so a notification is never rejected over an empty field.
 */
export function payfastItnSignatureOk(pairs: [string, string][], passphrase = process.env.PAYFAST_PASSPHRASE): boolean {
  const got = pairs.find(([k]) => k === 'signature')?.[1];
  if (!got) return false;
  const enc = (v: string) => encodeURIComponent(v).replace(/%20/g, '+').replace(/[!'()*~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  let all = pairs.filter(([k]) => k !== 'signature').map(([k, v]) => `${k}=${enc(v)}`).join('&');
  if (passphrase) all += `&passphrase=${enc(passphrase.trim())}`;
  const withEmpty = createHash('md5').update(all).digest('hex');
  return got === withEmpty || got === payfastSignature(pairs, passphrase);
}

/**
 * PayFast checkout for a plan. Monthly and 1 year plans use PayFast recurring billing, where the first payment
 * (`amount`) can differ from every renewal (`recurring_amount`) — that's how the welcome offer is applied.
 * 2 and 3 year plans use PayFast tokenization: the first payment is taken now and the card is saved, and EWD
 * charges the renewal at the end of the term (PayFast recurring billing has no 2 or 3 year cycle).
 * Every checkout is recorded so payment notifications are checked against exactly what was agreed.
 */
export async function payfastCheckoutFields(req: Request, user: { id: string; email: string; name: string }, plan: PlanId, term: BillingTerm, welcome: boolean) {
  if (!process.env.PAYFAST_MERCHANT_ID || !process.env.PAYFAST_MERCHANT_KEY) throw new HttpError(503, 'PayFast is not configured (PAYFAST_MERCHANT_ID / PAYFAST_MERCHANT_KEY).');
  const p = PLANS[plan];
  const base = appUrl(req);
  const amounts = checkoutAmounts(plan, term, welcome);
  const id = `${user.id.slice(0, 8)}-${plan}-${term}-${Date.now().toString(36)}`;
  const { error } = await serviceClient().from('billing_checkouts').insert({ id, user_id: user.id, plan, term, amount_first: amounts.first, amount_renew: amounts.renew, welcome });
  if (error) throw new HttpError(503, /billing_checkouts/.test(error.message) ? 'Billing needs a one-time database update (supabase/migrations/0013_pricing.sql).' : error.message);
  const long = isLongTerm(term);
  const fields: [string, string][] = [
    ['merchant_id', process.env.PAYFAST_MERCHANT_ID],
    ['merchant_key', process.env.PAYFAST_MERCHANT_KEY],
    ['return_url', `${base}/dashboard/billing?status=success`],
    ['cancel_url', `${base}/dashboard/billing?status=cancelled`],
    ['notify_url', `${base}/api/billing/payfast/itn`],
    ['name_first', user.name.split(' ')[0] || 'EWD'],
    ['email_address', user.email],
    ['m_payment_id', id],
    ['amount', amounts.first.toFixed(2)],
    ['item_name', `EWD Website Creation - ${p.name} plan (${termLength(term)})${welcome ? ', welcome offer' : ''}`.slice(0, 100)],
    ['custom_str1', user.id],
    ['custom_str2', plan],
    ['custom_str3', term],
    ['custom_str4', id],
    ['subscription_type', long ? '2' : '1'],
    ...(long ? [] : [['recurring_amount', amounts.renew.toFixed(2)], ['frequency', term === 'year' ? '6' : '3'], ['cycles', '0']] as [string, string][]), // 3 = monthly, 6 = annual
  ];
  fields.push(['signature', payfastSignature(fields)]);
  return { action: `${payfastHost()}/eng/process`, fields: Object.fromEntries(fields) };
}

/** End of a term that starts now, as a unix timestamp. */
export function termEnd(term: BillingTerm, from = new Date()) {
  const d = new Date(from); d.setMonth(d.getMonth() + TERM_MONTHS[term]);
  return Math.floor(d.getTime() / 1000);
}

// ---------- PayFast API (saved-card renewals, cancelling) ----------
/** Signed request to the PayFast API: every header and body value plus the passphrase, sorted by name, url-encoded, MD5. */
export async function payfastApi(method: 'GET' | 'POST' | 'PUT', path: string, body: Record<string, string> = {}) {
  const merchant = process.env.PAYFAST_MERCHANT_ID;
  if (!merchant) throw new HttpError(503, 'PayFast is not configured.');
  const headers: Record<string, string> = { 'merchant-id': merchant, version: 'v1', timestamp: new Date().toISOString().split('.')[0] };
  const all: Record<string, string> = { ...headers, ...body, ...(process.env.PAYFAST_PASSPHRASE ? { passphrase: process.env.PAYFAST_PASSPHRASE.trim() } : {}) };
  const str = Object.keys(all).sort().map((k) => `${k}=${encodeURIComponent(all[k]).replace(/%20/g, '+')}`).join('&');
  headers.signature = createHash('md5').update(str).digest('hex');
  const url = `https://api.payfast.co.za${path}${process.env.PAYFAST_SANDBOX === '1' ? '?testing=true' : ''}`;
  const res = await fetch(url, { method, headers: { ...headers, ...(method !== 'GET' ? { 'content-type': 'application/x-www-form-urlencoded' } : {}) }, body: method !== 'GET' ? new URLSearchParams(body).toString() : undefined });
  const json = await res.json().catch(() => ({}));
  return { ok: res.ok && (json?.status === 'success' || json?.code === 200), status: res.status, json };
}

/** Charge a renewal to a saved card (2 and 3 year plans). Amount in rand. */
export async function payfastChargeToken(token: string, amount: number, itemName: string) {
  const r = await payfastApi('POST', `/subscriptions/${encodeURIComponent(token)}/adhoc`, { amount: String(Math.round(amount * 100)), item_name: itemName.slice(0, 100) });
  const resp = r.json?.data?.response;
  const paid = r.ok && (resp === true || resp?.status === 'COMPLETE' || resp?.payment_status === 'COMPLETE' || /success|complete/i.test(String(r.json?.data?.message ?? '')));
  return { paid, paymentId: String(resp?.pf_payment_id ?? r.json?.data?.pf_payment_id ?? ''), message: String(r.json?.data?.message ?? r.json?.message ?? `HTTP ${r.status}`) };
}

/** Cancel a PayFast recurring subscription or saved-card agreement. */
export async function payfastCancel(token: string) {
  return payfastApi('PUT', `/subscriptions/${encodeURIComponent(token)}/cancel`);
}

