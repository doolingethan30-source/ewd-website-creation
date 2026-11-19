import { appUrl, stripe } from '@/server/billing';
import { handler, json } from '@/server/http';
import { getProfile, requireAccount } from '@/server/supabase';

export const runtime = 'nodejs';

export const POST = handler(async (req: Request) => {
  const { user } = await requireAccount('manage billing');
  const profile = await getProfile(user.id);
  if (!profile.stripe_customer_id) return json({ message: 'Your subscription is managed by PayFast — manage or cancel it from your PayFast account or the link in your receipt email.' });
  const s = await stripe().billingPortal.sessions.create({ customer: profile.stripe_customer_id, return_url: `${appUrl(req)}/dashboard/billing` });
  return json({ redirectUrl: s.url });
});
