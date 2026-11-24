import { z } from 'zod';
import { PLANS, sitePlan } from '@/core/plans';
import { parseDomain, platformHosts } from '@/core/domains';
import { HttpError, handler, json } from '@/server/http';
import { loadOwnedSite } from '@/server/sites';
import { getProfile, requireAccount, serviceClient } from '@/server/supabase';
import { vercelAddDomain, vercelRemoveDomain } from '@/server/vercel';

export const runtime = 'nodejs';

export const POST = handler(async (req: Request) => {
  const body = z.object({ siteId: z.string(), domain: z.string() }).parse(await req.json());
  const parsed = parseDomain(body.domain, process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'ewdmarketing.co.za');
  if (!parsed.ok) throw new HttpError(400, parsed.error);
  const { domain, isRoot, apex } = parsed.value;
  const { user, sb } = await requireAccount('connect a domain');
  const site = await loadOwnedSite(sb, body.siteId);
  const profile = await getProfile(user.id);
  const admin = serviceClient();
  // Custom domains belong to premium websites (the paid plan applies to one website at a time, two on Business).
  if (profile.plan === 'free') throw new HttpError(402, 'Custom domains come with a paid plan.');
  if (sitePlan({ plan: profile.plan, premiumSites: profile.premium_sites ?? [] }, site.id) === 'free') throw new HttpError(402, 'Custom domains are for your premium website. Make this website premium first (Plan & billing → Premium websites).');
  const { count } = await admin.from('domains').select('*', { count: 'exact', head: true }).eq('owner_id', user.id).neq('site_id', site.id).in('site_id', profile.premium_sites ?? []);
  if ((count ?? 0) >= PLANS[profile.plan].limits.customDomains) throw new HttpError(402, `Your ${PLANS[profile.plan].name} plan includes ${PLANS[profile.plan].limits.customDomains} custom domain${PLANS[profile.plan].limits.customDomains > 1 ? 's' : ''}.`);
  const token = 'ewd-verify-' + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  const { error } = await admin.from('domains').upsert({ site_id: site.id, owner_id: user.id, domain, status: 'pending', verification_token: token, ssl_status: 'none', checked_at: null });
  if (error) throw new HttpError(error.code === '23505' ? 409 : 500, error.code === '23505' ? 'That domain is already connected to another site.' : error.message);
  // Root domains: serve the bare domain and send www visitors to it.
  await vercelAddDomain(domain);
  if (isRoot) await vercelAddDomain(`www.${apex}`, apex);
  return json({ site: { ...site, customDomain: { domain, status: 'pending', verificationToken: token, sslStatus: 'none' } } });
});

export const DELETE = handler(async (req: Request) => {
  const { siteId } = z.object({ siteId: z.string() }).parse(await req.json());
  const { sb } = await requireAccount('connect a domain');
  const site = await loadOwnedSite(sb, siteId);
  const admin = serviceClient();
  if (site.customDomain) for (const h of platformHosts(site.customDomain.domain)) await vercelRemoveDomain(h);
  await admin.from('domains').delete().eq('site_id', site.id);
  await admin.from('published_sites').update({ custom_domain: null }).eq('site_id', site.id);
  return json({ site: { ...site, customDomain: undefined } });
});
