import type { PlanId } from './types';
import { env } from '@/lib/env';

export interface Plan {
  id: PlanId;
  name: string;
  priceZAR: number; // monthly
  priceUSD: number;
  tagline: string;
  limits: {
    sites: number;
    pagesPerSite: number;
    aiCreditsPerMonth: number;
    storageMB: number;
    customDomains: number;
    publishedSites: number;
    monthlyVisits: number; // fair-use guide per published site (never auto-billed)
    products: number;
    formSubmissionsPerMonth: number;
    versionHistoryDays: number;
    /** People the owner can invite to work on their websites (team roles). 999 = unlimited. */
    collaborators: number;
  };
  features: string[];
  removeBranding: boolean;
  customCode: boolean;
  featured?: boolean;
}

/** Single source of truth for plan limits — enforced client-side for UX and server-side in API routes. */
export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: 'free', name: 'Free', priceZAR: 0, priceUSD: 0, tagline: 'Try EWD and publish a simple site.',
    limits: { sites: 1, pagesPerSite: 6, aiCreditsPerMonth: 40, storageMB: 250, customDomains: 0, publishedSites: 1, monthlyVisits: 10000, products: 0, formSubmissionsPerMonth: 50, versionHistoryDays: 3, collaborators: 0 },
    features: ['1 published website, free forever', `yoursite.${env.rootDomain} with HTTPS`, '40 AI credits / month', 'All templates & design library', 'Forms, CRM & bookings', 'EWD banner on your site'],
    removeBranding: false, customCode: false,
  },
  starter: {
    id: 'starter', name: 'Starter', priceZAR: 199, priceUSD: 12, tagline: 'For personal brands and side projects.',
    limits: { sites: 3, pagesPerSite: 15, aiCreditsPerMonth: 150, storageMB: 2000, customDomains: 1, publishedSites: 3, monthlyVisits: 50000, products: 10, formSubmissionsPerMonth: 1000, versionHistoryDays: 14, collaborators: 2 },
    features: ['3 websites', '1 custom domain + SSL', '150 AI credits / month', 'Remove EWD branding', 'Store (10 products), events & courses', '2 collaborators with roles'],
    removeBranding: true, customCode: false,
  },
  pro: {
    id: 'pro', name: 'Pro', priceZAR: 449, priceUSD: 27, tagline: 'For freelancers and growing businesses.', featured: true,
    limits: { sites: 10, pagesPerSite: 50, aiCreditsPerMonth: 600, storageMB: 10000, customDomains: 10, publishedSites: 10, monthlyVisits: 250000, products: 200, formSubmissionsPerMonth: 10000, versionHistoryDays: 90, collaborators: 5 },
    features: ['10 websites', '10 custom domains', '600 AI credits / month', 'E-commerce (200 products)', 'Email campaigns & automations', 'Custom CSS, JS & code', '5 collaborators with roles'],
    removeBranding: true, customCode: true,
  },
  business: {
    id: 'business', name: 'Business', priceZAR: 1199, priceUSD: 72, tagline: 'For agencies and teams managing many sites.',
    limits: { sites: 50, pagesPerSite: 200, aiCreditsPerMonth: 3000, storageMB: 50000, customDomains: 50, publishedSites: 50, monthlyVisits: 1000000, products: 5000, formSubmissionsPerMonth: 100000, versionHistoryDays: 365, collaborators: 999 },
    features: ['50 websites', '50 custom domains', '3,000 AI credits / month', 'Unlimited e-commerce', 'Unlimited collaborators & roles', 'Priority support'],
    removeBranding: true, customCode: true,
  },
};

export type BillingInterval = 'month' | 'year';
/** Annual billing charges 10 months for 12 ("2 months free"). */
export const ANNUAL_MONTHS_CHARGED = 10;
/** Amount charged per billing cycle, in rand. */
export function planPrice(plan: PlanId, interval: BillingInterval = 'month'): number {
  const m = PLANS[plan].priceZAR;
  return interval === 'year' ? m * ANNUAL_MONTHS_CHARGED : m;
}
/** Earlier monthly prices. Subscribers who joined at these keep them (founding-member price lock),
 *  so renewal notifications at these amounts are still accepted. */
export const LEGACY_MONTHLY_ZAR: Partial<Record<PlanId, number[]>> = { starter: [149], pro: [349], business: [899] };
/** Every cycle amount that is valid for a plan (current + grandfathered, monthly + annual). */
export function acceptedAmounts(plan: PlanId): number[] {
  const months = [PLANS[plan].priceZAR, ...(LEGACY_MONTHLY_ZAR[plan] ?? [])];
  return months.flatMap((m) => [m, m * ANNUAL_MONTHS_CHARGED]);
}

export const PLAN_ORDER: PlanId[] = ['free', 'starter', 'pro', 'business'];

export const UNLIMITED_COLLABORATORS = 999;
export const collaboratorsText = (n: number) => (n >= UNLIMITED_COLLABORATORS ? 'Unlimited' : String(n));
/** Cheapest plan that allows at least `n` collaborators. */
export const planForCollaborators = (n: number): PlanId => PLAN_ORDER.find((id) => PLANS[id].limits.collaborators >= n) ?? 'business';

/** Guests (no account yet) — generous enough to build a full site, protected against abuse. */
export const GUEST_LIMITS: Plan['limits'] = { sites: 1, pagesPerSite: 6, aiCreditsPerMonth: 25, storageMB: 25, customDomains: 0, products: 0, formSubmissionsPerMonth: 0, versionHistoryDays: 30, publishedSites: 0, monthlyVisits: 0, collaborators: 0 };
/** How long guest projects are kept after the last visit before cleanup (server) — always communicated in the UI. */
export const GUEST_RETENTION_DAYS = 30;

export function limitsFor(user: { plan: PlanId; isGuest?: boolean } | null | undefined): Plan['limits'] {
  if (!user) return GUEST_LIMITS;
  return user.isGuest ? GUEST_LIMITS : PLANS[user.plan].limits;
}

/** AI credit costs per action. */
export const AI_COST = { generateSite: 10, editSite: 1, rewriteText: 1, translateBatch: 2 } as const;
