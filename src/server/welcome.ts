import 'server-only';
import { createHash } from 'node:crypto';
import { WELCOME_HOURS, normaliseEmail, welcomeEndsAt, welcomeOpen, type WelcomeState } from '@/core/plans';
export type { WelcomeState };
import { clientIp } from './http';
import { serviceClient } from './supabase';


const ipHash = (req: Request) => createHash('sha256').update(`${clientIp(req)}:${process.env.SUPABASE_SERVICE_ROLE_KEY ?? 'ewd'}`).digest('hex').slice(0, 32);
/** At most this many welcome offers per network in 30 days (stops one person farming new accounts). */
const MAX_PER_NETWORK = 3;

/**
 * The 50% welcome offer: only for accounts created in the last 48 hours, once per person (normalised email),
 * a few per network, and only on the first payment. Guests (no account) aren't eligible.
 */
export async function welcomeState(userId: string, opts: { isAnonymous?: boolean } = {}): Promise<WelcomeState> {
  const db = serviceClient();
  const { data: p } = await db.from('profiles').select('email, created_at, welcome_claimed_at, welcome_used_at, plan').eq('id', userId).maybeSingle();
  if (!p) return { eligible: false, endsAt: new Date().toISOString(), claimed: false, used: false, reason: 'No account.' };
  const endsAt = welcomeEndsAt(p.created_at).toISOString();
  const base = { endsAt, claimed: !!p.welcome_claimed_at, used: !!p.welcome_used_at };
  if (opts.isAnonymous || !p.email) return { ...base, eligible: false, reason: 'Create a free account to get the welcome offer.' };
  if (p.welcome_used_at) return { ...base, eligible: false, reason: 'You have already used your welcome offer.' };
  if (!welcomeOpen(p.created_at)) return { ...base, eligible: false, reason: `The welcome offer is for the first ${WELCOME_HOURS} hours after creating an account.` };
  const { data: other } = await db.from('welcome_claims').select('user_id, used_at').eq('email_norm', normaliseEmail(p.email)).maybeSingle();
  if (other && other.user_id !== userId) return { ...base, eligible: false, reason: 'The welcome offer has already been claimed with this email address.' };
  return { ...base, eligible: true };
}

/** Claim the offer (the countdown still applies: payment must start before it ends). */
export async function claimWelcome(req: Request, userId: string): Promise<WelcomeState> {
  const st = await welcomeState(userId);
  if (!st.eligible) return st;
  const db = serviceClient();
  const { data: p } = await db.from('profiles').select('email').eq('id', userId).single();
  const email = normaliseEmail(p!.email);
  const { data: mine } = await db.from('welcome_claims').select('user_id').eq('email_norm', email).maybeSingle();
  if (!mine) {
    const h = ipHash(req);
    const { count } = await db.from('welcome_claims').select('*', { count: 'exact', head: true }).eq('ip_hash', h).gte('claimed_at', new Date(Date.now() - 30 * 864e5).toISOString());
    if ((count ?? 0) >= MAX_PER_NETWORK) return { ...st, eligible: false, reason: 'The welcome offer has already been claimed several times from this network.' };
    const { error } = await db.from('welcome_claims').insert({ email_norm: email, user_id: userId, ip_hash: h });
    if (error) return { ...st, eligible: false, reason: error.code === '23505' ? 'The welcome offer has already been claimed with this email address.' : 'Could not claim the offer. Please try again.' };
  }
  await db.from('profiles').update({ welcome_claimed_at: new Date().toISOString() }).eq('id', userId).is('welcome_claimed_at', null);
  return { ...st, claimed: true };
}

/** Called when the first payment with the offer is confirmed. */
export async function markWelcomeUsed(userId: string) {
  const db = serviceClient();
  const now = new Date().toISOString();
  const { data: p } = await db.from('profiles').select('email').eq('id', userId).maybeSingle();
  await db.from('profiles').update({ welcome_used_at: now }).eq('id', userId).is('welcome_used_at', null);
  if (p?.email) await db.from('welcome_claims').update({ used_at: now }).eq('email_norm', normaliseEmail(p.email)).is('used_at', null);
}
