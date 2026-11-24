import { isDemo } from '@/lib/env';
import type { Site } from '@/core/types';
import { localRepo } from './local-repo';
import { supabaseRepo } from './supabase-repo';
import type { Repo } from './repo';

const base: Repo = isDemo ? localRepo : supabaseRepo;

/**
 * Speed layer over the data source. It changes nothing about what is stored or returned:
 * - identical site-list requests made at the same moment (sidebar + page) share one request;
 * - the last site list is kept so screens can show it instantly while they fetch a fresh copy;
 * - any call that can change data clears that copy, so nothing stale is ever shown after an edit.
 */
const READS = new Set<string>([
  'mode', 'getUser', 'socialProviders', 'getUsage', 'adminStats', 'listSites', 'getSite', 'isSlugAvailable', 'listVersions',
  'getPublishedBySlug', 'lookupDomain', 'listMedia', 'listComponents', 'listSubmissions', 'track', 'getAnalytics', 'getSubscription',
  'listRecords', 'listTemplates', 'getTemplate', 'listTeam', 'searchDomains', 'listDomainOrders',
]);

let sitesCache: Site[] | null = null;
let sitesAt = 0;
let sitesInflight: Promise<Site[]> | null = null;
let epoch = 0;
const invalidate = () => { epoch++; sitesCache = null; sitesInflight = null; };

function listSites(): Promise<Site[]> {
  if (sitesInflight) return sitesInflight;
  const at = epoch;
  const p = base.listSites().then(
    (list) => { if (at === epoch) { sitesCache = list; sitesAt = Date.now(); sitesInflight = null; } return list; },
    (e) => { if (at === epoch) sitesInflight = null; throw e; },
  );
  sitesInflight = p;
  return p;
}

/** The last site list fetched since the most recent change, or null. Use it only as a starting point while fetching. */
export function peekSites(): Site[] | null { return sitesCache; }
/** Milliseconds since the cached site list was fetched (Infinity when there is none). */
export function sitesAge(): number { return sitesCache ? Date.now() - sitesAt : Infinity; }

const wrapped: Record<string, unknown> = {};
for (const key of Object.keys(base)) {
  const v = (base as any)[key];
  if (key === 'listSites') wrapped[key] = listSites;
  else if (typeof v !== 'function' || READS.has(key)) wrapped[key] = typeof v === 'function' ? v.bind(base) : v;
  else wrapped[key] = (...args: unknown[]) => {
    invalidate();
    const r = v.apply(base, args);
    return r && typeof (r as Promise<unknown>).then === 'function' ? (r as Promise<unknown>).finally(invalidate) : r;
  };
}

export const repo = wrapped as unknown as Repo;
export { RepoError } from './repo';
