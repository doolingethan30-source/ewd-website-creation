import type { PlanId } from '@/core/types';
import { acceptedAmounts } from '@/core/plans';
import { setPlan } from '@/server/billing';
import { paystackDisable, paystackSignatureOk, planFromPaystack } from '@/server/paystack';
import { serviceClient } from '@/server/supabase';

export const runtime = 'nodejs';

/** Paystack webhook for EWD plan subscriptions. Set this URL in Paystack → Settings → API Keys & Webhooks. */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!paystackSignatureOk(raw, req.headers.get('x-paystack-signature'))) return new Response('Bad signature', { status: 401 });
  const { event, data } = JSON.parse(raw || '{}') as { event: string; data: any };
  const meta = typeof data?.metadata === 'string' ? (() => { try { return JSON.parse(data.metadata); } catch { return {}; } })() : (data?.metadata ?? {});
  const email = String(data?.customer?.email ?? '').toLowerCase();
  const userByEmail = async () => {
    if (!email) return null;
    const { data: p } = await serviceClient().from('profiles').select('id').ilike('email', email).maybeSingle();
    return (p?.id as string) ?? null;
  };

  switch (event) {
    case 'charge.success': {
      // First payment of a subscription carries our metadata; renewals keep the plan as it is.
      if (meta?.source !== 'ewd-plan' || !meta.userId) break;
      const plan = meta.plan as PlanId;
      if (!acceptedAmounts(plan).some((a) => Math.abs(Number(data.amount) / 100 - a) < 0.01)) return new Response('Amount mismatch', { status: 400 });
      await setPlan(meta.userId, plan, 'paystack', { id: data.plan?.plan_code ? `ps_pending_${meta.userId}` : String(data.reference), status: 'active', raw: { reference: data.reference } });
      break;
    }
    case 'subscription.create': {
      const userId = await userByEmail(); const plan = planFromPaystack(data?.plan);
      if (!userId || !plan) break;
      const db = serviceClient();
      await db.from('subscriptions').delete().eq('id', `ps_pending_${userId}`);
      // Switching plans: cancel any other active Paystack subscription so the customer is never billed twice.
      const { data: older } = await db.from('subscriptions').select('id, raw').eq('user_id', userId).eq('provider', 'paystack').eq('status', 'active').neq('id', data.subscription_code);
      for (const o of older ?? []) {
        const token = (o.raw as any)?.email_token;
        if (String(o.id).startsWith('SUB_') && token) await paystackDisable(o.id, token).catch((e) => console.error('[paystack] disable old', o.id, e));
        await db.from('subscriptions').update({ status: 'replaced', updated_at: new Date().toISOString() }).eq('id', o.id);
      }
      await setPlan(userId, plan, 'paystack', { id: data.subscription_code, status: 'active', periodEnd: data.next_payment_date ? Math.floor(new Date(data.next_payment_date).getTime() / 1000) : null, raw: { subscription_code: data.subscription_code, email_token: data.email_token } });
      break;
    }
    case 'subscription.not_renew': {
      // Cancelled by the customer: they keep the plan until the period they paid for ends (subscription.disable follows).
      const userId = await userByEmail();
      if (userId) await serviceClient().from('subscriptions').update({ status: 'non-renewing', updated_at: new Date().toISOString() }).eq('id', data.subscription_code);
      break;
    }
    case 'subscription.disable': {
      const userId = await userByEmail();
      // Only downgrade if this is the customer's current subscription (not one replaced by a plan switch).
      const { data: cur } = userId ? await serviceClient().from('subscriptions').select('status').eq('id', data.subscription_code).maybeSingle() : { data: null };
      if (userId && cur?.status !== 'replaced') await setPlan(userId, 'free', 'paystack', { id: data.subscription_code, status: String(data.status ?? 'cancelled'), raw: { subscription_code: data.subscription_code } });
      break;
    }
  }
  return new Response('OK');
}
