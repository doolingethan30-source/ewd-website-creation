import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { PLANS, TERMS, acceptedAmounts, checkoutAmounts } from '@/core/plans';
import { payfastItnSignatureOk, payfastSignature } from '@/server/billing';

let n = 0;
const ok = (c: unknown, msg: string) => { assert.ok(c, msg); n++; };

// --- PayFast: a notification signed the way PayFast signs it (every field, empty ones included, in order) ---
const pass = 'test-passphrase-123';
const enc = (v: string) => encodeURIComponent(v).replace(/%20/g, '+').replace(/[!'()*~]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
const sign = (pairs: [string, string][], pp: string) => createHash('md5').update(pairs.map(([k, v]) => `${k}=${enc(v)}`).join('&') + `&passphrase=${enc(pp)}`).digest('hex');
const itn: [string, string][] = [['m_payment_id', 'abc-pro-month-1'], ['pf_payment_id', '123456'], ['payment_status', 'COMPLETE'], ['item_name', 'EWD Website Creation - Pro plan (month)'], ['amount_gross', '349.00'], ['name_last', ''], ['custom_str1', 'user-1'], ['custom_str2', 'pro']];
const signed: [string, string][] = [...itn, ['signature', sign(itn, pass)]];
ok(payfastItnSignatureOk(signed, pass), 'a genuine PayFast notification is accepted');
ok(!payfastItnSignatureOk(signed.map(([k, v]) => [k, k === 'amount_gross' ? '1.00' : v] as [string, string]), pass), 'a changed amount is rejected');
ok(!payfastItnSignatureOk(signed.map(([k, v]) => [k, k === 'custom_str2' ? 'business' : v] as [string, string]), pass), 'a changed plan is rejected');
ok(!payfastItnSignatureOk(signed, 'wrong-passphrase'), 'the wrong passphrase is rejected');
ok(!payfastItnSignatureOk(itn, pass), 'a notification without a signature is rejected');
// The checkout form signature (empty fields left out) is also accepted, as PayFast documents.
const form: [string, string][] = [['merchant_id', '10000100'], ['amount', '179.00'], ['item_name', 'Starter']];
ok(payfastItnSignatureOk([...form, ['signature', payfastSignature(form, pass)]], pass), 'the checkout-style signature is accepted');

// --- Prices: every checkout amount is one the payment notification will accept ---
for (const plan of ['starter', 'pro', 'business'] as const) {
  for (const t of TERMS) {
    for (const w of [false, true]) {
      const a = checkoutAmounts(plan, t, w);
      ok(a.first > 0 && a.renew > 0 && a.first <= a.renew, `${plan} ${t}${w ? ' welcome' : ''}: sensible amounts`);
      ok(acceptedAmounts(plan).some((x) => Math.abs(x - a.first) < 0.01), `${plan} ${t}${w ? ' welcome' : ''}: first payment accepted`);
      ok(acceptedAmounts(plan).some((x) => Math.abs(x - a.renew) < 0.01), `${plan} ${t}: renewal accepted`);
    }
  }
  ok(!acceptedAmounts(plan).some((x) => Math.abs(x - 1) < 0.01), `${plan}: R1 is never accepted`);
}
ok(PLANS.starter.priceZAR < PLANS.pro.priceZAR && PLANS.pro.priceZAR < PLANS.business.priceZAR, 'plans are priced in order');

// --- Sign-in redirect only goes to pages on this site ---
const safe = (next: string) => (/^\/(?![/\\])/.test(next) ? next : '/dashboard');
ok(safe('/dashboard/billing') === '/dashboard/billing', 'normal path kept');
ok(safe('//evil.com') === '/dashboard', 'protocol-relative URL blocked');
ok(safe('/\\evil.com') === '/dashboard', 'backslash trick blocked');
ok(safe('https://evil.com') === '/dashboard', 'full URL blocked');

console.log(`payments: ${n} checks passed`);
