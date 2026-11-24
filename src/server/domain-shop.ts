import 'server-only';
import { PLANS, sitePlan } from '@/core/plans';
import { priceFor, registryPhone, type Registrant, type ShopTld } from '@/core/domain-shop';
import { PLATFORM_A_RECORD, PLATFORM_CNAME, platformHosts } from '@/core/domains';
import { appUrl, payfastChargeToken, payfastHost, payfastSignature } from './billing';
import { messenger } from './biz';
import { dcInfo, dcRegister, dcRenew, dcSetDns } from './domains-api';
import { HttpError } from './http';
import { serviceClient } from './supabase';
import { vercelAddDomain } from './vercel';

type Profile = { id: string; email: string; full_name?: string; plan: keyof typeof PLANS; premium_sites: string[] | null };

const rand = (n: number) => 'R' + Number(n).toLocaleString('en-ZA', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).replace(/,/g, ' ');
const fmt = (d: string | Date) => new Date(d).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' });
/** Keep EWD's prepaid balance above this before taking a customer's money (a .co.za costs about R76-R89). */
const MIN_BALANCE = 100;

async function emailTo(to: string | null | undefined, subject: string, body: string) {
  if (to) await messenger.send({ channel: 'email', to, subject, body }).catch(() => {});
}
async function emailUser(userId: string, subject: string, body: string) {
  const { data } = await serviceClient().from('profiles').select('email').eq('id', userId).maybeSingle();
  await emailTo(data?.email, subject, body);
}
/** Problems only EWD can fix (low registrar balance, a paid domain that didn't register) go to the owners. */
export async function alertOwners(subject: string, body: string) {
  const extra = (process.env.EWD_ALERT_EMAIL || '').split(',').map((s) => s.trim()).filter(Boolean);
  const { data } = await serviceClient().from('profiles').select('email').eq('is_admin', true).limit(10);
  for (const to of new Set([...extra, ...(data ?? []).map((p) => p.email as string)])) await emailTo(to, `[EWD] ${subject}`, body);
}

/**
 * Same rules as connecting a domain you already own: a paid plan, on the premium website,
 * within the plan's custom-domain allowance, and the website has no domain yet.
 */
export async function assertCanAddDomain(profile: Profile, site: { id: string; customDomain?: unknown }) {
  if (profile.plan === 'free') throw new HttpError(402, 'Custom domains come with a paid plan. Choose a plan in Plan & billing first.');
  if (sitePlan({ plan: profile.plan, premiumSites: profile.premium_sites ?? [] }, site.id) === 'free') throw new HttpError(402, 'Custom domains are for your premium website. Make this website premium first (Plan & billing → Premium websites).');
  if (site.customDomain) throw new HttpError(409, 'This website already has a domain. Disconnect it first to use a different one.');
  const { count } = await serviceClient().from('domains').select('*', { count: 'exact', head: true }).eq('owner_id', profile.id).neq('site_id', site.id).in('site_id', profile.premium_sites ?? []);
  const allowed = PLANS[profile.plan].limits.customDomains;
  if ((count ?? 0) >= allowed) throw new HttpError(402, `Your ${PLANS[profile.plan].name} plan includes ${allowed} custom domain${allowed > 1 ? 's' : ''}.`);
}

export function assertRegistrarFunds(balance: number | null, lowBalance: boolean) {
  if ((balance !== null && balance < MIN_BALANCE) || (balance === null && lowBalance)) {
    void alertOwners('Top up your Domains.co.za balance', `A customer tried to buy a domain, but the reseller balance is ${balance === null ? 'low' : rand(balance)}. Domain buying is paused until it's above ${rand(MIN_BALANCE)}.\n\nTop up at https://cp.resellerpanel.co.za (Billing).`);
    throw new HttpError(503, 'Buying domains is paused for a few minutes. Please try again later; you haven’t been charged.');
  }
}

