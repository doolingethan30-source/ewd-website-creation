import { z } from 'zod';
import { appUrl, stripe, stripePrice } from '@/server/billing';
import { HttpError, handler, json } from '@/server/http';
import { getProfile, requireAccount, serviceClient } from '@/server/supabase';

export const runtime = 'nodejs';

export const POST = handler(async (req: Request) => {
  const { plan, interval } = z.object({ plan: z.enum(['free', 'starter', 'pro', 'business']), interval: z.enum(['month', 'year']).default('month') }).parse(await req.json());
  const { user } = await requireAccount('choose a plan');
  const profile = await getProfile(user.id);
  if (plan === 'free') throw new HttpError(400, 'To downgrade to Free, cancel your subscription from Manage billing.');
  let customer = profile.stripe_customer_id;
  if (!customer) {
    customer = (await stripe().customers.create({ email: profile.email, metadata: { userId: user.id } })).id;
    await serviceClient().from('profiles').update({ stripe_customer_id: customer }).eq('id', user.id);
  }
  const session = await stripe().checkout.sessions.create({
    mode: 'subscription',
    customer,
    line_items: [{ price: stripePrice(plan, interval), quantity: 1 }],
    allow_promotion_codes: true,
    success_url: `${appUrl(req)}/dashboard/billing?status=success`,
    cancel_url: `${appUrl(req)}/dashboard/billing?status=cancelled`,
    metadata: { userId: user.id, plan, interval },
    subscription_data: { metadata: { userId: user.id, plan, interval } },
  });
  return json({ redirectUrl: session.url });
});
