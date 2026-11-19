import { PLANS, GUEST_LIMITS } from '@/core/plans';
import { handler, json } from '@/server/http';
import { getProfile, requireUser } from '@/server/supabase';

export const runtime = 'nodejs';

export const GET = handler(async () => {
  const { user, sb } = await requireUser();
  const profile = await getProfile(user.id);
  const l = user.is_anonymous ? GUEST_LIMITS : PLANS[profile.plan].limits;
  const month = new Date(); month.setUTCDate(1); month.setUTCHours(0, 0, 0, 0);
  const [{ data: sites }, { data: media }] = await Promise.all([
    sb.from('sites').select('id,name,status').eq('owner_id', user.id),
    sb.from('media').select('size').eq('owner_id', user.id),
  ]);
  const live = (sites ?? []).filter((s) => s.status === 'published');
  const visits = await Promise.all(live.map(async (s) => ({ siteId: s.id, name: s.name, count: (await sb.from('page_views').select('*', { count: 'exact', head: true }).eq('site_id', s.id).gte('created_at', month.toISOString())).count ?? 0 })));
  return json({
    sites: sites?.length ?? 0, sitesLimit: l.sites, published: live.length, publishedLimit: l.publishedSites,
    aiUsed: profile.ai_credits_used, aiLimit: l.aiCreditsPerMonth,
    storageMB: Math.round(((media ?? []).reduce((n, m) => n + Number(m.size), 0) / 1048576) * 10) / 10, storageLimitMB: l.storageMB,
    visits, visitLimit: l.monthlyVisits,
  });
});
