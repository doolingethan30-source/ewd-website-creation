import { z } from 'zod';
import { HttpError, clientIp, handler, json, rateLimitShared } from '@/server/http';
import { serviceClient } from '@/server/supabase';
import { formSubmitted } from '@/core/biz/engine';
import { engineCtx } from '@/server/biz';

export const runtime = 'nodejs';

const Body = z.object({
  siteId: z.string().max(64),
  form: z.string().max(80),
  data: z.record(z.string(), z.string().max(5000)).refine((d) => Object.keys(d).length <= 30, 'Too many fields'),
});

export const POST = handler(async (req: Request) => {
  const ip = clientIp(req);
  await rateLimitShared('form:' + ip, 8, 10 * 60_000);
  const body = Body.parse(await req.json());
  const admin = serviceClient();
  const { data: pub } = await admin.from('published_sites').select('site_id').eq('site_id', body.siteId).maybeSingle();
  if (!pub) throw new HttpError(404, 'This form is not available.');
  const enc = new TextEncoder().encode(ip + (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').slice(0, 8));
  const ipHash = Buffer.from(await crypto.subtle.digest('SHA-256', enc)).toString('hex').slice(0, 24);
  const { error } = await admin.from('form_submissions').insert({ site_id: body.siteId, form: body.form, data: body.data, ip_hash: ipHash });
  if (error) throw new Error(error.message);
  // CRM capture + automations (best-effort; the submission itself is already stored).
  try { await formSubmitted(await engineCtx(body.siteId, new URL(req.url).origin), { form: body.form, data: body.data }); } catch (e) { console.error('[forms→crm]', e); }
  return json({ ok: true });
});
