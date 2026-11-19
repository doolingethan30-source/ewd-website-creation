import { summarize } from '@/core/analytics';
import { HttpError, handler, json } from '@/server/http';
import { requireUser } from '@/server/supabase';

export const runtime = 'nodejs';

export const GET = handler(async (req: Request) => {
  const siteId = new URL(req.url).searchParams.get('siteId');
  if (!siteId) throw new HttpError(400, 'siteId required');
  const { sb } = await requireUser();
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  // RLS guarantees only views of sites this user can access are returned.
  const [views, { count: submissions }] = await Promise.all([
    sb.from('page_views').select('path, visitor, created_at, source, device').eq('site_id', siteId).gte('created_at', since).limit(50000)
      .then((r) => (r.error ? sb.from('page_views').select('path, visitor, created_at').eq('site_id', siteId).gte('created_at', since).limit(50000) : r)),
    sb.from('form_submissions').select('*', { count: 'exact', head: true }).eq('site_id', siteId),
  ]);
  const rows = ((views.data ?? []) as any[]).map((v) => ({ path: v.path, visitor: v.visitor, at: v.created_at, source: v.source ?? null, device: v.device ?? null }));
  return json(summarize(rows, submissions ?? 0));
});
