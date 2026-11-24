import { PLANS, TERMS, acceptedAmounts, type BillingTerm } from '@/core/plans';
import type { PlanId } from '@/core/types';
import { payfastHost, payfastItnSignatureOk, setPlan, termEnd } from '@/server/billing';
import { domainItn } from '@/server/domain-shop';
import { serviceClient } from '@/server/supabase';
import { markWelcomeUsed } from '@/server/welcome';

export const runtime = 'nodejs';
export const maxDuration = 60; // a domain payment registers the domain before answering

const near = (a: number, b: number) => Math.abs(a - b) <= 0.01;

/**
 * PayFast Instant Transaction Notification: signature, PayFast's own validation, merchant and amount checks.
 * The amount must match what the server agreed at checkout (first payment or renewal); older subscriptions
 * without a checkout record are checked against every price the plan has ever had.
 */
export async function POST(req: Request) {
  const body = await req.text();
  const pairs = Array.from(new URLSearchParams(body).entries());
  const data = Object.fromEntries(pairs);
  if (!payfastItnSignatureOk(pairs)) return new Response('Bad signature', { status: 400 });
  if (process.env.PAYFAST_MERCHANT_ID && data.merchant_id && data.merchant_id !== process.env.PAYFAST_MERCHANT_ID) return new Response('Wrong merchant', { status: 400 });

  const paramString = pairs.filter(([k]) => k !== 'signature').map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%20/g, '+')}`).join('&');
  const valid = await fetch(`${payfastHost()}/eng/query/validate`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: paramString }).then((r) => r.text()).catch(() => '');
  if (valid.trim() !== 'VALID') return new Response('Validation failed', { status: 400 });

  // Domains bought in EWD have their own orders, prices and fulfilment.
  if (data.custom_str2 === 'domain') {
    const r = await domainItn(data, process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin);
    return new Response(r.text, { status: r.ok ? 200 : 400 });
  }

  const db = serviceClient();
  const checkoutId = data.custom_str4 || data.m_payment_id;
  const { data: co } = checkoutId ? await db.from('billing_checkouts').select('*').eq('id', checkoutId).maybeSingle() : { data: null };
  const userId = co?.user_id ?? data.custom_str1;
  const plan = (co?.plan ?? data.custom_str2) as PlanId;
  const term = (co?.term ?? (TERMS.includes(data.custom_str3 as BillingTerm) ? data.custom_str3 : 'month')) as BillingTerm;
  if (!userId || !PLANS[plan]) return new Response('Missing metadata', { status: 400 });
  const amount = Number(data.amount_gross);
  const isFirst = co ? near(amount, Number(co.amount_first)) : false;
  const isRenew = co ? near(amount, Number(co.amount_renew)) : false;
  if (co ? !(isFirst || isRenew) : !acceptedAmounts(plan).some((a) => near(amount, a))) return new Response('Amount mismatch', { status: 400 });

  const status = data.payment_status; // COMPLETE | CANCELLED | FAILED
  const subId = data.token || data.pf_payment_id;
  if (status === 'COMPLETE') {
    // A saved-card renewal that the cron already recorded arrives here too: don't extend the term twice.
    const { data: existing } = await db.from('subscriptions').select('last_payment_id').eq('id', subId).maybeSingle();
    if (existing?.last_payment_id && existing.last_payment_id === data.pf_payment_id) return new Response('OK');
    await setPlan(userId, plan, 'payfast', {
      id: subId, status: 'active', periodEnd: termEnd(term), term, renewAmount: co ? Number(co.amount_renew) : amount,
      cardToken: term === '2year' || term === '3year' ? data.token : null, paymentId: data.pf_payment_id, raw: { pf_payment_id: data.pf_payment_id, checkout: checkoutId },
    });
    if (co?.welcome && isFirst) await markWelcomeUsed(userId);
  } else {
    // Cancelled: keep what they paid for until the end of the term (the cron moves them to Free then). Failed first payments end now.
    const { data: cur } = await db.from('subscriptions').select('current_period_end').eq('id', subId).maybeSingle();
    if (status === 'CANCELLED' && cur?.current_period_end && new Date(cur.current_period_end).getTime() > Date.now()) {
      await db.from('subscriptions').update({ status: 'non-renewing', auto_renew: false, updated_at: new Date().toISOString() }).eq('id', subId);
    } else {
      await setPlan(userId, 'free', 'payfast', { id: subId, status: String(status).toLowerCase(), raw: { pf_payment_id: data.pf_payment_id } });
    }
  }
  return new Response('OK');
}
