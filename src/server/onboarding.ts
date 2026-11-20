import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { nextOnboardingStep, onboardingEmail, type OnboardingStep } from '@/core/onboarding';
import { serviceClient } from './supabase';

const secret = () => process.env.MEMBER_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
export const unsubscribeToken = (userId: string) => `${userId}.${createHmac('sha256', secret()).update(`unsub|${userId}`).digest('base64url').slice(0, 32)}`;
export function verifyUnsubscribe(token: string): string | null {
  const [id, sig] = String(token).split('.');
  if (!id || !sig) return null;
  const want = unsubscribeToken(id).split('.')[1];
  return want.length === sig.length && timingSafeEqual(Buffer.from(want), Buffer.from(sig)) ? id : null;
}

async function sendEmail(to: string, subject: string, text: string, html: string): Promise<boolean> {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return false;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text, html }),
  });
  if (!res.ok) console.error('[onboarding] resend', res.status, (await res.text()).slice(0, 200));
  return res.ok;
}

/** Send whichever welcome/tip email each recent customer is due. Called by the 15-minute cron. */
export async function runOnboarding(appUrl: string): Promise<number> {
  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) return 0;
  const db = serviceClient();
  const since = Date.now() - 21 * 864e5;
  const recent: any[] = [];
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) { console.error('[onboarding] listUsers', error.message); break; }
    const users = data?.users ?? [];
    recent.push(...users.filter((u: any) => !u.is_anonymous && u.email && (u.email_confirmed_at || u.confirmed_at) && new Date(u.created_at).getTime() >= since));
    if (users.length < 1000) break;
  }
  if (!recent.length) return 0;
  const ids = recent.map((u) => u.id);
  const [{ data: profiles }, { data: sites }] = await Promise.all([
    db.from('profiles').select('id, full_name, plan').in('id', ids),
    db.from('sites').select('owner_id, status').in('owner_id', ids),
  ]);
  let sent = 0;
  for (const u of recent) {
    const meta = (u.app_metadata?.onboarding ?? {}) as { sent?: OnboardingStep[]; optOut?: boolean };
    const mine = (sites ?? []).filter((s: any) => s.owner_id === u.id);
    const prof = (profiles ?? []).find((p: any) => p.id === u.id);
    const step = nextOnboardingStep({ createdAt: u.created_at, sent: meta.sent ?? [], optOut: !!meta.optOut, sites: mine.length, published: mine.filter((s: any) => s.status === 'published').length, plan: prof?.plan ?? 'free' });
    if (!step) continue;
    const mail = onboardingEmail(step, { name: prof?.full_name ?? '', appUrl, unsubscribeUrl: `${appUrl}/api/email/unsubscribe?t=${encodeURIComponent(unsubscribeToken(u.id))}` });
    // Record first so a slow or repeated cron run can never send the same email twice.
    const { error } = await db.auth.admin.updateUserById(u.id, { app_metadata: { ...u.app_metadata, onboarding: { ...meta, sent: [...(meta.sent ?? []), step] } } });
    if (error) { console.error('[onboarding] mark', error.message); continue; }
    if (await sendEmail(u.email, mail.subject, mail.text, mail.html)) sent++;
  }
  return sent;
}

export async function unsubscribe(userId: string): Promise<boolean> {
  const db = serviceClient();
  const { data, error } = await db.auth.admin.getUserById(userId);
  if (error || !data?.user) return false;
  const meta = (data.user.app_metadata?.onboarding ?? {}) as Record<string, unknown>;
  const { error: e2 } = await db.auth.admin.updateUserById(userId, { app_metadata: { ...data.user.app_metadata, onboarding: { ...meta, optOut: true } } });
  return !e2;
}
