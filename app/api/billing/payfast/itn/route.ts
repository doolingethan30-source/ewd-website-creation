import { PLANS, acceptedAmounts } from '@/core/plans';
import type { PlanId } from '@/core/types';
import { payfastHost, payfastSignature, setPlan } from '@/server/billing';

export const runtime = 'nodejs';

/** PayFast Instant Transaction Notification — signature + server-side validation. */
export async function POST(req: Request) {
  const body = await req.text();
  const pairs = Array.from(new URLSearchParams(body).entries());
  const data = Object.fromEntries(pairs);
  const expected = payfastSignature(pairs);
  if (data.signature !== expected) return new Response('Bad signature', { status: 400 });

  const paramString = pairs.filter(([k]) => k !== 'signature').map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%20/g, '+')}`).join('&');
  const valid = await fetch(`${payfastHost()}/eng/query/validate`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: paramString }).then((r) => r.text()).catch(() => '');
  if (valid.trim() !== 'VALID') return new Response('Validation failed', { status: 400 });

  const userId = data.custom_str1;
  const plan = data.custom_str2 as PlanId;
  if (!userId || !PLANS[plan]) return new Response('Missing metadata', { status: 400 });
  if (!acceptedAmounts(plan).some((a) => Math.abs(Number(data.amount_gross) - a) <= 0.01)) return new Response('Amount mismatch', { status: 400 });

  const status = data.payment_status; // COMPLETE | CANCELLED | FAILED
  await setPlan(userId, status === 'COMPLETE' ? plan : 'free', 'payfast', { id: data.token || data.pf_payment_id, status: status.toLowerCase(), raw: { pf_payment_id: data.pf_payment_id } });
  return new Response('OK');
}