/** Record the order and build the PayFast form. Tokenization (subscription_type 2) saves the card for yearly renewals. */
export async function domainCheckout(req: Request, profile: Profile, site: { id: string }, sld: string, tld: ShopTld, registrant: Registrant) {
  if (!process.env.PAYFAST_MERCHANT_ID || !process.env.PAYFAST_MERCHANT_KEY) throw new HttpError(503, 'PayFast is not configured (PAYFAST_MERCHANT_ID / PAYFAST_MERCHANT_KEY).');
  const domain = `${sld}.${tld}`;
  const price = priceFor(tld);
  const id = `dom-${profile.id.slice(0, 8)}-${Date.now().toString(36)}`;
  const db = serviceClient();
  const reg = { ...registrant, phone: registryPhone(registrant.phone)!, name: registrant.name.trim(), email: registrant.email.trim() };
  const { error } = await db.from('domain_orders').insert({ id, owner_id: profile.id, site_id: site.id, domain, sld, tld, years: 1, amount: price, renew_amount: price, registrant: reg });
  if (error) throw new HttpError(503, /domain_orders/.test(error.message) ? 'Domain buying needs a one-time database update (supabase/migrations/0014_domain_purchases.sql).' : error.message);
  const base = appUrl(req);
  const fields: [string, string][] = [
    ['merchant_id', process.env.PAYFAST_MERCHANT_ID],
    ['merchant_key', process.env.PAYFAST_MERCHANT_KEY],
    ['return_url', `${base}/dashboard/domains?bought=${encodeURIComponent(domain)}`],
    ['cancel_url', `${base}/dashboard/domains?status=cancelled`],
    ['notify_url', `${base}/api/billing/payfast/itn`],
    ['name_first', (profile.full_name || reg.name).split(' ')[0] || 'EWD'],
    ['email_address', profile.email],
    ['m_payment_id', id],
    ['amount', price.toFixed(2)],
    ['item_name', `Domain ${domain} (1 year, renews yearly)`.slice(0, 100)],
    ['custom_str1', profile.id],
    ['custom_str2', 'domain'],
    ['custom_str3', domain],
    ['custom_str4', id],
    ['subscription_type', '2'],
  ];
  fields.push(['signature', payfastSignature(fields)]);
  return { action: `${payfastHost()}/eng/process`, fields: Object.fromEntries(fields) };
}

/** Handle a PayFast notification for a domain order. Returns a short text for the response. */
export async function domainItn(data: Record<string, string>, origin: string): Promise<{ ok: boolean; text: string }> {
  const db = serviceClient();
  const id = data.custom_str4 || data.m_payment_id;
  const { data: order } = await db.from('domain_orders').select('*').eq('id', id).maybeSingle();
  if (!order) return { ok: false, text: 'Unknown domain order' };
  const amount = Number(data.amount_gross);
  if (Math.abs(amount - Number(order.amount)) > 0.01 && Math.abs(amount - Number(order.renew_amount)) > 0.01) return { ok: false, text: 'Amount mismatch' };
  if (data.payment_status === 'COMPLETE') {
    if (order.last_payment_id && order.last_payment_id === data.pf_payment_id) return { ok: true, text: 'OK' }; // already handled (or a renewal the cron recorded)
    if (order.status !== 'awaiting_payment') { await db.from('domain_orders').update({ last_payment_id: data.pf_payment_id, updated_at: new Date().toISOString() }).eq('id', id); return { ok: true, text: 'OK' }; }
    await db.from('domain_orders').update({ status: 'paid', card_token: data.token || null, last_payment_id: data.pf_payment_id, updated_at: new Date().toISOString() }).eq('id', id).eq('status', 'awaiting_payment');
    await fulfilDomainOrder(id, origin);
    return { ok: true, text: 'OK' };
  }
  if (data.payment_status === 'CANCELLED') {
    // The saved-card agreement was cancelled in PayFast: the domain stays until it expires, it just won't renew.
    await db.from('domain_orders').update({ auto_renew: false, ...(order.status === 'awaiting_payment' ? { status: 'cancelled' } : {}), updated_at: new Date().toISOString() }).eq('id', id);
  }
  return { ok: true, text: 'OK' };
}

