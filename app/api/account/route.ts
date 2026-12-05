import { payfastCancel, stripe } from '@/server/billing';
import { HttpError, handler, json } from '@/server/http';
import { paystackDisable } from '@/server/paystack';
import { requireUser, serviceClient } from '@/server/supabase';

export const runtime = 'nodejs';

const NOT_DELETED = 'Your account was not deleted: we couldn’t cancel your paid plan with the payment provider. Please try again in a minute, or cancel the subscription in your payment account first.';

/**
 * Delete the account. Paid plans are cancelled with the payment provider first, so a deleted account is
 * never billed again. If a recurring subscription can't be cancelled, nothing is deleted.
 */
export const DELETE = handler(async () => {
  const { user } = await requireUser();
  const admin = serviceClient();
  const { data: subs } = await admin.from('subscriptions').select('id, provider, status, card_token, raw').eq('user_id', user.id).in('status', ['active', 'past_due', 'trialing', 'non-renewing']);
  for (const s of subs ?? []) {
    if (s.provider === 'payfast') {
      // Monthly and yearly plans are charged by PayFast itself: they must be cancelled. Saved-card (2 and 3 year)
      // plans are only charged by EWD, and that stops with the account, so a failed cancel there is not fatal.
      if (s.status === 'non-renewing' && !s.card_token) continue;
      const r = await payfastCancel(s.id).catch(() => ({ ok: false }));
      if (!r.ok && !s.card_token) throw new HttpError(502, NOT_DELETED);
    } else if (s.provider === 'stripe') {
      try { await stripe().subscriptions.cancel(s.id); } catch (e: any) { if (e?.code !== 'resource_missing') throw new HttpError(502, NOT_DELETED); }
    } else if (s.provider === 'paystack') {
      const token = (s.raw as any)?.email_token;
      if (String(s.id).startsWith('SUB_') && token) { try { await paystackDisable(s.id, token); } catch { throw new HttpError(502, NOT_DELETED); } }
    }
  }
  const { data: files } = await admin.from('media').select('path').eq('owner_id', user.id);
  if (files?.length) await admin.storage.from('media').remove(files.map((f) => f.path));
  await admin.auth.admin.deleteUser(user.id); // cascades to all owned rows, including saved cards for domain renewals
  return json({ ok: true });
});
