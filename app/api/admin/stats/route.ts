import { computeAdminStats, excludedEmails } from '@/core/admin';
import { HttpError, handler, json } from '@/server/http';
import { requireUser, serviceClient } from '@/server/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Owner dashboard: platform-wide numbers. Administrators only (profiles.is_admin). */
export const GET = handler(async () => {
  const { user } = await requireUser();
  const db = serviceClient();
  const { data: me } = await db.from('profiles').select('is_admin').eq('id', user.id).single();
  if (!me?.is_admin) throw new HttpError(403, 'Only administrators can see the owner dashboard.');
  const since = new Date(Date.now() - 30 * 864e5).toISOString();
  const [profiles, sites, published, ai, enquiries, visits] = await Promise.all([
    db.from('profiles').select('id, email, full_name, plan, created_at').neq('email', '').order('created_at', { ascending: false }).limit(10000),
    db.from('sites').select('owner_id, status').limit(50000),
    db.from('published_sites').select('*', { count: 'exact', head: true }),
    db.from('ai_usage').select('credits, created_at').gte('created_at', since).limit(50000),
    db.from('form_submissions').select('*', { count: 'exact', head: true }).gte('created_at', since),
    db.from('page_views').select('*', { count: 'exact', head: true }).gte('created_at', since),
  ]);
  if (profiles.error) throw new Error(profiles.error.message);
  return json(computeAdminStats({
    users: (profiles.data ?? []).map((p: any) => ({ id: p.id, email: p.email ?? '', name: p.full_name ?? '', plan: p.plan, createdAt: p.created_at })),
    sites: (sites.data ?? []).map((s: any) => ({ ownerId: s.owner_id, status: s.status })),
    published: published.count ?? 0,
    ai: (ai.data ?? []).map((a: any) => ({ credits: a.credits, at: a.created_at })),
    enquiries30: enquiries.count ?? 0, visits30: visits.count ?? 0,
    exclude: excludedEmails(process.env.ADMIN_EXCLUDE_EMAILS),
  }));
});
