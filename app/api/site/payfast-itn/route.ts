import { markBookingPaid, markOrderPaid, markRsvpPaid } from '@/core/biz/engine';
import { markPayLinkPaid } from '@/core/biz/paylinks';
import type { Booking, Order, PayLink, Rsvp } from '@/core/biz/types';
import { engineCtx } from '@/server/biz';
import { payfastItnSignatureOk } from '@/server/billing';
import { getSitePayfast, payfastHostFor } from '@/server/site-payments';

export const runtime = 'nodejs';

/** PayFast ITN for site orders, booking deposits and event tickets — verified against the site owner's own PayFast account. */
export async function POST(req: Request) {
  const body = await req.text();
  const pairs = Array.from(new URLSearchParams(body).entries());
  const d = Object.fromEntries(pairs);
  const [siteId, kind, id] = [d.custom_str1, d.custom_str2, d.custom_str3];
  const cfg = await getSitePayfast(siteId).catch(() => null);
  if (!cfg) return new Response('Unknown site', { status: 400 });
  if (d.merchant_id && d.merchant_id !== cfg.merchantId) return new Response('Merchant mismatch', { status: 400 });
  if (!payfastItnSignatureOk(pairs, cfg.passphrase || undefined)) return new Response('Bad signature', { status: 400 });
  const paramString = pairs.filter(([k]) => k !== 'signature').map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%20/g, '+')}`).join('&');
  const valid = await fetch(`${payfastHostFor(cfg.sandbox)}/eng/query/validate`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: paramString }).then((r) => r.text()).catch(() => '');
  if (valid.trim() !== 'VALID') return new Response('Validation failed', { status: 400 });
  if (d.payment_status !== 'COMPLETE') return new Response('OK');
  const ctx = await engineCtx(siteId, new URL(req.url).origin);
  const amount = Number(d.amount_gross);
  const close = (a: number) => Math.abs(a - amount) < 0.01;
  if (kind === 'order') {
    const o = (await ctx.store.list<Order>(siteId, 'order')).find((x) => x.id === id);
    if (!o || !close(o.data.total)) return new Response('Amount mismatch', { status: 400 });
    await markOrderPaid(ctx, id, { provider: 'payfast', ref: d.pf_payment_id });
  } else if (kind === 'booking') {
    const b = (await ctx.store.list<Booking>(siteId, 'booking')).find((x) => x.id === id);
    if (!b || !close(b.data.deposit)) return new Response('Amount mismatch', { status: 400 });
    await markBookingPaid(ctx, id, amount);
  } else if (kind === 'rsvp') {
    const r = (await ctx.store.list<Rsvp>(siteId, 'rsvp')).find((x) => x.id === id);
    if (!r || !close(r.data.amount)) return new Response('Amount mismatch', { status: 400 });
    await markRsvpPaid(ctx, id);
  } else if (kind === 'paylink') {
    const l = (await ctx.store.list<PayLink>(siteId, 'paylink')).find((x) => x.id === id);
    if (!l || !close(l.data.amount)) return new Response('Amount mismatch', { status: 400 });
    await markPayLinkPaid(ctx, id, { provider: 'payfast', ref: d.pf_payment_id, email: d.email_address, name: [d.name_first, d.name_last].filter(Boolean).join(' ') });
  }
  return new Response('OK');
}
