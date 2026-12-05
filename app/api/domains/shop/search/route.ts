import { z } from 'zod';
import { SHOP_TLDS, candidates, priceFor, sldError, toSld, type DomainResult, type ShopTld } from '@/core/domain-shop';
import { dcCheck } from '@/server/domains-api';
import { HttpError, handler, json, rateLimitShared } from '@/server/http';
import { requireAccount } from '@/server/supabase';

export const runtime = 'nodejs';

/** Is the name free? Checks the name and a few close alternatives, live at the registry. */
export const POST = handler(async (req: Request) => {
  const { name } = z.object({ name: z.string().max(200) }).parse(await req.json());
  const { user } = await requireAccount('search for a domain');
  await rateLimitShared(`domain-search:${user.id}`, 30, 10 * 60e3);
  const sld = toSld(name);
  const err = sldError(sld);
  if (err) throw new HttpError(400, err);
  // The name in every extension we sell, then close alternatives as .co.za.
  const [first, ...alts] = candidates(sld);
  const list: [string, ShopTld][] = [...SHOP_TLDS.map((t) => [first, t] as [string, ShopTld]), ...alts.map((a) => [a, 'co.za'] as [string, ShopTld])];
  const results: DomainResult[] = await Promise.all(list.map(async ([s, tld]) => {
    const price = priceFor(tld);
    try {
      const c = await dcCheck(s, tld);
      if (!c.available) console.info('[domains.co.za] not available', s, tld, JSON.stringify(c.raw).slice(0, 300));
      return { domain: `${s}.${tld}`, sld: s, tld, available: c.available && !c.premium, premium: c.premium, price, reason: c.available ? (c.premium ? 'Premium name (not sold here)' : undefined) : c.reason };
    } catch (e) {
      if (e instanceof HttpError && (e.status === 503 || e.status === 502 || e.status === 429)) throw e;
      return { domain: `${s}.${tld}`, sld: s, tld, available: false, price, reason: 'Couldn’t check right now' };
    }
  }));
  return json({ query: sld, results });
});
