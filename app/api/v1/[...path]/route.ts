import { timingSafeEqual } from 'node:crypto';
import { parseKey, runApi } from '@/core/api';
import type { ApiKey } from '@/core/biz/types';
import { moduleActive } from '@/core/modules';
import type { Site } from '@/core/types';
import { engineCtx, serverCrypto } from '@/server/biz';
import { appUrl } from '@/server/billing';
import { rateLimit } from '@/server/http';
import { getProfile, serviceClient, supabaseConfigured } from '@/server/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const reply = (status: number, body: unknown, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body, null, 2), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...extra } });

/** EWD REST API v1. Authenticate with `Authorization: Bearer ewd_live_…` (keys are created in the site's Developers tab). */
async function handle(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (!supabaseConfigured()) return reply(503, { error: 'The API needs the EWD database configured.' });
  const parsed = parseKey(req.headers.get('authorization'));
  if (!parsed) return reply(401, { error: 'Missing or malformed API key. Send: Authorization: Bearer ewd_live_…' }, { 'www-authenticate': 'Bearer' });
  try { rateLimit(`api:${parsed.prefix}`, 120, 60_000); } catch { return reply(429, { error: 'Rate limit: 120 requests per minute per key.' }, { 'retry-after': '60' }); }

  const db = serviceClient();
  const { data: rows } = await db.from('biz_records').select('id, site_id, data').eq('kind', 'apikey').eq('data->>prefix', parsed.prefix).limit(5);
  const hash = Buffer.from(await serverCrypto.sha256(parsed.key));
  const hit = (rows ?? []).find((r) => { const h = Buffer.from(String((r.data as ApiKey).hash)); return h.length === hash.length && timingSafeEqual(h, hash) && !(r.data as ApiKey).revoked; });
  if (!hit) return reply(401, { error: 'Invalid or revoked API key.' });

  // The site owner's plan must include the developer platform, and the module must be on.
  const { data: siteRow } = await db.from('sites').select('owner_id, document').eq('id', hit.site_id).single();
  if (!siteRow) return reply(404, { error: 'Site not found.' });
  const plan = (await getProfile(siteRow.owner_id)).plan;
  if (!moduleActive(siteRow.document as Site, 'developers', plan)) return reply(403, { error: 'The developer platform is not enabled for this site (requires the Pro plan or higher).' });

  await db.from('biz_records').update({ data: { ...(hit.data as ApiKey), lastUsedAt: new Date().toISOString() } }).eq('id', hit.id);
  const url = new URL(req.url);
  const { path } = await params;
  let body: unknown = undefined;
  if (req.method === 'POST' || req.method === 'PATCH') {
    const text = await req.text();
    if (text.length > 50_000) return reply(413, { error: 'Request body too large.' });
    try { body = text ? JSON.parse(text) : {}; } catch { return reply(400, { error: 'Body must be valid JSON.' }); }
  }
  try {
    const ctx = await engineCtx(hit.site_id, appUrl(req));
    const out = await runApi(ctx, hit.data as ApiKey, req.method, '/' + path.join('/'), url.searchParams, body);
    return reply(out.status, out.body);
  } catch (e) {
    console.error('api v1', e);
    return reply(500, { error: 'Something went wrong. Try again.' });
  }
}

export { handle as GET, handle as POST, handle as PATCH };
