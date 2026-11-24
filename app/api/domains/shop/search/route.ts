import { z } from 'zod';
import { DOMAIN_PRICE_ZAR, SHOP_TLDS, candidates, sldError, toSld, type DomainResult } from '@/core/domain-shop';
import { dcCheck } from '@/server/domains-api';
import { HttpError, handler, json, rateLimit } from '@/server/http';
import { requireAccount } from '@/server/supabase';

export const runtime = 'nodejs';

/** Is the name free? Checks the name and a few close alternatives, live at the registry. */
export const POST = handler(async (req: Request) => {
  const { name } = z.object({ name: z.string().max(200) }).parse(await req.json());
  const { user } = await requireAccount('search for a domain');
  rateLimit(`domain-search:${user.id}`, 30, 10 * 60e3);
  const sld = toSld(name);
  const err = sldError(sld);
  if (err) throw new HttpError(400, err);
  const tld = SHOP_TLDS[0];
  const results: DomainResult[] = await Promise.all(candidates(sld).map(async (s) => {
    try {
      const c = await dcCheck(s, tld);
      if (!c.available) console.info('[domains.co.za] not available', s, tld, JSON.stringify(c.raw).slice(0, 300));
      return { domain: `${s}.${tld}`, sld: s, tld, available: c.available && !c.premium, premium: c.premium, price: DOMAIN_PRICE_ZAR, reason: c.available ? (c.premium ? 'Premium name (not sold here)' : undefined) : c.reason };
    } catch (e) {
      if (e instanceof HttpError && (e.status === 503 || e.status === 502 || e.status === 429)) throw e;
      return { domain: `${s}.${tld}`, sld: s, tld, available: false, price: DOMAIN_PRICE_ZAR, reason: 'Couldn’t check right now' };
    }
  }));
  return json({ query: sld, results });
});
