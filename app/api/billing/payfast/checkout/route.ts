import { z } from 'zod';
import { payfastCheckoutFields } from '@/server/billing';
import { HttpError, handler, json } from '@/server/http';
import { getProfile, requireAccount } from '@/server/supabase';

export const runtime = 'nodejs';

export const POST = handler(async (req: Request) => {
  const { plan, interval } = z.object({ plan: z.enum(['free', 'starter', 'pro', 'business']), interval: z.enum(['month', 'year']).default('month') }).parse(await req.json());
  if (plan === 'free') throw new HttpError(400, 'To downgrade to Free, cancel your PayFast subscription.');
  const { user } = await requireAccount('choose a plan');
  const profile = await getProfile(user.id);
  return json({ form: payfastCheckoutFields(req, { id: user.id, email: profile.email, name: (profile as any).full_name ?? '' }, plan, interval) });
});
