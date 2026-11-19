import type Stripe from 'stripe';
import { planFromStripePrice, setPlan, stripe } from '@/server/billing';
import { markBookingPaid, markOrderPaid, markRsvpPaid } from '@/core/biz/engine';
import { engineCtx } from '@/server/biz';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const sig = req.headers.get('stripe-signature');
  if (!sig || !process.env.STRIPE_WEBHOOK_SECRET) return new Response('Webhook not configured', { status: 400 });
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (e: any) {
    return new Response(`Invalid signature: ${e.message}`, { status: 400 });
  }
  const handleSub = async (sub: Stripe.Subscription) => {
    const userId = sub.metadata?.userId;
    if (!userId) return;
    const active = ['active', 'trialing', 'past_due'].includes(sub.status);
    const plan = active ? planFromStripePrice(sub.items.data[0]?.price.id ?? '') ?? 'free' : 'free';
    await setPlan(userId, plan, 'stripe', { id: sub.id, status: sub.status, periodEnd: (sub as any).current_period_end ?? sub.items.data[0]?.current_period_end, raw: { id: sub.id } });
  };
  switch (event.type) {
    case 'checkout.session.completed': {
      const s = event.data.object as Stripe.Checkout.Session;
      if (s.mode === 'subscription' && s.subscription) await handleSub(await stripe().subscriptions.retrieve(String(s.subscription)));
      if (s.mode === 'payment' && s.metadata?.siteId && s.payment_status === 'paid') {
        const ctx = await engineCtx(s.metadata.siteId, new URL(req.url).origin);
        const amount = (s.amount_total ?? 0) / 100;
        if (s.metadata.kind === 'order') await markOrderPaid(ctx, s.metadata.id, { provider: 'stripe', ref: String(s.payment_intent ?? s.id) });
        if (s.metadata.kind === 'booking') await markBookingPaid(ctx, s.metadata.id, amount);
        if (s.metadata.kind === 'rsvp') await markRsvpPaid(ctx, s.metadata.id);
      }
      break;
    }
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted':
      await handleSub(event.data.object as Stripe.Subscription);
      break;
  }
  return Response.json({ received: true });
}