/** Register a paid domain, point it at the website, connect it. Safe to call again for a paid order that didn't finish. */
export async function fulfilDomainOrder(id: string, origin: string) {
  const db = serviceClient();
  const { data: claimed } = await db.from('domain_orders').update({ status: 'registering', updated_at: new Date().toISOString() }).eq('id', id).eq('status', 'paid').select('*').maybeSingle();
  if (!claimed) return;
  const o = claimed;
  const r = o.registrant as Registrant;
  try {
    const reg = await dcRegister(o.sld, o.tld, o.years, { name: r.name, email: r.email, phone: r.phone, address1: r.address1, address2: r.address2, city: r.city, province: r.province, postalCode: r.postalCode, country: 'ZA' });
    if (!reg.ok) throw new Error(reg.message);
    const expires = reg.expires ? new Date(reg.expires * 1000) : new Date(Date.now() + 365 * 864e5);
    await db.from('domain_orders').update({ status: 'registered', expires_at: expires.toISOString(), error: null, updated_at: new Date().toISOString() }).eq('id', id);
    if (o.site_id) await connectBoughtDomain(o.owner_id, o.site_id, o.domain, o.sld, o.tld);
    await emailUser(o.owner_id, `${o.domain} is yours`, `Hi,\n\n${o.domain} is registered to ${r.name} and EWD is connecting it to your website now. It usually works within 30 minutes (sometimes a few hours while the internet catches up). SSL is set up automatically.\n\nIt renews automatically on ${fmt(expires)} for ${rand(Number(o.renew_amount))}. You can turn that off in Domains: ${origin}/dashboard/domains\n\nEWD Website Creation`);
  } catch (e: any) {
    const msg = String(e?.message ?? e).slice(0, 500);
    await db.from('domain_orders').update({ status: 'failed', error: msg, updated_at: new Date().toISOString() }).eq('id', id);
    await emailUser(o.owner_id, `We couldn't register ${o.domain} yet`, `Hi,\n\nYour payment for ${o.domain} went through, but the registry didn't accept the registration (${msg}). We've been notified and will sort it out or refund you in full within one working day. Nothing to do on your side.\n\nEWD Website Creation`);
    await alertOwners(`Paid domain not registered: ${o.domain}`, `Order ${id} for ${o.domain} (${rand(Number(o.amount))}, PayFast ${o.last_payment_id}) failed to register:\n\n${msg}\n\nRetry from the reseller panel, or refund the customer in PayFast.`);
  }
}

/** Point the managed zone at EWD and connect it to the website (same records the connect wizard checks). */
async function connectBoughtDomain(ownerId: string, siteId: string, domain: string, sld: string, tld: string) {
  const db = serviceClient();
  const token = 'ewd-verify-' + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  await db.from('domains').upsert({ site_id: siteId, owner_id: ownerId, domain, status: 'pending', verification_token: token, ssl_status: 'none', checked_at: null, purchased: true });
  const dns = await dcSetDns(sld, tld, [
    { type: 'A', name: domain, content: PLATFORM_A_RECORD },
    { type: 'CNAME', name: 'www', content: PLATFORM_CNAME },
    { type: 'TXT', name: '_ewd-verify', content: token },
  ]);
  if (!dns.ok) await alertOwners(`DNS not set for ${domain}`, `${domain} registered, but setting its DNS failed: ${dns.message}. Add A @ ${PLATFORM_A_RECORD}, CNAME www ${PLATFORM_CNAME} and TXT _ewd-verify ${token} in the reseller panel.`);
  const [apex, www] = platformHosts(domain);
  await vercelAddDomain(apex);
  if (www) await vercelAddDomain(www, apex);
}

/**
 * Yearly renewals for domains bought in EWD (run by the cron): reminder 14 days before expiry, charge the saved card
 * and renew at the registrar 7 days before (daily retries, 3 attempts), and retry paid orders that didn't register.
 */
