import 'server-only';
import { PLANS, termLength, type BillingTerm } from '@/core/plans';
import type { PlanId } from '@/core/types';
import { payfastChargeToken, setPlan, termEnd } from './billing';
import { messenger } from './biz';
import { serviceClient } from './supabase';

const fmt = (iso: string) => new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
const rand = (n: number) => 'R' + Number(n).toLocaleString('en-ZA', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).replace(/,/g, ' ');
const MAX_ATTEMPTS = 3;

async function email(userId: string, subject: string, body: string) {
  const { data: p } = await serviceClient().from('profiles').select('email').eq('id', userId).maybeSingle();
  if (p?.email) await messenger.send({ channel: 'email', to: p.email, subject, body }).catch(() => {});
}

/**
 * Plan renewals (run by the cron):
 *  - email a reminder 7 days before any plan renews,
 *  - charge 2 and 3 year plans to the saved PayFast card when their term ends (retries daily, 3 attempts),
 *  - move plans that were cancelled to Free once the paid-for term is over.
 * Monthly and 1 year PayFast plans are charged by PayFast itself (recurring billing).
 */
export async function runRenewals(appUrl: string) {
  const db = serviceClient();
  const now = Date.now();
  let reminded = 0, charged = 0, failed = 0, ended = 0;
  const { data: subs } = await db.from('subscriptions').select('*').in('status', ['active', 'past_due', 'non-renewing']).not('current_period_end', 'is', null).lte('current_period_end', new Date(now + 7 * 864e5).toISOString()).limit(500);
  for (const s of subs ?? []) {
    const end = new Date(s.current_period_end).getTime();
    const plan = s.plan as PlanId;
    const term = (s.term ?? 'month') as BillingTerm;
    const amount = Number(s.renew_amount ?? PLANS[plan].priceZAR);
    // Reminder, once per term.
    if (s.auto_renew && s.status === 'active' && end > now && s.reminded_for !== s.current_period_end) {
      await email(s.user_id, `Your EWD ${PLANS[plan].name} plan renews on ${fmt(s.current_period_end)}`, `Hi,\n\nYour ${PLANS[plan].name} plan (${termLength(term)}) renews automatically on ${fmt(s.current_period_end)} for ${rand(amount)}.\n\nNothing to do if you'd like to keep it. To turn off auto-renew, open Plan & billing: ${appUrl}/dashboard/billing\n\nEWD Website Creation`);
      await db.from('subscriptions').update({ reminded_for: s.current_period_end }).eq('id', s.id);
      reminded++;
    }
    if (end > now) continue;
    // Cancelled, or auto-renew turned off: the paid term is over.
    if (!s.auto_renew || s.status === 'non-renewing') {
      await setPlan(s.user_id, 'free', s.provider, { id: s.id, status: 'expired' });
      await email(s.user_id, 'Your EWD plan has ended', `Hi,\n\nYour ${PLANS[plan].name} plan has ended and your account is now on the Free plan. Your websites are all still there; your premium website now shows the EWD banner.\n\nYou can choose a plan again any time: ${appUrl}/dashboard/billing`);
      ended++;
      continue;
    }
    // Saved-card renewals (2 and 3 year plans). One attempt a day.
    if (s.provider !== 'payfast' || !s.card_token) continue;
    if (s.renewal_attempts > 0 && now - new Date(s.updated_at).getTime() < 23 * 3600e3) continue;
    const r = await payfastChargeToken(s.card_token, amount, `EWD ${PLANS[plan].name} plan renewal (${termLength(term)})`).catch((e) => ({ paid: false, paymentId: '', message: String(e?.message ?? e) }));
    if (r.paid) {
      await db.from('subscriptions').update({ status: 'active', current_period_end: new Date(termEnd(term, new Date(Math.max(end, now - 3 * 864e5))) * 1000).toISOString(), last_payment_id: r.paymentId || null, renewal_attempts: 0, updated_at: new Date().toISOString() }).eq('id', s.id);
      charged++;
    } else {
      const attempts = (s.renewal_attempts ?? 0) + 1;
      if (attempts >= MAX_ATTEMPTS) {
        await setPlan(s.user_id, 'free', 'payfast', { id: s.id, status: 'payment_failed' });
        await email(s.user_id, 'We could not renew your EWD plan', `Hi,\n\nWe tried ${MAX_ATTEMPTS} times to charge ${rand(amount)} for your ${PLANS[plan].name} plan renewal and the payment didn't go through, so your account is now on the Free plan. Your websites are all still there.\n\nChoose your plan again here: ${appUrl}/dashboard/billing`);
      } else {
        await db.from('subscriptions').update({ status: 'past_due', renewal_attempts: attempts, updated_at: new Date().toISOString() }).eq('id', s.id);
        await email(s.user_id, 'Your EWD plan renewal payment failed', `Hi,\n\nWe couldn't charge ${rand(amount)} to your saved card for your ${PLANS[plan].name} plan renewal (${r.message}). We'll try again tomorrow. Your plan stays active meanwhile.\n\nManage your plan: ${appUrl}/dashboard/billing`);
      }
      failed++;
    }
  }
  return { reminded, charged, failed, ended };
}
