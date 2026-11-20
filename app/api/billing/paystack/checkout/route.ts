import { z } from 'zod';
import { appUrl } from '@/server/billing';
import { HttpError, handler, json } from '@/server/http';
import { paystackCheckout } from '@/server/paystack';
import { getProfile, requireAccount } from '@/server/supabase';

export const runtime = 'nodejs';

export const POST = handler(async (req: Request) => {
  const { plan, interval } = z.object({ plan: z.enum(['free', 'starter', 'pro', 'business']), interval: z.enum(['month', 'year']).default('month') }).parse(await req.json());
  if (plan === 'free') throw new HttpError(400, 'To downgrade to Free, cancel your subscription from Manage billing.');
  const { user } = await requireAccount('choose a plan');
  const profile = await getProfile(user.id);
  const redirectUrl = await paystackCheckout({ email: profile.email, userId: user.id, plan, interval, callbackUrl: `${appUrl(req)}/dashboard/billing?status=success` });
  return json({ redirectUrl });
});
