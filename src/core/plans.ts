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
    /** Websites that get the paid plan's benefits at the same time. */
    premiumSites: number;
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

/** Single source of truth for plan limits — enforced client-side for UX and server-side in API routes.
 *  An account can build several websites, but only `premiumSites` of them get the paid plan's benefits
 *  (custom domain, no EWD banner, paid features) at a time. The owner chooses which, and can move it. */
export const PLANS: Record<PlanId, Plan> = {
  free: {
    id: 'free', name: 'Free', priceZAR: 0, priceUSD: 0, tagline: 'Try EWD and publish a simple site.',
    limits: { sites: 1, pagesPerSite: 6, aiCreditsPerMonth: 10, storageMB: 500, customDomains: 0, premiumSites: 0, publishedSites: 1, monthlyVisits: 10000, products: 0, formSubmissionsPerMonth: 50, versionHistoryDays: 3, collaborators: 0 },
    features: ['1 website, free forever', `yoursite.${env.rootDomain} with HTTPS`, '10 AI credits / month', '500 MB storage', 'Forms, CRM & bookings', 'EWD banner on your site'],
    removeBranding: false, customCode: false,
  },
  starter: {
    id: 'starter', name: 'Starter', priceZAR: 179, priceUSD: 11, tagline: 'For personal brands and side projects.',
    limits: { sites: 10, pagesPerSite: 15, aiCreditsPerMonth: 100, storageMB: 2000, customDomains: 1, premiumSites: 1, publishedSites: 10, monthlyVisits: 50000, products: 10, formSubmissionsPerMonth: 1000, versionHistoryDays: 14, collaborators: 2 },
    features: ['Up to 10 websites, 1 premium at a time', 'Custom domain on your premium site', '100 AI credits / month', '2 GB storage', 'Remove EWD branding', 'Store (10 products), events & courses', '2 collaborators with roles'],
    removeBranding: true, customCode: false,
  },
  pro: {
    id: 'pro', name: 'Pro', priceZAR: 349, priceUSD: 21, tagline: 'For freelancers and growing businesses.', featured: true,
    limits: { sites: 15, pagesPerSite: 50, aiCreditsPerMonth: 200, storageMB: 25000, customDomains: 1, premiumSites: 1, publishedSites: 15, monthlyVisits: 250000, products: 200, formSubmissionsPerMonth: 10000, versionHistoryDays: 90, collaborators: 5 },
    features: ['Up to 15 websites, 1 premium at a time', 'Custom domain on your premium site', '200 AI credits / month', '25 GB storage', 'AI chat on your site', 'E-commerce (200 products)', 'Email campaigns & automations', 'Custom CSS, JS & code', '5 collaborators with roles'],
    removeBranding: true, customCode: true,
  },
  business: {
    id: 'business', name: 'Business', priceZAR: 749, priceUSD: 45, tagline: 'For agencies and teams managing many sites.',
    limits: { sites: 25, pagesPerSite: 200, aiCreditsPerMonth: 400, storageMB: 100000, customDomains: 2, premiumSites: 2, publishedSites: 25, monthlyVisits: 1000000, products: 5000, formSubmissionsPerMonth: 100000, versionHistoryDays: 365, collaborators: 999 },
    features: ['Up to 25 websites, 2 premium at a time', 'Custom domains on your premium sites', '400 AI credits / month', '100 GB storage', 'Unlimited e-commerce', 'Unlimited collaborators & roles', 'Priority support'],
    removeBranding: true, customCode: true,
  },
};

/** How long a plan is paid for. Every term renews automatically until cancelled. */
export type BillingTerm = 'month' | 'year' | '2year' | '3year';
/** @deprecated use BillingTerm */
export type BillingInterval = BillingTerm;
export const TERMS: BillingTerm[] = ['month', 'year', '2year', '3year'];
export const TERM_MONTHS: Record<BillingTerm, number> = { month: 1, year: 12, '2year': 24, '3year': 36 };
export const termLabel = (t: BillingTerm) => ({ month: 'Monthly', year: '1 year', '2year': '2 years', '3year': '3 years' })[t];
export const termLength = (t: BillingTerm) => ({ month: 'month', year: 'year', '2year': '2 years', '3year': '3 years' })[t];
/** 2 and 3 year terms are charged to a card saved with PayFast (its recurring billing has no 2/3 year cycle). */
export const isLongTerm = (t: BillingTerm) => t === '2year' || t === '3year';
const r2 = (n: number) => Math.round(n * 100) / 100;
/** Months actually charged per term: 1 year = 2 months free; 2 and 3 years = 20% off. */
export const TERM_CHARGED_MONTHS: Record<BillingTerm, number> = { month: 1, year: 10, '2year': 19.2, '3year': 28.8 };
/** Full price for one term, in whole rand. */
export function planPrice(plan: PlanId, term: BillingTerm = 'month'): number {
  return Math.round(PLANS[plan].priceZAR * TERM_CHARGED_MONTHS[term]);
}
/** What a term works out to per month, for "R149 / month" labels. */
export const planMonthly = (plan: PlanId, term: BillingTerm = 'month') => Math.round(planPrice(plan, term) / TERM_MONTHS[term]);
/** The saving a term gives, for "Save 17%" labels. */
export const termSaving = (term: BillingTerm) => Math.round((1 - TERM_CHARGED_MONTHS[term] / TERM_MONTHS[term]) * 100);

