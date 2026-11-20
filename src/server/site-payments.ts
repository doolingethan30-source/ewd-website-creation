import 'server-only';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { HttpError } from './http';
import { serviceClient } from './supabase';

/** A website owner's own PayFast merchant account (never EWD's). */
export interface SitePayfast { merchantId: string; merchantKey: string; passphrase: string; sandbox: boolean }

const KIND = 'paycfg';
const recId = (siteId: string) => `paycfg_${siteId}`.slice(0, 64);
const key = () => createHash('sha256').update(`ewd-paycfg|${process.env.MEMBER_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || ''}`).digest();

function seal(v: SitePayfast): string {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([c.update(JSON.stringify(v), 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), body].map((b) => b.toString('base64url')).join('.');
}
function open(s: string): SitePayfast | null {
  try {
    const [iv, tag, body] = s.split('.').map((x) => Buffer.from(x, 'base64url'));
    const d = createDecipheriv('aes-256-gcm', key(), iv);
    d.setAuthTag(tag);
    return JSON.parse(Buffer.concat([d.update(body), d.final()]).toString('utf8'));
  } catch { return null; }
}

/** The site's PayFast account, or null if the owner hasn't connected one. */
export async function getSitePayfast(siteId: string): Promise<SitePayfast | null> {
  if (!siteId) return null;
  const { data } = await serviceClient().from('biz_records').select('data').eq('id', recId(siteId)).eq('site_id', siteId).eq('kind', KIND).maybeSingle();
  const sealed = (data?.data as any)?.payfast;
  return typeof sealed === 'string' ? open(sealed) : null;
}

const mask = (v: string) => (v.length <= 4 ? '••••' : `${'•'.repeat(Math.min(8, v.length - 4))}${v.slice(-4)}`);
const dbError = (msg: string) => /biz_records_kind_check|violates check constraint/i.test(msg)
  ? new HttpError(503, 'Payments need a one-time database update (supabase/migrations/0008_site_payments.sql). Ask the EWD administrator to run it.')
  : new Error(msg);

/** Owner operations for the site's payment account (admin role only; enforced by /api/biz). */
export async function sitePaymentsOp(siteId: string, op: 'payments_get' | 'payments_save' | 'payments_disconnect', p: any) {
  const db = serviceClient();
  if (op === 'payments_get') {
    const cfg = await getSitePayfast(siteId);
    return { payfast: cfg ? { connected: true, merchantId: cfg.merchantId, merchantKey: mask(cfg.merchantKey), hasPassphrase: !!cfg.passphrase, sandbox: cfg.sandbox } : { connected: false } };
  }
  if (op === 'payments_disconnect') {
    await db.from('biz_records').delete().eq('id', recId(siteId)).eq('site_id', siteId).eq('kind', KIND);
    return { payfast: { connected: false } };
  }
  const merchantId = String(p.merchantId ?? '').trim();
  const merchantKey = String(p.merchantKey ?? '').trim();
  const passphrase = String(p.passphrase ?? '').trim();
  if (!/^\d{6,12}$/.test(merchantId)) throw new HttpError(400, 'Your Merchant ID is the number in PayFast under Settings → Developer Settings (e.g. 10000100).');
  if (!/^[a-z0-9]{8,32}$/i.test(merchantKey)) throw new HttpError(400, 'Your Merchant Key is the letters-and-numbers code next to your Merchant ID in PayFast.');
  if (passphrase && (passphrase.length < 6 || passphrase.length > 100)) throw new HttpError(400, 'The passphrase must match the one you set in PayFast exactly (6–100 characters).');
  const cfg: SitePayfast = { merchantId, merchantKey, passphrase, sandbox: !!p.sandbox };
  const { error } = await db.from('biz_records').upsert({ id: recId(siteId), site_id: siteId, kind: KIND, data: { payfast: seal(cfg) }, updated_at: new Date().toISOString() });
  if (error) throw dbError(error.message);
  return { payfast: { connected: true, merchantId, merchantKey: mask(merchantKey), hasPassphrase: !!passphrase, sandbox: cfg.sandbox } };
}

export const payfastHostFor = (sandbox: boolean) => (sandbox ? 'https://sandbox.payfast.co.za' : 'https://www.payfast.co.za');
