import 'server-only';
import { HttpError } from './http';

/**
 * Domains.co.za reseller API (https://docs.domains.co.za). REST, url-encoded requests, JWT bearer token.
 * Credentials: DOMAINS_CO_ZA_USERNAME / DOMAINS_CO_ZA_PASSWORD (a panel user with only the Domains permission).
 * DOMAINS_CO_ZA_API_URL switches to their development environment (https://lapi-dev.domains.co.za/api).
 */
const BASE = () => (process.env.DOMAINS_CO_ZA_API_URL || 'https://api.domains.co.za/api').replace(/\/$/, '');
export const domainsApiConfigured = () => !!(process.env.DOMAINS_CO_ZA_USERNAME && process.env.DOMAINS_CO_ZA_PASSWORD);

export interface DcResponse { intReturnCode?: number; strMessage?: string; strReason?: string; strEppReason?: string; objReseller?: { balance?: number | string; lowBalance?: boolean | number | string }; [k: string]: unknown }

let token: { value: string; at: number } | null = null;
const TOKEN_TTL = 45 * 60e3; // the docs give no expiry; refresh well before any sensible one, and on every 401

async function login(): Promise<string> {
  if (!domainsApiConfigured()) throw new HttpError(503, 'Domain buying isn’t set up yet (DOMAINS_CO_ZA_USERNAME / DOMAINS_CO_ZA_PASSWORD).');
  const res = await fetch(`${BASE()}/login`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' }, body: new URLSearchParams({ username: process.env.DOMAINS_CO_ZA_USERNAME!, password: process.env.DOMAINS_CO_ZA_PASSWORD! }).toString(), cache: 'no-store' });
  const j = (await res.json().catch(() => ({}))) as DcResponse & { token?: string };
  if (!res.ok || !j.token) throw new HttpError(502, `The domain registrar refused EWD’s sign-in (${j.strMessage ?? `HTTP ${res.status}`}).`);
  token = { value: j.token, at: Date.now() };
  return j.token;
}

async function call(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, params: Record<string, string | number | undefined>, retry = true): Promise<DcResponse> {
  const t = token && Date.now() - token.at < TOKEN_TTL ? token.value : await login();
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)]));
  const qs = new URLSearchParams(clean).toString();
  const url = method === 'POST' ? `${BASE()}${path}` : `${BASE()}${path}${qs ? `?${qs}` : ''}`;
  const res = await fetch(url, { method, headers: { Authorization: `Bearer ${t}`, Accept: 'application/json', ...(method === 'POST' ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) }, body: method === 'POST' ? qs : undefined, cache: 'no-store' });
  if (res.status === 401 && retry) { token = null; return call(method, path, params, false); }
  if (res.status === 429) throw new HttpError(429, 'The domain registrar is busy. Please try again in a minute.');
  const j = (await res.json().catch(() => ({}))) as DcResponse;
  if (!res.ok && j.intReturnCode === undefined) throw new HttpError(502, `The domain registrar didn’t respond properly (HTTP ${res.status}).`);
  return j;
}

export const dcOk = (r: DcResponse) => r.intReturnCode === 1;
export const dcMessage = (r: DcResponse) => [r.strMessage, r.strReason, r.strEppReason].filter(Boolean).join(' - ') || 'Unknown registrar error';
export const dcBalance = (r: DcResponse) => (r.objReseller?.balance !== undefined ? Number(r.objReseller.balance) : null);
export const dcLowBalance = (r: DcResponse) => !!r.objReseller && [true, 1, '1', 'true'].includes(r.objReseller.lowBalance as never);

/** The API mixes booleans, numbers and strings for flags (true, 1, "1", "true", "Yes" / false, 0, "0", "false", "No"). */
const yes = (v: unknown) => v === true || v === 1 || (typeof v === 'string' && /^(1|true|yes|y|available)$/i.test(v.trim()));

export async function dcCheck(sld: string, tld: string) {
  const r = await call('GET', '/domain/check', { sld, tld });
  // Their docs: rely on isAvailable, not on the return code. No isAvailable at all means the check itself failed
  // (permissions, account, input): say so instead of showing the name as taken.
  if (r.isAvailable === undefined || r.isAvailable === null) {
    console.error('[domains.co.za] check failed', sld, tld, JSON.stringify(r).slice(0, 500));
    throw new HttpError(502, `The domain registrar couldn’t check that name: ${dcMessage(r)}`);
  }
  return { available: yes(r.isAvailable), premium: yes(r.isPremium), reason: String(r.strReason ?? r.strMessage ?? ''), balance: dcBalance(r), lowBalance: dcLowBalance(r), raw: r };
}

export interface DcContact { name: string; email: string; phone: string; address1: string; address2?: string; city: string; province: string; postalCode: string; country: string }

/** Register with Domains.co.za's managed (free Premium) DNS so EWD can point the domain at the website itself. */
export async function dcRegister(sld: string, tld: string, years: number, c: DcContact) {
  const r = await call('POST', '/domain', {
    sld, tld, period: years,
    registrantName: c.name, registrantEmail: c.email, registrantContactNumber: c.phone, registrantAddress1: c.address1, registrantAddress2: c.address2,
    registrantCity: c.city, registrantProvince: c.province, registrantPostalCode: c.postalCode, registrantCountry: c.country,
    dns: 'managed',
  });
  return { ok: dcOk(r), expires: typeof r.intExDate === 'number' || typeof r.intExDate === 'string' ? Number(r.intExDate) : null, message: dcMessage(r), raw: r };
}

export async function dcRenew(sld: string, tld: string, years = 1, note?: string) {
  const r = await call('POST', '/domain/renew', { sld, tld, period: years, note });
  return { ok: dcOk(r), expires: r.intExDate !== undefined ? Number(r.intExDate) : null, message: dcMessage(r), raw: r };
}

export async function dcInfo(sld: string, tld: string) {
  const r = await call('GET', '/domain', { sld, tld });
  return { ok: dcOk(r), expires: r.intExDate !== undefined ? Number(r.intExDate) : null, raw: r };
}

export interface DcRecord { type: 'A' | 'CNAME' | 'TXT'; name: string; content: string; ttl?: number }

/** Set the managed zone's records (replacing the registrar's parking defaults, so the domain points only at EWD). Up to 9 per call. */
export async function dcSetDns(sld: string, tld: string, records: DcRecord[]) {
  const params: Record<string, string | number> = { sld, tld };
  records.slice(0, 9).forEach((rec, i) => { const n = i + 1; params[`type${n}`] = rec.type; params[`name${n}`] = rec.name; params[`content${n}`] = rec.content; params[`ttl${n}`] = rec.ttl ?? 3600; });
  const r = await call('POST', '/domain/dns', params);
  return { ok: dcOk(r), message: dcMessage(r), raw: r };
}
