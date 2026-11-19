import { z } from 'zod';
import { HttpError, handler, json } from '@/server/http';
import { checkRecords } from '@/server/dns';
import { loadOwnedSite } from '@/server/sites';
import { requireAccount, serviceClient } from '@/server/supabase';
import { vercelConfigured, vercelDomainStatus } from '@/server/vercel';

export const runtime = 'nodejs';

export const POST = handler(async (req: Request) => {
  const { siteId } = z.object({ siteId: z.string() }).parse(await req.json());
  const { sb } = await requireAccount('connect a domain');
  const site = await loadOwnedSite(sb, siteId);
  const d = site.customDomain;
  if (!d) throw new HttpError(400, 'No domain connected.');

  // 1. Live DNS: ownership (TXT) + routing (A / CNAME), with plain-language hints for anything wrong.
  const { checks, aaaa, routed, owned, unreachable } = await checkRecords(d.domain, d.verificationToken);

  // 2. SSL: Vercel issues certificates automatically once DNS is correct.
  const v = await vercelDomainStatus(d.domain);
  const sslActive = v ? v.verified && !v.misconfigured : routed;

  const status = owned && routed ? (sslActive ? 'active' : 'verified') : 'pending';
  const sslStatus = status === 'active' ? 'active' : status === 'verified' ? 'provisioning' : 'none';
  const now = new Date().toISOString();
  const admin = serviceClient();
  await admin.from('domains').update({ status, ssl_status: sslStatus, checked_at: now }).eq('site_id', site.id);
  if (status === 'active') await admin.from('published_sites').update({ custom_domain: d.domain }).eq('site_id', site.id);

  const missing = checks.filter((c) => !c.ok && c.id !== 'www').length;
  const message = status === 'active' ? `${d.domain} is connected and secured with SSL.`
    : status === 'verified' ? 'Your records are correct. The SSL certificate is being issued — this usually takes a few minutes.'
    : unreachable ? 'We couldn’t reach DNS just now. Nothing is wrong on your side — we’ll check again shortly.'
    : `${missing} record${missing === 1 ? '' : 's'} still to go. Changes can take a few minutes (sometimes a few hours) to show up.${vercelConfigured() ? '' : ' (EWD_VERCEL_TOKEN not set — SSL must be provisioned by your host.)'}`;
  return json({ site: { ...site, customDomain: { ...d, status, sslStatus, checkedAt: now } }, message, checks, aaaa });
});
