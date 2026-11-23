import { z } from 'zod';
import { dispatch, type PublicAction } from '@/core/biz/engine';
import { BizError } from '@/core/biz/pricing';
import { engineCtx } from '@/server/biz';
import { appUrl } from '@/server/billing';
import { clientIp, handler, json, rateLimit } from '@/server/http';

export const runtime = 'nodejs';

const ACTIONS = ['quote', 'cart', 'checkout', 'order', 'slots', 'book', 'booking', 'rsvp', 'subscribe', 'form', 'member_signup', 'member_login', 'member_content', 'lesson', 'review', 'waitlist', 'paylink', 'paylink_pay'] as const;
const LIMITS: Partial<Record<PublicAction, number>> = { checkout: 10, book: 10, rsvp: 10, subscribe: 10, member_signup: 5, member_login: 15, form: 10, review: 5, waitlist: 10, paylink: 60, paylink_pay: 20 };
const Body = z.object({ siteId: z.string().max(64), action: z.enum(ACTIONS), payload: z.record(z.string(), z.any()).default({}) });

/** Public endpoint for visitor actions on published sites (checkout, bookings, RSVPs, members…). */
export const POST = handler(async (req: Request) => {
  const { siteId, action, payload } = Body.parse(await req.json());
  rateLimit(`site:${action}:${clientIp(req)}`, LIMITS[action] ?? 60, 10 * 60_000);
  if (JSON.stringify(payload).length > 20_000) return json({ error: 'Request too large.' }, 413);
  try {
    const ctx = await engineCtx(siteId, appUrl(req));
    return json(await dispatch(ctx, action, payload));
  } catch (e) {
    if (e instanceof BizError) return json({ error: e.message }, e.code === 'auth' ? 401 : e.code === 'not_found' ? 404 : e.code === 'stock' || e.code === 'unavailable' ? 409 : 400);
    throw e;
  }
});
