import { clientIp, handler, json, rateLimit } from '@/server/http';
import { serviceClient, supabaseConfigured } from '@/server/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Heartbeat from an open tab on the EWD app. Stores a random per-tab id and the page path only. */
export const POST = handler(async (req: Request) => {
  if (!supabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return json({ ok: false });
  rateLimit('live:' + clientIp(req), 60, 60_000);
  const { id, path } = (await req.json().catch(() => ({}))) as { id?: string; path?: string };
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{8,40}$/.test(id) || typeof path !== 'string') return json({ ok: false }, 400);
  await serviceClient().from('live_presence').upsert({ visitor: id, path: path.split('?')[0].slice(0, 120), seen_at: new Date().toISOString() });
  return json({ ok: true });
});
