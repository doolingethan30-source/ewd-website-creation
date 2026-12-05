import { z } from 'zod';
import { dispatch, type PublicAction } from '@/core/biz/engine';
import { BizError } from '@/core/biz/pricing';
import { engineCtx } from '@/server/biz';
import { appUrl } from '@/server/billing';
import { clientIp, handler, json, rateLimit, rateLimitShared } from '@/server/http';

export const runtime = 'nodejs';
export const maxDuration = 30;

const ACTIONS = ['quote', 'cart', 'checkout', 'order', 'slots', 'book', 'booking', 'rsvp', 'subscribe', 'form', 'member_signup', 'member_login', 'member_content', 'lesson', 'review', 'waitlist', 'paylink', 'paylink_pay', 'chat', 'chat_lead', 'chat_booked'] as const;
const LIMITS: Partial<Record<PublicAction, number>> = { checkout: 10, book: 10, rsvp: 10, subscribe: 10, member_signup: 5, member_login: 15, form: 10, review: 5, waitlist: 10, paylink: 60, paylink_pay: 20, chat: 40, chat_lead: 5, chat_booked: 10 };
const Body = z.object({ siteId: z.string().max(64), action: z.enum(ACTIONS), payload: z.record(z.string(), z.any()).default({}) });

/** Public endpoint for visitor actions on published sites (checkout, bookings, RSVPs, members…). */
export const POST = handler(async (req: Request) => {
  const { siteId, action, payload } = Body.parse(await req.json());
  // Actions that create records, send messages, take payments or check passwords share one limit across all servers.
  if (LIMITS[action]) await rateLimitShared(`site:${action}:${clientIp(req)}`, LIMITS[action]!, 10 * 60_000);
  else rateLimit(`site:${action}:${clientIp(req)}`, 60, 10 * 60_000);
  // New chat conversations cost the site owner 1 AI credit each: limit how many one visitor (and the whole site) can start.
  if (action === 'chat' && !payload.id) { await rateLimitShared(`chat-new:${clientIp(req)}`, 6, 60 * 60_000); await rateLimitShared(`chat-new-site:${siteId}`, 150, 60 * 60_000); }
  if (JSON.stringify(payload).length > 20_000) return json({ error: 'Request too large.' }, 413);
  try {
    const ctx = await engineCtx(siteId, appUrl(req));
    return json(await dispatch(ctx, action, payload));
  } catch (e) {
    if (action === 'chat' && /biz_records_kind_check|violates check constraint/i.test(String((e as any)?.message ?? ''))) return json({ error: 'The chat is being set up. Please try again later.' }, 503);
    if (e instanceof BizError) return json({ error: e.message }, e.code === 'auth' ? 401 : e.code === 'not_found' ? 404 : e.code === 'stock' || e.code === 'unavailable' ? 409 : 400);
    throw e;
  }
});
