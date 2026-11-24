/** Buying domains inside EWD: what we sell, at what price, and checks shared by the browser and the server. */

/**
 * What customers pay per year (rand, VAT inclusive), registration and every renewal. Set from EWD's reseller cost
 * plus PayFast fees and a margin: .co.za costs ~R76-R89; .org.za R80 to register and R99 to renew; .com R250.04 to
 * register and R267.90 to renew (priced in dollars, so leave room for the rand). Add an extension only once its cost is known.
 */
export const DOMAIN_PRICES = { 'co.za': 129, 'org.za': 149, com: 329 } as const;
export type ShopTld = keyof typeof DOMAIN_PRICES;
/** Extensions sold inside EWD, in the order they're shown. .co.za first: it's what South African businesses want. */
export const SHOP_TLDS = Object.keys(DOMAIN_PRICES) as ShopTld[];
export const priceFor = (tld: ShopTld) => DOMAIN_PRICES[tld];
/** Cheapest yearly price, for "from R..." copy. */
export const DOMAIN_PRICE_ZAR = Math.min(...Object.values(DOMAIN_PRICES));
/** The extension a full domain ends with (longest match first, so x.co.za is never read as .za). */
export const tldOf = (domain: string): ShopTld | null => [...SHOP_TLDS].sort((a, b) => b.length - a.length).find((t) => domain.toLowerCase().endsWith('.' + t)) ?? null;

export const SA_PROVINCES = ['Eastern Cape', 'Free State', 'Gauteng', 'KwaZulu-Natal', 'Limpopo', 'Mpumalanga', 'Northern Cape', 'North West', 'Western Cape'] as const;

export interface Registrant {
  name: string;
  email: string;
  phone: string;
  address1: string;
  address2?: string;
  city: string;
  province: string;
  postalCode: string;
}

export interface DomainResult { domain: string; sld: string; tld: ShopTld; available: boolean; premium?: boolean; price: number; reason?: string }

/** Turn whatever someone typed ("Joe's Bakery", "joesbakery.co.za", "https://www.joes.co.za") into a valid name part. */
export function toSld(input: string): string {
  let s = input.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  const t = tldOf(s); if (t) s = s.slice(0, -(t.length + 1));
  s = s.replace(/&/g, 'and').replace(/['’]/g, '').replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return s.slice(0, 63).replace(/-$/, '');
}

export function sldError(sld: string): string | null {
  if (!sld) return 'Type the name you’d like, for example your business name.';
  if (sld.length < 2) return 'A domain name needs at least 2 letters or numbers.';
  if (sld.length > 63) return 'That name is too long (63 characters at most).';
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(sld)) return 'Use letters, numbers and dashes only.';
  return null;
}

/** The name itself plus a few close alternatives, so there's always something to choose. */
export function candidates(sld: string): string[] {
  const out = [sld];
  if (sld.length <= 55) out.push(`${sld}sa`, `the${sld}`, `${sld}-online`);
  return Array.from(new Set(out)).filter((s) => !sldError(s)).slice(0, 4);
}

/** Normalise a South African phone number to the registry format +27.821234567. Returns null if it doesn't look valid. */
export function registryPhone(raw: string): string | null {
  const d = raw.replace(/[^\d+]/g, '');
  let n = d.startsWith('+27') ? d.slice(3) : d.startsWith('0027') ? d.slice(4) : d.startsWith('27') && d.length === 11 ? d.slice(2) : d.startsWith('0') ? d.slice(1) : d;
  n = n.replace(/\D/g, '');
  return /^\d{9}$/.test(n) ? `+27.${n}` : null;
}

/** Field-by-field problems with the registrant details (empty object = all good). */
export function registrantErrors(r: Partial<Registrant>): Partial<Record<keyof Registrant, string>> {
  const e: Partial<Record<keyof Registrant, string>> = {};
  if (!r.name || r.name.trim().length < 2) e.name = 'Enter the owner’s full name or business name.';
  if (!r.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim())) e.email = 'Enter a valid email address.';
  if (!r.phone || !registryPhone(r.phone)) e.phone = 'Enter a South African number, like 082 123 4567.';
  if (!r.address1 || r.address1.trim().length < 3) e.address1 = 'Enter a street address.';
  if (!r.city || r.city.trim().length < 2) e.city = 'Enter the town or city.';
  if (!r.province || !(SA_PROVINCES as readonly string[]).includes(r.province)) e.province = 'Choose a province.';
  if (!r.postalCode || !/^\d{4}$/.test(r.postalCode.trim())) e.postalCode = 'Postal codes have 4 digits.';
  return e;
}

export interface DomainOrder {
  id: string;
  domain: string;
  siteId: string | null;
  status: 'awaiting_payment' | 'paid' | 'registering' | 'registered' | 'failed' | 'renewal_failed' | 'expired' | 'cancelled';
  autoRenew: boolean;
  expiresAt?: string;
  renewAmount: number;
  hasCard: boolean;
  createdAt: string;
}
