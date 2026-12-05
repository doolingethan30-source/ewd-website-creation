import { processDue } from '@/core/biz/engine';
import { engineCtx } from '@/server/biz';
import { serviceClient } from '@/server/supabase';
import { GUEST_RETENTION_DAYS } from '@/core/plans';
import { runOnboarding } from '@/server/onboarding';
import { runRenewals } from '@/server/renewals';
import { runDomainRenewals } from '@/server/domain-shop';

export const runtime = 'nodejs';
export const maxDuration = 300;

/** Runs automation waits, abandoned-cart recovery and booking reminders. Schedule every 15 minutes (see vercel.json). */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return new Response('Unauthorized', { status: 401 });
  const { data } = await serviceClient().from('biz_records').select('site_id').in('kind', ['job', 'cart', 'booking']).limit(10000);
  const sites = Array.from(new Set((data ?? []).map((r) => r.site_id)));
  const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin;
  let processed = 0;
  for (const id of sites) {
    try { processed += await processDue(await engineCtx(id, origin)); } catch (e) { console.error('[cron]', id, e); }
  }
  // Drop live-visitor rows older than a day (they stop counting after a minute).
  await serviceClient().from('live_presence').delete().lt('seen_at', new Date(Date.now() - 864e5).toISOString());
  // Expired rate-limit counters (migration 0017; harmless if the table isn't there yet).
  await serviceClient().from('rate_hits').delete().lt('reset_at', new Date(Date.now() - 864e5).toISOString());
  // Clean up guest projects inactive for longer than the advertised retention window.
  let guestsRemoved = 0;
  const { data: stale } = await serviceClient().rpc('stale_guests', { p_days: GUEST_RETENTION_DAYS });
  for (const g of (stale ?? []) as { id: string }[]) { await serviceClient().auth.admin.deleteUser(g.id).catch(() => {}); guestsRemoved++; }
  // Welcome / tip emails for new customers (each sent once).
  const onboardingSent = await runOnboarding(origin).catch((e) => { console.error('[cron] onboarding', e); return 0; });
  // Plan renewals: reminders, saved-card renewals for 2 and 3 year plans, and ending cancelled plans.
  const renewals = await runRenewals(origin).catch((e) => { console.error('[cron] renewals', e); return null; });
  // Domains bought in EWD: yearly saved-card renewals, reminders, and retrying paid orders that didn't register.
  const domains = await runDomainRenewals(origin).catch((e) => { console.error('[cron] domains', e); return null; });
  return Response.json({ sites: sites.length, processed, guestsRemoved, onboardingSent, renewals, domains });
}
