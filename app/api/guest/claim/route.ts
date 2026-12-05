import { z } from 'zod';
import { HttpError, clientIp, handler, json, rateLimitShared } from '@/server/http';
import { requireAccount, serviceClient } from '@/server/supabase';

export const runtime = 'nodejs';

/**
 * Transfer a guest's project(s) to the signed-in account. The browser proves it
 * owned the guest session by presenting that session's access token; the server
 * verifies it is an anonymous user before moving ownership of every row.
 */
export const POST = handler(async (req: Request) => {
  await rateLimitShared('claim:' + clientIp(req), 10, 60_000);
  const { token } = z.object({ token: z.string().min(20).max(4000) }).parse(await req.json());
  const { user } = await requireAccount('save your project');
  const admin = serviceClient();
  const { data: g, error } = await admin.auth.getUser(token);
  if (error || !g.user) return json({ error: 'Guest session expired.' }, 410);
  if (!g.user.is_anonymous) throw new HttpError(400, 'Not a guest session.');
  if (g.user.id === user.id) return json({ moved: 0 });
  const guestId = g.user.id;
  const { data: sites } = await admin.from('sites').select('id').eq('owner_id', guestId);
  const ids = (sites ?? []).map((s) => s.id);
  // Ownership moves; content, pages, images, versions and business records are untouched.
  await admin.from('sites').update({ owner_id: user.id }).eq('owner_id', guestId);
  if (ids.length) {
    await admin.from('site_versions').update({ owner_id: user.id }).in('site_id', ids);
    await admin.from('domains').update({ owner_id: user.id }).in('site_id', ids);
  }
  await admin.from('media').update({ owner_id: user.id }).eq('owner_id', guestId);
  await admin.from('components').update({ owner_id: user.id }).eq('owner_id', guestId);
  // Carry over AI credits already spent so guest → account can't be used to reset usage.
  const [{ data: gp }, { data: up }] = await Promise.all([admin.from('profiles').select('ai_credits_used').eq('id', guestId).single(), admin.from('profiles').select('ai_credits_used').eq('id', user.id).single()]);
  if (gp && up) await admin.from('profiles').update({ ai_credits_used: (up.ai_credits_used ?? 0) + (gp.ai_credits_used ?? 0) }).eq('id', user.id);
  await admin.auth.admin.deleteUser(guestId);
  return json({ moved: ids.length });
});
