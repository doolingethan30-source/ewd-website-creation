import 'server-only';
import { getSitePayfast, payfastHostFor, type SitePayfast } from './site-payments';
import { createHash, createHmac, randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import type { PrivateContent } from '@/core/biz/defaults';
import type { BizStore, Crypto, EngineCtx, Hooks, Messenger, Payments } from '@/core/biz/engine';
import type { BizRecord } from '@/core/biz/types';
import type { Site } from '@/core/types';
import { payfastSignature } from './billing';
import { serviceClient } from './supabase';
import { CHAT_MODEL, claudeChat, claudeConfigured } from './claude';
import type { ChatAI } from '@/core/biz/chat';

const rid = (p: string) => p + randomBytes(9).toString('hex').slice(0, 12);

export function serverStore(): BizStore {
  const db = serviceClient();
  const map = (r: any): BizRecord => ({ id: r.id, siteId: r.site_id, kind: r.kind, data: r.data, createdAt: r.created_at, updatedAt: r.updated_at });
  return {
    async list(siteId, kind) {
      const { data, error } = await db.from('biz_records').select('*').eq('site_id', siteId).eq('kind', kind).order('created_at', { ascending: false }).limit(5000);
      if (error) throw new Error(error.message);
      return (data ?? []).map(map) as any;
    },
    async put(siteId, kind, data, id) {
      const row = { id: id ?? rid(kind.slice(0, 3)), site_id: siteId, kind, data, updated_at: new Date().toISOString() };
      const { data: out, error } = await db.from('biz_records').upsert(row).select().single();
      if (error) throw new Error(error.message);
      return map(out) as any;
    },
    async remove(id) { await db.from('biz_records').delete().eq('id', id); },
    async getSite(siteId) {
      const { data } = await db.from('published_sites').select('document').eq('site_id', siteId).maybeSingle();
      return (data?.document as Site) ?? null;
    },
    async getPrivate(siteId) {
      const { data } = await db.from('published_sites').select('private_document').eq('site_id', siteId).maybeSingle();
      return (data?.private_document as PrivateContent) ?? null;
    },
    async updateCatalog(siteId, fn) {
      const [{ data: draft }, { data: pub }] = await Promise.all([
        db.from('sites').select('document').eq('id', siteId).single(),
        db.from('published_sites').select('document').eq('site_id', siteId).maybeSingle(),
      ]);
      if (draft) await db.from('sites').update({ document: fn(draft.document as Site) }).eq('id', siteId);
      if (pub) await db.from('published_sites').update({ document: fn(pub.document as Site) }).eq('site_id', siteId);
    },
  };
}

/** Email via Resend, SMS via Twilio or BulkSMS (South Africa). Unconfigured channels are recorded honestly as "not_configured". */
export const messenger: Messenger = {
  async send(m) {
    if (m.channel === 'email') {
      if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return { status: 'not_configured' };
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [m.to], subject: m.subject, text: m.body }),
      });
      return res.ok ? { status: 'sent' } : { status: 'failed', error: (await res.text()).slice(0, 300) };
    }
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM) {
      const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`, {
        method: 'POST',
        headers: { Authorization: 'Basic ' + Buffer.from(`${process.env.TWILIO_ACCOUNT_SID}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ To: m.to, From: process.env.TWILIO_FROM, Body: m.body.slice(0, 1500) }),
      });
      return res.ok ? { status: 'sent' } : { status: 'failed', error: (await res.text()).slice(0, 300) };
    }
    if (process.env.BULKSMS_TOKEN_ID && process.env.BULKSMS_TOKEN_SECRET) {
      const res = await fetch('https://api.bulksms.com/v1/messages', {
        method: 'POST',
        headers: { Authorization: 'Basic ' + Buffer.from(`${process.env.BULKSMS_TOKEN_ID}:${process.env.BULKSMS_TOKEN_SECRET}`).toString('base64'), 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: m.to, body: m.body.slice(0, 900) }),
      });
      return res.ok ? { status: 'sent' } : { status: 'failed', error: (await res.text()).slice(0, 300) };
    }
    return { status: 'not_configured' };
  },
};

const secret = () => process.env.MEMBER_SESSION_SECRET || createHmac('sha256', process.env.SUPABASE_SERVICE_ROLE_KEY || 'dev').update('members').digest('hex');

