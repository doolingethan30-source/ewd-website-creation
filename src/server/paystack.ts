import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { PLANS, PLAN_ORDER, acceptedAmounts, planPrice } from '@/core/plans';
import type { BillingInterval } from '@/core/plans';
import type { PlanId } from '@/core/types';
import { HttpError } from './http';

/**
 * Paystack (South Africa) for EWD's own subscription plans.
 * Plans are created in Paystack automatically the first time they're needed — nothing to set up by hand.
 */
const SECRET = () => process.env.PAYSTACK_SECRET_KEY || '';
export const paystackConfigured = () => !!SECRET();

async function ps<T = any>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  if (!paystackConfigured()) throw new HttpError(503, 'Paystack is not configured (PAYSTACK_SECRET_KEY).');
  const res = await fetch(`https://api.paystack.co${path}`, {
    method: init.method ?? 'GET',
    headers: { Authorization: `Bearer ${SECRET()}`, 'Content-Type': 'application/json' },
    body: init.body ? JSON.stringify(init.body) : undefined,
    cache: 'no-store',
  });
  const json: any = await res.json().catch(() => ({}));
  if (!res.ok || json.status === false) throw new HttpError(res.status >= 500 ? 502 : 400, `Paystack: ${json.message || res.statusText}`);
  return json.data as T;
}

const planName = (plan: PlanId, interval: BillingInterval) => `EWD ${PLANS[plan].name} (${interval === 'year' ? 'annual' : 'monthly'})`;
const cents = (rand: number) => Math.round(rand * 100);

/** Find (or create) the Paystack plan for an EWD plan + billing period. */
export async function paystackPlanCode(plan: PlanId, interval: BillingInterval): Promise<string> {
  const name = planName(plan, interval);
  const amount = cents(planPrice(plan, interval));
  const list = await ps<any[]>('/plan?perPage=100');
  const hit = (list ?? []).find((p) => p.name === name && Number(p.amount) === amount && String(p.currency).toUpperCase() === 'ZAR' && !p.is_deleted && !p.is_archived);
  if (hit) return hit.plan_code;
  const created = await ps<any>('/plan', { method: 'POST', body: { name, amount, interval: interval === 'year' ? 'annually' : 'monthly', currency: 'ZAR', description: `${PLANS[plan].name} plan for EWD Website Creation` } });
  return created.plan_code;
}

export async function paystackCheckout(o: { email: string; userId: string; plan: PlanId; interval: BillingInterval; callbackUrl: string }): Promise<string> {
  const planCode = await paystackPlanCode(o.plan, o.interval);
  const data = await ps<{ authorization_url: string }>('/transaction/initialize', {
    method: 'POST',
    body: { email: o.email, amount: String(cents(planPrice(o.plan, o.interval))), currency: 'ZAR', plan: planCode, callback_url: o.callbackUrl, metadata: { userId: o.userId, plan: o.plan, interval: o.interval, source: 'ewd-plan' } },
  });
  return data.authorization_url;
}

/** Link where the customer can update their card or cancel their subscription (hosted by Paystack). */
export async function paystackManageLink(subscriptionCode: string): Promise<string> {
  const data = await ps<{ link: string }>(`/subscription/${encodeURIComponent(subscriptionCode)}/manage/link`);
  return data.link;
}

/** Stop a subscription (used when a customer switches plan, so they're never billed twice). */
export async function paystackDisable(code: string, emailToken: string): Promise<void> {
  await ps('/subscription/disable', { method: 'POST', body: { code, token: emailToken } });
}

/** Paystack signs webhooks with HMAC-SHA512 of the raw body using your secret key. */
export function paystackSignatureOk(rawBody: string, signature: string | null): boolean {
  if (!signature || !paystackConfigured()) return false;
  const want = createHmac('sha512', SECRET()).update(rawBody).digest('hex');
  return want.length === signature.length && timingSafeEqual(Buffer.from(want), Buffer.from(signature));
}

/** Which EWD plan a Paystack plan (or amount) belongs to. */
export function planFromPaystack(p: { name?: string; amount?: number } | null | undefined, amountCents?: number): PlanId | null {
  const name = p?.name ?? '';
  const byName = PLAN_ORDER.find((id) => id !== 'free' && name.startsWith('EWD ') && name.includes(` ${PLANS[id].name} (`));
  if (byName) return byName;
  const rand = (amountCents ?? Number(p?.amount ?? 0)) / 100;
  return PLAN_ORDER.find((id) => id !== 'free' && acceptedAmounts(id).some((a) => Math.abs(a - rand) < 0.01)) ?? null;
}