export async function runDomainRenewals(origin: string) {
  const db = serviceClient();
  const now = Date.now();
  let reminded = 0, renewed = 0, failed = 0, retried = 0;
  // Paid orders stuck before registration (a timeout, or the registrar was down): try again after 10 minutes.
  const { data: stuck } = await db.from('domain_orders').select('id, updated_at').eq('status', 'paid').lte('updated_at', new Date(now - 10 * 60e3).toISOString()).limit(20);
  for (const s of stuck ?? []) { await fulfilDomainOrder(s.id, origin).catch(() => {}); retried++; }

  const { data: due } = await db.from('domain_orders').select('*').in('status', ['registered', 'renewal_failed']).not('expires_at', 'is', null).lte('expires_at', new Date(now + 14 * 864e5).toISOString()).limit(200);
  for (const o of due ?? []) {
    const exp = new Date(o.expires_at).getTime();
    if (o.auto_renew && o.reminded_for !== o.expires_at && exp > now) {
      await emailUser(o.owner_id, `${o.domain} renews on ${fmt(o.expires_at)}`, `Hi,\n\n${o.domain} renews automatically on ${fmt(o.expires_at)} for ${rand(Number(o.renew_amount))} on your saved card.\n\nNothing to do if you'd like to keep it. To let it expire instead, turn off auto-renew in Domains: ${origin}/dashboard/domains\n\nEWD Website Creation`);
      await db.from('domain_orders').update({ reminded_for: o.expires_at }).eq('id', o.id);
      reminded++;
    }
    if (exp < now - 30 * 864e5) { await db.from('domain_orders').update({ status: 'expired' }).eq('id', o.id); continue; }
    if (!o.auto_renew || !o.card_token || exp - now > 7 * 864e5) continue;
    if (o.renewal_attempts >= 3) continue;
    if (o.renewal_attempts > 0 && now - new Date(o.updated_at).getTime() < 23 * 3600e3) continue;
    const pay = await payfastChargeToken(o.card_token, Number(o.renew_amount), `Domain ${o.domain} renewal (1 year)`).catch((e) => ({ paid: false, paymentId: '', message: String(e?.message ?? e) }));
    if (!pay.paid) {
      const attempts = (o.renewal_attempts ?? 0) + 1;
      await db.from('domain_orders').update({ status: 'renewal_failed', renewal_attempts: attempts, error: pay.message, updated_at: new Date().toISOString() }).eq('id', o.id);
      await emailUser(o.owner_id, attempts >= 3 ? `We couldn't renew ${o.domain}` : `Payment for ${o.domain} didn't go through`, attempts >= 3
        ? `Hi,\n\nWe tried 3 times to charge ${rand(Number(o.renew_amount))} to renew ${o.domain}, and the payment didn't go through. It expires on ${fmt(o.expires_at)}. Reply to this email and we'll help you renew it before then.\n\nEWD Website Creation`
        : `Hi,\n\nWe couldn't charge your saved card ${rand(Number(o.renew_amount))} to renew ${o.domain} (${pay.message}). We'll try again tomorrow. It expires on ${fmt(o.expires_at)}.\n\nEWD Website Creation`);
      failed++;
      continue;
    }
    const rn = await dcRenew(o.sld, o.tld, 1, `EWD renewal ${o.id}`).catch((e) => ({ ok: false, expires: null as number | null, message: String(e?.message ?? e) }));
    let expires = rn.expires;
    if (rn.ok && !expires) expires = (await dcInfo(o.sld, o.tld).catch(() => ({ expires: null as number | null }))).expires;
    const next = !rn.ok ? new Date(exp) : expires ? new Date(expires * 1000) : new Date(exp + 365 * 864e5);
    await db.from('domain_orders').update({ status: 'registered', expires_at: next.toISOString(), last_payment_id: pay.paymentId || null, renewal_attempts: 0, error: rn.ok ? null : rn.message, updated_at: new Date().toISOString() }).eq('id', o.id);
    if (!rn.ok) await alertOwners(`Renewal paid but not renewed: ${o.domain}`, `The customer paid ${rand(Number(o.renew_amount))} (PayFast ${pay.paymentId}) but the registrar renewal failed: ${rn.message}. Renew ${o.domain} in the reseller panel before ${fmt(o.expires_at)}.`);
    renewed++;
  }
  return { reminded, renewed, failed, retried };
}
