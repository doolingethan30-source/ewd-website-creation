import { PLANS, PLAN_ORDER } from './plans';
import type { PlanId } from './types';

export interface AdminUserRow { id: string; email: string; name: string; plan: PlanId; createdAt: string }
/** Your own and test accounts: left out of the owner dashboard so the numbers show real customers. Add more with ADMIN_EXCLUDE_EMAILS (comma-separated). */
export const OWNER_EMAILS = ['ewdmarketingteam@gmail.com', 'doolingethan13@gmail.com', 'doolingethan30@gmail.com'];
export const excludedEmails = (extra = '') => new Set([...OWNER_EMAILS, ...extra.split(',')].map((e) => e.trim().toLowerCase()).filter(Boolean));

export interface AdminStats {
  generatedAt: string;
  excluded: number;
  users: number; signups7: number; signups30: number;
  byPlan: Record<PlanId, number>; paid: number;
  estMonthlyRevenue: number;
  sites: number; published: number;
  aiCredits30: number; aiRequests30: number;
  enquiries30: number; visits30: number;
  daily: { day: string; signups: number }[];
  recent: (AdminUserRow & { sites: number })[];
}

/** Owner dashboard figures — the same maths for the live database and the demo. */
export function computeAdminStats(i: {
  users: AdminUserRow[]; sites: { ownerId: string; status: string }[]; published: number;
  ai: { credits: number; at: string }[]; enquiries30: number; visits30: number; now?: Date; exclude?: Set<string>;
}): AdminStats {
  const now = i.now ?? new Date();
  const ago = (d: number) => now.getTime() - d * 864e5;
  const ex = i.exclude ?? new Set<string>();
  const all = i.users.filter((u) => u.email);
  const users = all.filter((u) => !ex.has(u.email.toLowerCase()));
  const own = new Set(all.filter((u) => ex.has(u.email.toLowerCase())).map((u) => u.id));
  const sites = i.sites.filter((s) => !own.has(s.ownerId));
  const byPlan = Object.fromEntries(PLAN_ORDER.map((p) => [p, 0])) as Record<PlanId, number>;
  for (const u of users) byPlan[u.plan] = (byPlan[u.plan] ?? 0) + 1;
  const sitesBy = new Map<string, number>();
  for (const s of sites) sitesBy.set(s.ownerId, (sitesBy.get(s.ownerId) ?? 0) + 1);
  const days: { day: string; signups: number }[] = [];
  for (let d = 29; d >= 0; d--) days.push({ day: new Date(ago(d)).toISOString().slice(0, 10), signups: 0 });
  for (const u of users) { const k = u.createdAt.slice(0, 10); const e = days.find((x) => x.day === k); if (e) e.signups++; }
  const ai30 = i.ai.filter((a) => new Date(a.at).getTime() >= ago(30));
  return {
    generatedAt: now.toISOString(),
    excluded: all.length - users.length,
    users: users.length,
    signups7: users.filter((u) => new Date(u.createdAt).getTime() >= ago(7)).length,
    signups30: users.filter((u) => new Date(u.createdAt).getTime() >= ago(30)).length,
    byPlan, paid: users.filter((u) => u.plan !== 'free').length,
    estMonthlyRevenue: users.reduce((n, u) => n + (PLANS[u.plan]?.priceZAR ?? 0), 0),
    sites: sites.length, published: sites.filter((s) => s.status === 'published').length,
    aiCredits30: ai30.reduce((n, a) => n + a.credits, 0), aiRequests30: ai30.length,
    enquiries30: i.enquiries30, visits30: i.visits30,
    daily: days,
    recent: [...users].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 25).map((u) => ({ ...u, sites: sitesBy.get(u.id) ?? 0 })),
  };
}
