import { classifySource, deviceFromUA } from '@/core/analytics';
import { clientIp, handler, json, rateLimit } from '@/server/http';
import { serviceClient, supabaseConfigured } from '@/server/supabase';

export const runtime = 'nodejs';

export const POST = handler(async (req: Request) => {
  if (!supabaseConfigured()) return json({ ok: false });
  const ip = clientIp(req);
  rateLimit('pv:' + ip, 120, 60_000);
  const { siteId, path, ref, utm, first } = (await req.json().catch(() => ({}))) as { siteId?: string; path?: string; ref?: string; utm?: string; first?: boolean };
  if (typeof siteId !== 'string' || typeof path !== 'string' || siteId.length > 64) return json({ ok: false }, 400);
  // Privacy-friendly: daily-rotating anonymous visitor hash, no cookies, no raw IPs stored.
  const day = new Date().toISOString().slice(0, 10);
  const raw = new TextEncoder().encode(`${ip}|${req.headers.get('user-agent')}|${day}|${siteId}`);
  const visitor = Buffer.from(await crypto.subtle.digest('SHA-256', raw)).toString('hex').slice(0, 20);
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').split(':')[0];
  const row = {
    site_id: siteId, path: path.slice(0, 200), visitor, referrer: typeof ref === 'string' && ref ? ref.slice(0, 300) : null,
    device: deviceFromUA(req.headers.get('user-agent')),
    // Source is recorded once per visit (the landing page), so it counts visits not page views.
    source: first ? classifySource(typeof ref === 'string' ? ref : '', typeof utm === 'string' ? utm : '', host) : null,
    country: req.headers.get('x-vercel-ip-country')?.slice(0, 2) ?? null,
  };
  const { error } = await serviceClient().from('page_views').insert(row);
  // Databases that haven't run migration 0005 yet still record the basic view.
  if (error) await serviceClient().from('page_views').insert({ site_id: siteId, path: row.path, visitor, referrer: row.referrer });
  return json({ ok: true });
});