/** New accounts get 50% off their first month (half of one month's price, whatever term they pick), if they pay within 48 hours of creating the account. */
export const WELCOME_HOURS = 48;
export const WELCOME_DISCOUNT = 0.5;
export const welcomeEndsAt = (accountCreatedAt: string) => new Date(new Date(accountCreatedAt).getTime() + WELCOME_HOURS * 3600e3);
export const welcomeOpen = (accountCreatedAt: string, now = Date.now()) => welcomeEndsAt(accountCreatedAt).getTime() > now;
/** What the customer pays now, and what each renewal costs. */
export function checkoutAmounts(plan: PlanId, term: BillingTerm, welcome: boolean) {
  const full = planPrice(plan, term);
  const saved = welcome ? r2(PLANS[plan].priceZAR * WELCOME_DISCOUNT) : 0;
  return { first: r2(full - saved), renew: full, saved };
}

/** Earlier monthly prices. Subscribers who joined at these keep them, so their renewals are still accepted. */
export const LEGACY_MONTHLY_ZAR: Partial<Record<PlanId, number[]>> = { starter: [149, 199], pro: [349, 449], business: [899, 1199] };
/** Nov 2026 prices (R299 / R599 / R1 499 a month, every term charged in full months, 50% welcome offer). */
export const LEGACY_TERM_MONTHLY_ZAR: Partial<Record<PlanId, number>> = { starter: 299, pro: 599, business: 1499 };
/** Every amount that is valid for a plan: current terms (full and welcome), plus every earlier price a subscriber may still renew at. */
export function acceptedAmounts(plan: PlanId): number[] {
  const now = TERMS.flatMap((t) => { const a = checkoutAmounts(plan, t, true); return [a.renew, a.first]; });
  const legacy = (LEGACY_MONTHLY_ZAR[plan] ?? []).flatMap((m) => [m, m * 10]);
  const m = LEGACY_TERM_MONTHLY_ZAR[plan];
  const nov = m ? TERMS.flatMap((t) => [m * TERM_MONTHS[t], r2(m * TERM_MONTHS[t] * (1 - WELCOME_DISCOUNT))]) : [];
  return Array.from(new Set([...now, ...legacy, ...nov]));
}

export const PLAN_ORDER: PlanId[] = ['free', 'starter', 'pro', 'business'];

export const UNLIMITED_COLLABORATORS = 999;
export const collaboratorsText = (n: number) => (n >= UNLIMITED_COLLABORATORS ? 'Unlimited' : String(n));
/** Cheapest plan that allows at least `n` collaborators. */
export const planForCollaborators = (n: number): PlanId => PLAN_ORDER.find((id) => PLANS[id].limits.collaborators >= n) ?? 'business';

/** Guests (no account yet) — generous enough to build a full site, protected against abuse. */
export const GUEST_LIMITS: Plan['limits'] = { sites: 1, pagesPerSite: 6, aiCreditsPerMonth: 10, storageMB: 25, customDomains: 0, premiumSites: 0, products: 0, formSubmissionsPerMonth: 0, versionHistoryDays: 30, publishedSites: 0, monthlyVisits: 0, collaborators: 0 };
/** How long guest projects are kept after the last visit before cleanup (server) — always communicated in the UI. */
export const GUEST_RETENTION_DAYS = 30;

export function limitsFor(user: { plan: PlanId; isGuest?: boolean } | null | undefined): Plan['limits'] {
  if (!user) return GUEST_LIMITS;
  return user.isGuest ? GUEST_LIMITS : PLANS[user.plan].limits;
}

/** AI credit costs per action. A credit costs EWD roughly R0.60 in AI usage (Claude Sonnet), so plan prices cover a customer who uses every credit. */
export const AI_COST = { generateSite: 10, editSite: 2, rewriteText: 1, translateBatch: 2, siteChat: 1 } as const;

/** The plan a website gets: the account's paid plan if it's one of the premium websites, otherwise Free. */
export function sitePlan(user: { plan: PlanId; premiumSites?: string[] } | null | undefined, siteId: string): PlanId {
  if (!user || user.plan === 'free') return 'free';
  return (user.premiumSites ?? []).slice(0, PLANS[user.plan].limits.premiumSites).includes(siteId) ? user.plan : 'free';
}

/** Gmail-style normalisation so one person can't claim the welcome offer with address variations. */
export function normaliseEmail(email: string): string {
  const [local = '', domain = ''] = email.trim().toLowerCase().split('@');
  const d = domain === 'googlemail.com' ? 'gmail.com' : domain;
  const base = local.split('+')[0];
  return `${d === 'gmail.com' ? base.replace(/\./g, '') : base}@${d}`;
}

/** The welcome offer as the signed-in account sees it. */
export type WelcomeState = { eligible: boolean; endsAt: string; claimed: boolean; used: boolean; reason?: string };
