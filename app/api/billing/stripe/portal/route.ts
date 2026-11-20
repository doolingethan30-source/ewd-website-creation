import { appUrl, stripe } from '@/server/billing';
import { handler, json } from '@/server/http';
import { getProfile, requireAccount, serviceClient } from '@/server/supabase';
import { paystackManageLink } from '@/server/paystack';

export const runtime = 'nodejs';

export const POST = handler(async (req: Request) => {
  const { user } = await requireAccount('manage billing');
  const profile = await getProfile(user.id);
  if ((profile as any).billing_provider === 'paystack') {
    const { data: sub } = await serviceClient().from('subscriptions').select('id').eq('user_id', user.id).eq('provider', 'paystack').like('id', 'SUB_%').order('updated_at', { ascending: false }).limit(1).maybeSingle();
    if (!sub) return json({ message: 'Your Paystack subscription is still being set up — try again in a minute, or use the link in your Paystack receipt email.' });
    return json({ redirectUrl: await paystackManageLink(sub.id) });
  }
  if (!profile.stripe_customer_id) return json({ message: 'Your subscription is managed by PayFast — manage or cancel it from your PayFast account or the link in your receipt email.' });
  const s = await stripe().billingPortal.sessions.create({ customer: profile.stripe_customer_id, return_url: `${appUrl(req)}/dashboard/billing` });
  return json({ redirectUrl: s.url });
});
