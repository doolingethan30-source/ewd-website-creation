import { z } from 'zod';
import { payfastCheckoutFields } from '@/server/billing';
import { HttpError, handler, json, rateLimitShared } from '@/server/http';
import { getProfile, requireAccount } from '@/server/supabase';
import { welcomeState } from '@/server/welcome';

export const runtime = 'nodejs';

export const POST = handler(async (req: Request) => {
  const { plan, interval, welcome } = z.object({ plan: z.enum(['free', 'starter', 'pro', 'business']), interval: z.enum(['month', 'year', '2year', '3year']).default('month'), welcome: z.boolean().default(false) }).parse(await req.json());
  if (plan === 'free') throw new HttpError(400, 'To downgrade to Free, cancel your PayFast subscription.');
  const { user } = await requireAccount('choose a plan');
  await rateLimitShared(`checkout:${user.id}`, 20, 10 * 60_000);
  const profile = await getProfile(user.id);
  // The discount is decided here, on the server: only if the account is still inside its welcome window and has claimed it.
  let useWelcome = false;
  if (welcome) {
    const st = await welcomeState(user.id, { isAnonymous: !!user.is_anonymous });
    if (!st.eligible || !st.claimed) throw new HttpError(400, st.reason ?? 'Claim the welcome offer first.');
    useWelcome = true;
  }
  return json({ form: await payfastCheckoutFields(req, { id: user.id, email: profile.email, name: profile.full_name ?? '' }, plan, interval, useWelcome) });
});
