import { z } from 'zod';
import { PLANS } from '@/core/plans';
import { platformHosts } from '@/core/domains';
import { HttpError, handler, json } from '@/server/http';
import { downgradeLive, loadOwnedSite, writePublished } from '@/server/sites';
import { getProfile, requireAccount, serviceClient } from '@/server/supabase';
import { vercelRemoveDomain } from '@/server/vercel';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * Choose which website gets the paid plan. If every premium slot is taken, `replace` says which website gives it up.
 * The website giving it up goes back to the Free version straight away (EWD banner, paid features off) and its custom
 * domain is disconnected, or moved to the new premium website with `moveDomain`. The new premium website is published
 * again so the change shows immediately.
 */
export const POST = handler(async (req: Request) => {
  const { siteId, replace, moveDomain } = z.object({ siteId: z.string().max(64), replace: z.string().max(64).optional(), moveDomain: z.boolean().default(false) }).parse(await req.json());
  const { user, sb } = await requireAccount('choose your premium website');
  const profile = await getProfile(user.id);
  if (profile.plan === 'free') throw new HttpError(402, 'Premium websites come with a paid plan.');
  const site = await loadOwnedSite(sb, siteId);
  if (site.ownerId !== user.id) throw new HttpError(403, 'Only the account owner can choose premium websites.');
  const admin = serviceClient();
  const slots = PLANS[profile.plan].limits.premiumSites;
  const { data: mine } = await admin.from('sites').select('id').eq('owner_id', user.id);
  const own = new Set((mine ?? []).map((s) => s.id));
  let premium = (profile.premium_sites ?? []).filter((id) => own.has(id)).slice(0, slots);
  if (premium.includes(siteId)) return json({ premiumSites: premium });

  let losing: string | null = null;
  if (premium.length >= slots) {
    losing = replace ?? (slots === 1 ? premium[0] : null);
    if (!losing || !premium.includes(losing)) throw new HttpError(400, 'Choose which premium website to replace.');
    premium = premium.filter((id) => id !== losing);
  }
  premium = [...premium, siteId];
  const { error } = await admin.from('profiles').update({ premium_sites: premium }).eq('id', user.id);
  if (error) throw new HttpError(503, /premium_sites/.test(error.message) ? 'Premium websites need a one-time database update (supabase/migrations/0013_pricing.sql).' : error.message);

  let movedDomain: string | null = null;
  if (losing) {
    await downgradeLive(losing);
    const { data: dom } = await admin.from('domains').select('domain').eq('site_id', losing).maybeSingle();
    if (dom) {
      const { data: target } = await admin.from('domains').select('domain').eq('site_id', siteId).maybeSingle();
      if (moveDomain && !target) {
        await admin.from('domains').update({ site_id: siteId }).eq('site_id', losing);
        await admin.from('published_sites').update({ custom_domain: null }).eq('site_id', losing);
        movedDomain = dom.domain;
      } else {
        for (const h of platformHosts(dom.domain)) await vercelRemoveDomain(h);
        await admin.from('domains').delete().eq('site_id', losing);
        await admin.from('published_sites').update({ custom_domain: null }).eq('site_id', losing);
      }
    }
  }
  if (site.status === 'published') {
    const fresh = await loadOwnedSite(sb, siteId); // picks up a moved domain
    await writePublished(fresh, user.id, profile.plan, new Date().toISOString(), 'Published (premium)');
  }
  return json({ premiumSites: premium, movedDomain });
});
