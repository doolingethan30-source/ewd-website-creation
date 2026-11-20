import 'server-only';
import { createHash } from 'node:crypto';
import Stripe from 'stripe';
import { PLANS, planPrice, type BillingInterval } from '@/core/plans';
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

export async function setPlan(userId: string, plan: PlanId, provider: 'stripe' | 'payfast' | 'paystack', sub: { id: string; status: string; periodEnd?: number | null; raw?: unknown }) {
  const admin = serviceClient();
  await admin.from('profiles').update({ plan, billing_provider: provider }).eq('id', userId);
  await admin.from('subscriptions').upsert({ id: sub.id, user_id: userId, provider, plan, status: sub.status, current_period_end: sub.periodEnd ? new Date(sub.periodEnd * 1000).toISOString() : null, raw: sub.raw ?? null, updated_at: new Date().toISOString() });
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

export function payfastCheckoutFields(req: Request, user: { id: string; email: string; name: string }, plan: PlanId, interval: BillingInterval = 'month') {
  if (!process.env.PAYFAST_MERCHANT_ID || !process.env.PAYFAST_MERCHANT_KEY) throw new HttpError(503, 'PayFast is not configured (PAYFAST_MERCHANT_ID / PAYFAST_MERCHANT_KEY).');
  const p = PLANS[plan];
  const base = appUrl(req);
  const amount = planPrice(plan, interval).toFixed(2);
  const fields: [string, string][] = [
    ['merchant_id', process.env.PAYFAST_MERCHANT_ID],
    ['merchant_key', process.env.PAYFAST_MERCHANT_KEY],
    ['return_url', `${base}/dashboard/billing?status=success`],
    ['cancel_url', `${base}/dashboard/billing?status=cancelled`],
    ['notify_url', `${base}/api/billing/payfast/itn`],
    ['name_first', user.name.split(' ')[0] || 'EWD'],
    ['email_address', user.email],
    ['m_payment_id', `${user.id}:${plan}:${interval}:${Date.now()}`],
    ['amount', amount],
    ['item_name', `EWD Website Creation — ${p.name} plan (${interval === 'year' ? 'annual' : 'monthly'})`],
    ['custom_str1', user.id],
    ['custom_str2', plan],
    ['custom_str3', interval],
    ['subscription_type', '1'],
    ['recurring_amount', amount],
    ['frequency', interval === 'year' ? '6' : '3'], // PayFast: 3 = monthly, 6 = annual
    ['cycles', '0'],
  ];
  fields.push(['signature', payfastSignature(fields)]);
  return { action: `${payfastHost()}/eng/process`, fields: Object.fromEntries(fields) };
}
