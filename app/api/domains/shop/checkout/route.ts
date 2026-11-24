import { z } from 'zod';
import { SHOP_TLDS, registrantErrors, sldError, toSld } from '@/core/domain-shop';
import { assertCanAddDomain, assertRegistrarFunds, domainCheckout } from '@/server/domain-shop';
import { dcCheck } from '@/server/domains-api';
import { HttpError, handler, json, rateLimit } from '@/server/http';
import { loadOwnedSite } from '@/server/sites';
import { getProfile, requireAccount } from '@/server/supabase';

export const runtime = 'nodejs';

const Registrant = z.object({ name: z.string().max(120), email: z.string().max(200), phone: z.string().max(40), address1: z.string().max(120), address2: z.string().max(120).optional(), city: z.string().max(80), province: z.string().max(40), postalCode: z.string().max(10) });

/** Start buying a domain: re-check the rules and availability, then hand over to PayFast. */
export const POST = handler(async (req: Request) => {
  const body = z.object({ siteId: z.string(), domain: z.string().max(80), registrant: Registrant }).parse(await req.json());
  const { user, sb } = await requireAccount('buy a domain');
  rateLimit(`domain-buy:${user.id}`, 10, 10 * 60e3);
  const tld = SHOP_TLDS.find((t) => body.domain.toLowerCase().endsWith('.' + t));
  if (!tld) throw new HttpError(400, 'EWD sells .co.za domains for now.');
  const sld = toSld(body.domain);
  const bad = sldError(sld);
  if (bad) throw new HttpError(400, bad);
  const errors = registrantErrors(body.registrant);
  if (Object.keys(errors).length) throw new HttpError(400, Object.values(errors)[0]!);
  const site = await loadOwnedSite(sb, body.siteId);
  const profile = await getProfile(user.id);
  await assertCanAddDomain(profile, site);
  const c = await dcCheck(sld, tld);
  if (!c.available || c.premium) throw new HttpError(409, `${sld}.${tld} was just taken. Try one of the other names.`);
  assertRegistrarFunds(c.balance, c.lowBalance);
  return json({ form: await domainCheckout(req, profile, site, sld, tld, body.registrant) });
});
