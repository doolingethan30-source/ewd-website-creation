import { LIVE_ADMIN_EMAIL, LIVE_WINDOW_MS, canSeeLive, topPages } from '@/core/live';
import { HttpError, handler, json } from '@/server/http';
import { requireUser, serviceClient } from '@/server/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Live visitor count. Only the owner's signed-in account may read it; everyone else gets a 403. */
export const GET = handler(async () => {
  const { user } = await requireUser();
  if (!user.email_confirmed_at || !canSeeLive(user.email, process.env.LIVE_COUNT_EMAIL || LIVE_ADMIN_EMAIL)) throw new HttpError(403, 'Not available.');
  const since = new Date(Date.now() - LIVE_WINDOW_MS).toISOString();
  const { data, error } = await serviceClient().from('live_presence').select('path').gte('seen_at', since).limit(5000);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as { path: string }[];
  return json({ live: rows.length, pages: topPages(rows), at: new Date().toISOString() });
});
