import { z } from 'zod';
import { HttpError, handler, json } from '@/server/http';
import { requireAccount, serviceClient } from '@/server/supabase';

export const runtime = 'nodejs';

/** Turn yearly auto-renew on or off for a domain bought in EWD. */
export const POST = handler(async (req: Request) => {
  const { id, on } = z.object({ id: z.string(), on: z.boolean() }).parse(await req.json());
  const { user } = await requireAccount('manage your domains');
  const db = serviceClient();
  const { data: o } = await db.from('domain_orders').select('id, owner_id, card_token, status').eq('id', id).maybeSingle();
  if (!o || o.owner_id !== user.id) throw new HttpError(404, 'Domain not found.');
  if (on && !o.card_token) throw new HttpError(400, 'There’s no saved card for this domain. Contact us and we’ll renew it for you.');
  await db.from('domain_orders').update({ auto_renew: on, ...(on ? { renewal_attempts: 0 } : {}), updated_at: new Date().toISOString() }).eq('id', id);
  return json({ ok: true });
});
