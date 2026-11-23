import { z } from 'zod';
import { ownerOp } from '@/core/biz/owner';
import { BizError } from '@/core/biz/pricing';
import { engineCtx } from '@/server/biz';
import { appUrl } from '@/server/billing';
import { HttpError, handler, json, rateLimit } from '@/server/http';
import { getProfile, requireUser, serviceClient } from '@/server/supabase';
import { sitePaymentsOp } from '@/server/site-payments';

export const runtime = 'nodejs';
export const maxDuration = 60;

const OPS = ['process_due', 'mark_order_paid', 'remind_cart', 'send_campaign', 'send_message', 'confirm_booking', 'send_invoice', 'moderate_review', 'kitchen_status', 'notify_waitlist', 'dev_list', 'create_api_key', 'revoke_api_key', 'save_webhook', 'delete_webhook', 'test_webhook', 'webhook_secret', 'set_webhook_active', 'payments_get', 'payments_save', 'payments_disconnect', 'paylink_create', 'paylink_cancel'] as const;
const ROLES: Record<(typeof OPS)[number], string[]> = {
  process_due: ['admin', 'editor', 'staff'], mark_order_paid: ['admin', 'editor', 'staff'], remind_cart: ['admin', 'editor'],
  send_campaign: ['admin', 'editor'], send_message: ['admin', 'editor', 'staff'], confirm_booking: ['admin', 'editor', 'staff'], send_invoice: ['admin', 'editor', 'staff'],
  moderate_review: ['admin', 'editor', 'staff'], kitchen_status: ['admin', 'editor', 'staff'], notify_waitlist: ['admin', 'editor', 'staff'],
  // Developer secrets: owner and admins only.
  dev_list: ['admin'], create_api_key: ['admin'], revoke_api_key: ['admin'], save_webhook: ['admin'], delete_webhook: ['admin'], test_webhook: ['admin'], webhook_secret: ['admin'], set_webhook_active: ['admin'],
  // The site's own PayFast account: owner and admins only.
  payments_get: ['admin'], payments_save: ['admin'], payments_disconnect: ['admin'],
  // Pay links: anyone who takes payments for the business.
  paylink_create: ['admin', 'editor', 'staff'], paylink_cancel: ['admin', 'editor', 'staff'],
};

/** Owner/team business operations that need server-side messaging or payment logic. */
export const POST = handler(async (req: Request) => {
  const { siteId, op, payload } = z.object({ siteId: z.string(), op: z.enum(OPS), payload: z.record(z.string(), z.any()).default({}) }).parse(await req.json());
  const { user, sb } = await requireUser();
  rateLimit(`biz:${user.id}:${op}`, op === 'send_campaign' ? 5 : 60, 60_000);
  const { data: ok } = await sb.rpc('site_role_ok', { p_site: siteId, roles: ROLES[op] });
  if (!ok) throw new HttpError(403, 'You do not have permission for this action.');
  // Plan of the site owner (team members act under the owner's plan).
  const { data: siteRow } = await serviceClient().from('sites').select('owner_id').eq('id', siteId).single();
  const plan = siteRow ? (await getProfile(siteRow.owner_id)).plan : 'free';
  if (op === 'payments_get' || op === 'payments_save' || op === 'payments_disconnect') return json(await sitePaymentsOp(siteId, op, payload));
  if (op === 'delete_webhook') {
    const { data: rec } = await serviceClient().from('biz_records').select('id').eq('id', payload.id).eq('site_id', siteId).eq('kind', 'webhook').maybeSingle();
    if (!rec) throw new HttpError(404, 'Webhook not found.');
  }
  try {
    return json(await ownerOp(await engineCtx(siteId, appUrl(req)), op, payload, plan));
  } catch (e) {
    if (e instanceof BizError) throw new HttpError(400, e.message);
    if (op.startsWith('paylink') && /biz_records_kind_check|violates check constraint/i.test(String((e as any)?.message ?? ''))) throw new HttpError(503, 'Pay links need a one-time database update (supabase/migrations/0010_pay_links.sql). Ask the EWD administrator to run it.');
    throw e;
  }
});