export const serverCrypto: Crypto = {
  async hashPassword(password, salt) {
    const s = salt ?? randomBytes(16).toString('hex');
    return { hash: scryptSync(password, s, 64).toString('hex'), salt: s };
  },
  async sign(payload) {
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `${body}.${createHmac('sha256', secret()).update(body).digest('base64url')}`;
  },
  async verify(token) {
    const [body, sig] = String(token).split('.');
    if (!body || !sig) return null;
    const expected = createHmac('sha256', secret()).update(body).digest('base64url');
    if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const p = JSON.parse(Buffer.from(body, 'base64url').toString());
    return Number(p.exp) > Date.now() ? p : null;
  },
  async sha256(text) { return createHash('sha256').update(text).digest('hex'); },
  random(n) { const a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'; let s = ''; for (let i = 0; i < n; i++) s += a[randomInt(a.length)]; return s; },
};

/** Signed webhook delivery: X-EWD-Signature: t={unix},v1=HMAC_SHA256(secret, `${t}.${body}`). 8s timeout, no redirects. */
export const serverHooks: Hooks = {
  async deliver({ url, body, secret }) {
    const u = new URL(url);
    if (u.protocol !== 'https:' || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|0\.|\[)/.test(u.hostname) || /^172\.(1[6-9]|2\d|3[01])\./.test(u.hostname)) return { status: 0, ok: false, error: 'Webhook URLs must be public https addresses.' };
    const t = Math.floor(Date.now() / 1000);
    const sig = createHmac('sha256', secret).update(`${t}.${body}`).digest('hex');
    const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 8000);
    try {
      const res = await fetch(url, { method: 'POST', body, redirect: 'manual', signal: ctl.signal, headers: { 'content-type': 'application/json', 'user-agent': 'EWD-Webhooks/1.0', 'x-ewd-signature': `t=${t},v1=${sig}` } });
      return { status: res.status, ok: res.ok, error: res.ok ? undefined : (await res.text().catch(() => '')).slice(0, 200) };
    } catch (e: any) {
      return { status: 0, ok: false, error: e?.name === 'AbortError' ? 'Timed out after 8 seconds.' : String(e?.message ?? e).slice(0, 200) };
    } finally { clearTimeout(timer); }
  },
};

/**
 * Live payments for orders, deposits and tickets — paid straight into the WEBSITE OWNER'S own PayFast account.
 * EWD never collects money on behalf of its customers. Sites without a connected account use manual/EFT payment.
 */
export function livePayments(baseAppUrl: string, payfast: SitePayfast | null): Payments {
  return {
    mode: 'live',
    ready: !!payfast,
    async create(i) {
      if (!payfast) return null; // manual / EFT — the owner marks the order paid
      const fields: [string, string][] = [
        ['merchant_id', payfast.merchantId], ['merchant_key', payfast.merchantKey],
        ['return_url', i.returnUrl], ['cancel_url', i.returnUrl], ['notify_url', `${baseAppUrl}/api/site/payfast-itn`],
        ['email_address', i.email], ['m_payment_id', i.id], ['amount', i.amount.toFixed(2)], ['item_name', i.description.slice(0, 100)],
        ['custom_str1', i.siteId], ['custom_str2', i.kind], ['custom_str3', i.id],
      ].filter(([, v]) => v !== '') as [string, string][];
      fields.push(['signature', payfastSignature(fields, payfast.passphrase || undefined)]);
      return { form: { action: `${payfastHostFor(payfast.sandbox)}/eng/process`, fields: Object.fromEntries(fields) } };
    },
  };
}

export async function engineCtx(siteId: string, appUrl: string): Promise<EngineCtx> {
  const db = serviceClient();
  const { data: s } = await db.from('published_sites').select('slug, custom_domain, owner_id').eq('site_id', siteId).maybeSingle();
  let ownerEmail: string | undefined;
  let slug = s?.slug;
  let ownerId: string | undefined = s?.owner_id;
  if (!s) {
    const { data: draft } = await db.from('sites').select('slug, owner_id').eq('id', siteId).maybeSingle();
    slug = draft?.slug;
    ownerId = draft?.owner_id;
    if (draft) ownerEmail = (await db.from('profiles').select('email').eq('id', draft.owner_id).single()).data?.email;
  } else ownerEmail = (await db.from('profiles').select('email').eq('id', s.owner_id).single()).data?.email;
  const root = process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'ewdmarketing.co.za';
  const baseUrl = s?.custom_domain ? `https://${s.custom_domain}` : `https://${slug}.${root}`;
  return { store: serverStore(), messenger, crypto: serverCrypto, payments: livePayments(appUrl, await getSitePayfast(siteId).catch(() => null)), hooks: serverHooks, siteId, baseUrl, ownerEmail, chat: ownerId && claudeConfigured() ? siteChatAI(ownerId) : undefined };
}

/**
 * The website assistant: Claude, paid for with the SITE OWNER'S AI credits (1 per conversation).
 * Only runs while the owner's plan includes it (Pro and Business) and they have credits left.
 */
export function siteChatAI(ownerId: string): ChatAI {
  const db = serviceClient();
  return {
    async begin() {
      const [{ data: plan }, { data: prof }] = await Promise.all([
        db.rpc('effective_plan', { p_user: ownerId }),
        db.from('profiles').select('ai_credits_used, ai_credits_period_start').eq('id', ownerId).maybeSingle(),
      ]);
      if (plan !== 'pro' && plan !== 'business') return { ok: false, reason: 'plan' };
      const { data: lim } = await db.from('plan_limits').select('ai_credits').eq('plan', plan).maybeSingle();
      if (prof && lim) {
        const fresh = new Date(prof.ai_credits_period_start).getTime() < Date.now() - 30 * 864e5;
        if ((fresh ? 0 : prof.ai_credits_used) + 1 > lim.ai_credits) return { ok: false, reason: 'credits' };
      }
      return { ok: true };
    },
    reply: (system, messages) => claudeChat(system, messages, 600, { userId: ownerId, action: 'site_chat' }),
    async charge() {
      const { error } = await db.rpc('charge_ai_credits', { p_user: ownerId, p_cost: 1, p_action: 'site_chat', p_model: CHAT_MODEL });
      if (error) throw new Error(error.message);
    },
  };
}
