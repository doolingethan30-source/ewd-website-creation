import { z } from 'zod';
import { parseDomain } from '@/core/domains';
import { HttpError, handler, json } from '@/server/http';
import { lookupNameservers } from '@/server/dns';
import { requireAccount } from '@/server/supabase';

export const runtime = 'nodejs';

/** Find out who runs a domain's DNS, so the wizard can show that company's steps. */
export const POST = handler(async (req: Request) => {
  const { domain } = z.object({ domain: z.string().max(300) }).parse(await req.json());
  await requireAccount('connect a domain');
  const parsed = parseDomain(domain, process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'ewdmarketing.co.za');
  if (!parsed.ok) throw new HttpError(400, parsed.error);
  const r = await lookupNameservers(parsed.value.apex);
  return json({ domain: parsed.value.domain, registered: r.registered, nameservers: r.nameservers, providerId: r.provider?.id ?? null });
});
