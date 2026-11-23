/**
 * Feature modules — every business capability can be switched on or off per site and
 * is priced by plan. The same table drives the dashboard (tabs, upgrade prompts) and the
 * server (API routes refuse modules a plan does not include).
 */
import { biz } from './biz/defaults';
import type { ModuleId } from './biz/types';
import { PLAN_ORDER } from './plans';
import type { PlanId, Site } from './types';

export interface ModuleDef {
  id: ModuleId;
  name: string;
  description: string;
  minPlan: PlanId;
  /** Enabled when the owner has not chosen yet. */
  defaultOn: boolean;
  group: 'Sell' | 'Engage' | 'Grow' | 'Build';
  tab?: string; // hub tab it controls
}

export const MODULES: ModuleDef[] = [
  { id: 'store', name: 'Online store', description: 'Products, variants, stock, cart, checkout, coupons and gift cards.', minPlan: 'free', defaultOn: true, group: 'Sell', tab: 'store' },
  { id: 'restaurant', name: 'Restaurant & ordering', description: 'Menu add-ons (modifiers), ordering hours and a live kitchen order board.', minPlan: 'starter', defaultOn: false, group: 'Sell', tab: 'kitchen' },
  { id: 'reviews', name: 'Product reviews', description: 'Customers rate products; you approve and reply before they go live.', minPlan: 'starter', defaultOn: true, group: 'Sell' },
  { id: 'bookings', name: 'Bookings', description: 'Appointments, classes, tables and rooms with staff, deposits and reminders.', minPlan: 'free', defaultOn: true, group: 'Sell', tab: 'bookings' },
  { id: 'events', name: 'Events & tickets', description: 'Ticketed and free events, RSVPs, waitlists and check-in.', minPlan: 'free', defaultOn: true, group: 'Sell', tab: 'events' },
  { id: 'crm', name: 'Customers & CRM', description: 'Contacts, pipeline, invoices and quotations.', minPlan: 'free', defaultOn: true, group: 'Engage', tab: 'crm' },
  { id: 'marketing', name: 'Email marketing & automation', description: 'Campaigns, automated journeys and abandoned-cart recovery.', minPlan: 'free', defaultOn: true, group: 'Engage', tab: 'marketing' },
  { id: 'aichat', name: 'AI chat assistant', description: 'Answers visitors from your website, takes bookings and collects leads, 24/7. 1 AI credit per conversation.', minPlan: 'pro', defaultOn: false, group: 'Engage', tab: 'aichat' },
  { id: 'popups', name: 'Pop-ups', description: 'Timed, scroll and exit-intent pop-ups for offers and sign-ups.', minPlan: 'free', defaultOn: true, group: 'Engage' },
  { id: 'content', name: 'Blog & CMS', description: 'Blog, authors, categories and dynamic content collections.', minPlan: 'free', defaultOn: true, group: 'Build', tab: 'content' },
  { id: 'learning', name: 'Courses & members', description: 'Online courses, lesson progress and members-only pages.', minPlan: 'free', defaultOn: true, group: 'Build', tab: 'learning' },
  { id: 'seo', name: 'SEO tools', description: 'Site-wide SEO, redirects, robots rules, structured data and an SEO audit.', minPlan: 'free', defaultOn: true, group: 'Grow', tab: 'seo' },
  { id: 'multilingual', name: 'Multilingual', description: 'Translate your site into more languages with their own URLs.', minPlan: 'pro', defaultOn: false, group: 'Grow', tab: 'languages' },
  { id: 'apps', name: 'App marketplace', description: 'Analytics, pixels, chat and automation integrations.', minPlan: 'free', defaultOn: true, group: 'Grow', tab: 'apps' },
  { id: 'developers', name: 'Developer platform', description: 'API keys, REST API and signed webhooks.', minPlan: 'pro', defaultOn: false, group: 'Build', tab: 'developers' },
];

export const moduleDef = (id: ModuleId) => MODULES.find((m) => m.id === id)!;

export const planIncludes = (plan: PlanId, min: PlanId) => PLAN_ORDER.indexOf(plan) >= PLAN_ORDER.indexOf(min);

/** Whether the owner has the module switched on (ignores plan). */
export function moduleOn(site: Site, id: ModuleId): boolean {
  const v = biz(site).modules[id];
  return v === undefined ? moduleDef(id).defaultOn : v;
}

/** Switched on AND included in the plan. */
export function moduleActive(site: Site, id: ModuleId, plan: PlanId): boolean {
  return moduleOn(site, id) && planIncludes(plan, moduleDef(id).minPlan);
}
