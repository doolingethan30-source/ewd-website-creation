import { z } from 'zod';
import { PLANS } from '@/core/plans';
import { splitPublic } from '@/core/biz/defaults';
import { publishSnapshot } from '@/core/publish';
import { handler, json } from '@/server/http';
import { builtinTemplate } from '@/core/templates';
import { premiumPublishBlock } from '@/data/templates';
import { loadOwnedSite } from '@/server/sites';
import { getProfile, requireAccount, serviceClient } from '@/server/supabase';

export const runtime = 'nodejs';
const Body = z.object({ siteId: z.string() });

export const POST = handler(async (req: Request) => {
  const { siteId } = Body.parse(await req.json());
  const { user, sb } = await requireAccount('publish your website');
  const site = await loadOwnedSite(sb, siteId);
  const profile = await getProfile(user.id);
  const plan = PLANS[profile.plan];
  const { count } = await serviceClient().from('published_sites').select('*', { count: 'exact', head: true }).eq('owner_id', user.id).neq('site_id', site.id);
  if ((count ?? 0) >= plan.limits.publishedSites) return json({ error: `Your ${plan.name} plan includes ${plan.limits.publishedSites} published website${plan.limits.publishedSites > 1 ? 's' : ''}. Unpublish one or upgrade.` }, 402);
  // Premium templates are free to edit; publishing them needs a paid plan.
  if (site.templateId) {
    const { data: rec } = await serviceClient().from('templates').select('data').eq('id', site.templateId).maybeSingle();
    const block = premiumPublishBlock(profile.plan, (rec?.data as any) ?? builtinTemplate(site.templateId));
    if (block) return json({ error: block }, 402);
  }
  const now = new Date().toISOString();
  const snapshot = publishSnapshot(site, profile.plan, now);
  const admin = serviceClient();
  const active = site.customDomain?.status === 'active' ? site.customDomain.domain : null;
  const { pub, priv } = splitPublic(snapshot);
  const { error } = await admin.from('published_sites').upsert({ site_id: site.id, owner_id: user.id, slug: site.slug, custom_domain: active, document: pub, private_document: priv, published_at: now });
  if (error) throw new Error(error.message);
  await admin.from('sites').update({ status: 'published', published_at: now }).eq('id', site.id);
  await admin.from('site_versions').insert({ id: 'ver' + crypto.randomUUID().replace(/-/g, '').slice(0, 12), site_id: site.id, owner_id: user.id, label: 'Published', kind: 'publish', snapshot });
  return json({ site: { ...site, status: 'published', publishedAt: now } });
});

export const DELETE = handler(async (req: Request) => {
  const { siteId } = Body.parse(await req.json());
  const { sb } = await requireAccount('publish your website');
  const site = await loadOwnedSite(sb, siteId);
  const admin = serviceClient();
  await admin.from('published_sites').delete().eq('site_id', site.id);
  await admin.from('sites').update({ status: 'draft', published_at: null }).eq('id', site.id);
  return json({ site: { ...site, status: 'draft', publishedAt: undefined } });
});
