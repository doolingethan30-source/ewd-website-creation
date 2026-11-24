import { z } from 'zod';
import { payfastCancel } from '@/server/billing';
import { HttpError, handler, json } from '@/server/http';
import { requireAccount, serviceClient } from '@/server/supabase';

export const runtime = 'nodejs';

/**
 * Turn auto-renew on or off for the current plan. Off: the plan stays until the end of the term, then moves to Free.
 * For monthly and 1 year PayFast plans, turning it off cancels the PayFast subscription (it can't be switched back on;
 * choose the plan again instead). 2 and 3 year plans keep the saved card, so they can be switched back on.
 */
export const POST = handler(async (req: Request) => {
  const { on } = z.object({ on: z.boolean() }).parse(await req.json());
  const { user } = await requireAccount('manage your plan');
  const db = serviceClient();
  const { data: sub } = await db.from('subscriptions').select('*').eq('user_id', user.id).in('status', ['active', 'past_due', 'non-renewing']).order('updated_at', { ascending: false }).limit(1).maybeSingle();
  if (!sub) throw new HttpError(404, 'No active plan to change.');
  if (sub.provider !== 'payfast') throw new HttpError(400, 'Manage this plan from Manage billing.');
  if (!sub.card_token) {
    if (on) throw new HttpError(400, sub.auto_renew ? 'Auto-renew is already on.' : 'This plan was cancelled. Choose a plan again to restart it.');
    const r = await payfastCancel(sub.id);
    if (!r.ok) throw new HttpError(502, 'PayFast could not cancel the subscription right now. Please try again, or cancel from your PayFast account.');
  }
  await db.from('subscriptions').update({ auto_renew: on, status: on ? 'active' : 'non-renewing', updated_at: new Date().toISOString() }).eq('id', sub.id);
  return json({ autoRenew: on, endsAt: sub.current_period_end });
});
