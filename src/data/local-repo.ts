import { localEdit, localGenerate } from '@/core/ai-local';
import { uid } from '@/core/blocks';
import { buildSiteFromPreset, slugify } from '@/core/factory';
import { AI_COST, GUEST_LIMITS, PLANS, TERM_MONTHS, checkoutAmounts, limitsFor, normaliseEmail, sitePlan, welcomeEndsAt, welcomeOpen, type BillingTerm, type WelcomeState } from '@/core/plans';
import { presetById } from '@/core/presets';
import { builtinTemplate, instantiateTemplate, type TemplateDef } from '@/core/templates';
import { validateTemplate } from '@/core/templates/validate';
import { findTemplate, listSummaries, premiumPublishBlock, type TemplateRecord } from './templates';
import { EditResultSchema } from '@/core/ops';
import { SiteSpecSchema, specToSite } from '@/core/ai-spec';
import { publishSnapshot } from '@/core/publish';
import { localBrief, type Brief } from '@/core/gen/brief';
import { localPlan, type Plan } from '@/core/gen/plan';
import { composeSite, type AIBlock } from '@/core/gen/compose';
import { reviewSite } from '@/core/gen/quality';
import { isReservedSlug } from '@/core/slugs';
import { classifySource, deviceFromUA, summarize } from '@/core/analytics';
import type { AnalyticsSummary, FormSubmission, MediaAsset, ReusableComponent, Site, SiteVersion, UserProfile } from '@/core/types';
import { env } from '@/lib/env';
import { detectProvider, parseDomain } from '@/core/domains';
import { SHOP_TLDS, candidates, priceFor, registrantErrors, sldError, tldOf, toSld, type DomainOrder, type ShopTld } from '@/core/domain-shop';
import { doh, dohCheck } from '@/lib/doh';
import { RepoError, type Repo } from './repo';
import type { BizRecord, TeamMember } from '@/core/biz/types';
import { splitPublic, type PrivateContent } from '@/core/biz/defaults';
import { applyDirection, directionById } from '@/core/design';
import { computeAdminStats } from '@/core/admin';
import { localBizMethods, localFormHook, seedDemoBusiness } from './local-biz';

/**
 * Demo / local-first repository. Persists to localStorage (falls back to memory),
 * so the full product can be explored without any backend credentials.
 */

const KEY = 'ewd:v1';
export interface DB {
  users: (UserProfile & { password: string })[];
  session: string | null;
  sites: Site[];
  published: Record<string, Site>; // slug -> snapshot
  versions: SiteVersion[];
  media: (MediaAsset & { ownerId: string })[];
  components: (ReusableComponent & { ownerId: string })[];
  submissions: FormSubmission[];
  views: { siteId: string; path: string; at: string; visitor: string; source?: string; device?: string }[];
  records: BizRecord[];
  privates: Record<string, PrivateContent>; // siteId -> members-only content
  team: (TeamMember & { ownerId: string })[];
  templates: TemplateRecord[];
  domainOrders?: (DomainOrder & { ownerId: string })[];
}

const empty = (): DB => ({ users: [], session: null, sites: [], published: {}, versions: [], media: [], components: [], submissions: [], views: [], records: [], privates: {}, team: [], templates: [] });
let memory: DB | null = null;

export function load(): DB {
  if (memory) return memory;
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    memory = raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    memory = empty();
  }
  return memory!;
}

export function save() {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(memory));
  } catch (e) {
    // Quota exceeded: trim the oldest autosave versions and retry once.
    if (memory) {
      memory.versions = memory.versions.filter((v) => v.kind !== 'autosave').slice(-30);
      try { globalThis.localStorage?.setItem(KEY, JSON.stringify(memory)); } catch { /* memory-only */ }
    }
  }
}

export const wait = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();
// The demo account administers the template library in demo mode.
const strip = ({ password, ...u }: UserProfile & { password: string }): UserProfile => ({ ...u, isAdmin: u.isAdmin || u.id === 'user_demo' });

export function me(db = load()) {
  const u = db.users.find((x) => x.id === db.session);
  if (!u) throw new RepoError('Please sign in to continue.', 'auth');
  return u;
}

/** Demo: a paid account always has a premium website (the first published one) until the owner chooses. */
function demoPremium(db: DB, u: DB['users'][number]) {
  if (u.plan === 'free') return [];
  const own = db.sites.filter((x) => x.ownerId === u.id);
  let p = (u.premiumSites ?? []).filter((id) => own.some((s) => s.id === id)).slice(0, PLANS[u.plan].limits.premiumSites);
  if (!p.length && own.length) p = [(own.find((s) => s.status === 'published') ?? own[0]).id];
  if (JSON.stringify(p) !== JSON.stringify(u.premiumSites ?? [])) { u.premiumSites = p; save(); }
  return p;
}
function demoWelcome(db: DB, u: DB['users'][number]): WelcomeState {
  const endsAt = welcomeEndsAt(u.createdAt).toISOString();
  const base = { endsAt, claimed: !!u.welcomeClaimedAt, used: !!u.welcomeUsedAt };
  if (u.isGuest) return { ...base, eligible: false, reason: 'Create a free account to get the welcome offer.' };
  if (u.welcomeUsedAt) return { ...base, eligible: false, reason: 'You have already used your welcome offer.' };
  if (!welcomeOpen(u.createdAt)) return { ...base, eligible: false, reason: 'The welcome offer is for the first 48 hours after creating an account.' };
  const dup = db.users.find((x) => x.id !== u.id && x.welcomeClaimedAt && normaliseEmail(x.email) === normaliseEmail(u.email));
  if (dup) return { ...base, eligible: false, reason: 'The welcome offer has already been claimed with this email address.' };
  return { ...base, eligible: true };
}
type DemoSub = { plan: string; term: BillingTerm; renewsAt: string; autoRenew: boolean; renewAmount: number };

function isAdminUser(db: DB) { const u = db.users.find((x) => x.id === db.session); return !!u && (u.isAdmin || u.id === 'user_demo'); }
function requireAdmin(db: DB) { if (!isAdminUser(db)) throw new RepoError('Only administrators can manage templates.', 'auth'); }

function mySite(id: string) {
  const db = load();
  const u = me(db);
  const s = db.sites.find((x) => x.id === id && x.ownerId === u.id);
  if (!s) throw new RepoError('Site not found.', 'not_found');
  return { db, u, s };
}

function chargeCredits(cost: number) {
  const db = load();
  const u = me(db);
  const period = new Date(u.aiCreditsPeriodStart);
  if (Date.now() - period.getTime() > 30 * 864e5) { u.aiCreditsUsed = 0; u.aiCreditsPeriodStart = now(); }
  const limit = limitsFor(u).aiCreditsPerMonth;
  if (u.aiCreditsUsed + cost > limit) throw new RepoError(u.isGuest ? `You've used the ${limit} free guest AI credits. Create a free account to get ${PLANS.free.limits.aiCreditsPerMonth} credits every month — your project comes with you.` : `You've used your ${limit} AI credits for this month. Upgrade your plan for more.`, u.isGuest ? 'signup' : 'limit');
  u.aiCreditsUsed += cost;
  save();
}

async function tryServer<T>(path: string, body: unknown): Promise<T | null> {
  if (env.staticPreview || typeof fetch === 'undefined') return null;
  try {
    const res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function seedDemoAccount(db: DB): UserProfile & { password: string } {
  const user = { id: 'user_demo', email: 'demo@ewd.co.za', fullName: 'Ethan Dooling', plan: 'pro' as const, aiCreditsUsed: 37, aiCreditsPeriodStart: now(), createdAt: now(), password: 'demo1234' };
  db.users.push(user);
  const a = applyDirection(buildSiteFromPreset(presetById('guesthouse'), { name: 'The Carrington', location: 'Kimberley', ownerId: user.id }), directionById('luxury')!, 'carrington', { palette: true });
  const b = applyDirection(buildSiteFromPreset(presetById('church'), { name: 'The Word Church', location: 'Kimberley', ownerId: user.id }), directionById('warm')!, 'word');
  const c = applyDirection(buildSiteFromPreset(presetById('store'), { name: 'Kopje Goods', ownerId: user.id }), directionById('minimal')!, 'kopje');
  a.status = 'published'; a.publishedAt = now();
  a.customDomain = { domain: 'carringtonguesthouse.co.za', status: 'active', verificationToken: 'ewd-verify-' + uid('t').slice(2), sslStatus: 'active', checkedAt: now() };
  seedDemoBusiness(db, { store: c, stay: a, church: b }, user.id);
  for (const x of [b, c]) { x.status = 'published'; x.publishedAt = now(); }
  db.sites.push(a, b, c);
  for (const x of [a, b, c]) {
    const { pub, priv } = splitPublic(x);
    db.published[x.slug] = { ...pub, settings: { ...pub.settings, branding: false } };
    db.privates[x.id] = priv;
  }
  // Plausible analytics history for the published site.
  for (let d = 29; d >= 0; d--) {
    const n = 20 + Math.round(Math.sin(d / 3) * 8 + (29 - d) * 1.2 + (d * 7) % 11);
    for (let i = 0; i < n; i++) db.views.push({ siteId: a.id, device: ['mobile', 'mobile', 'desktop', 'mobile', 'tablet'][i % 5], source: i % 3 === 0 ? ['Google', 'Direct', 'Facebook', 'Instagram', 'WhatsApp', 'Google'][(i + d) % 6] : undefined, path: ['/', '/rooms', '/gallery', '/contact', '/about'][i % 5 === 0 ? 1 : i % 7 === 0 ? 3 : i % 4 === 0 ? 2 : 0], at: new Date(Date.now() - d * 864e5).toISOString(), visitor: 'v' + ((i * 31 + d) % (n * 0.7 | 0 || 1)) + d });
  }
  db.submissions.push(
    { id: uid('sub'), siteId: a.id, form: 'Contact', data: { Name: 'Sipho Nkosi', Email: 'sipho@example.com', Message: 'Do you have a deluxe room available on the 12th for two nights?' }, createdAt: new Date(Date.now() - 36e5 * 5).toISOString() },
    { id: uid('sub'), siteId: a.id, form: 'Contact', data: { Name: 'Marike Venter', Email: 'marike@example.com', Message: 'Is breakfast served before 7am for business travellers?' }, createdAt: new Date(Date.now() - 864e5 * 2).toISOString() },
  );
  return user;
}

const needAccount = (what: string) => new RepoError(`Create a free account to ${what}. Your project is saved and comes with you.`, 'signup');

/** Move everything a guest built into an account. Nothing is dropped, even if it exceeds plan limits. */
function transferGuest(db: DB, guestId: string, targetId: string) {
  const guest = db.users.find((u) => u.id === guestId);
  if (!guest?.isGuest || guestId === targetId) return 0;
  const moved = db.sites.filter((s) => s.ownerId === guestId);
  moved.forEach((s) => (s.ownerId = targetId));
  db.media.filter((m) => m.ownerId === guestId).forEach((m) => (m.ownerId = targetId));
  db.components.filter((c) => c.ownerId === guestId).forEach((c) => (c.ownerId = targetId));
  db.users = db.users.filter((u) => u.id !== guestId);
  return moved.length;
}

export const localRepo: Repo = {
  mode: 'demo',

  async getUser() {
    const db = load();
    const u = db.users.find((x) => x.id === db.session);
    if (u) demoPremium(db, u);
    return u ? strip(u) : null;
  },
  async ensureGuest() {
    const db = load();
    const cur = db.users.find((x) => x.id === db.session);
    if (cur) return strip(cur);
    const g = { id: uid('guest'), email: '', fullName: '', plan: 'free' as const, aiCreditsUsed: 0, aiCreditsPeriodStart: now(), createdAt: now(), password: '', isGuest: true };
    db.users.push(g); db.session = g.id; save();
    return strip(g);
  },
  socialProviders() { return []; },
  async signInWithProvider() { throw new RepoError('Social sign-in is available once Supabase Auth providers are configured.', 'config'); },
  async discardGuest() {
    const db = load(); const u = me(db);
    if (!u.isGuest) return;
    db.sites.filter((s) => s.ownerId === u.id).forEach((s) => { db.versions = db.versions.filter((v) => v.siteId !== s.id); db.records = db.records.filter((r) => r.siteId !== s.id); });
    db.sites = db.sites.filter((s) => s.ownerId !== u.id);
    db.media = db.media.filter((m) => m.ownerId !== u.id);
    db.users = db.users.filter((x) => x.id !== u.id); db.session = null; save();
  },
  async adminStats() {
    await wait(60); const db = load();
    if (!isAdminUser(db)) throw new RepoError('Only administrators can see the owner dashboard.', 'auth');
    const since = Date.now() - 30 * 864e5;
    return computeAdminStats({
      users: db.users.filter((u) => !u.isGuest).map((u) => ({ id: u.id, email: u.email, name: u.fullName, plan: u.plan, createdAt: u.createdAt })),
      sites: db.sites.map((x) => ({ ownerId: x.ownerId, status: x.status })),
      published: Object.keys(db.published).length,
      ai: [],
      enquiries30: db.submissions.filter((x) => new Date(x.createdAt).getTime() >= since).length,
      visits30: db.views.filter((v) => new Date(v.at).getTime() >= since).length,
    });
  },
  async getUsage() {
    const db = load(); const u = me(db); const l = limitsFor(u);
    const mine = db.sites.filter((s) => s.ownerId === u.id);
    const month = new Date().toISOString().slice(0, 7);
    return {
      sites: mine.length, sitesLimit: l.sites,
      published: mine.filter((s) => s.status === 'published').length, publishedLimit: l.publishedSites,
      aiUsed: u.aiCreditsUsed, aiLimit: l.aiCreditsPerMonth,
      storageMB: Math.round((db.media.filter((m) => m.ownerId === u.id).reduce((n, m) => n + m.size, 0) / 1048576) * 10) / 10, storageLimitMB: l.storageMB,
      visits: mine.filter((s) => s.status === 'published').map((s) => ({ siteId: s.id, name: s.name, count: db.views.filter((v) => v.siteId === s.id && v.at.startsWith(month)).length })), visitLimit: l.monthlyVisits,
    };
  },
  async signUp(email, password, fullName) {
    await wait();
    const db = load();
    email = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new RepoError('Enter a valid email address.', 'validation');
    if (password.length < 8) throw new RepoError('Password must be at least 8 characters.', 'validation');
    if (db.users.some((u) => u.email === email)) throw new RepoError('An account with this email already exists. Sign in instead.', 'validation');
    const guest = db.users.find((x) => x.id === db.session && x.isGuest);
    if (guest) {
      // Convert the guest in place: same id, so every page, image, setting and record stays attached.
      Object.assign(guest, { email, password, fullName: fullName.trim() || email.split('@')[0], isGuest: false, createdAt: now() });
      save();
      return strip(guest);
    }
    const u = { id: uid('user'), email, fullName: fullName.trim() || email.split('@')[0], plan: 'free' as const, aiCreditsUsed: 0, aiCreditsPeriodStart: now(), createdAt: now(), password };
    db.users.push(u); db.session = u.id; save();
    return strip(u);
  },
  async signIn(email, password) {
    await wait();
    const db = load();
    const u = db.users.find((x) => x.email === email.trim().toLowerCase());
    if (!u || u.password !== password || u.isGuest) throw new RepoError('Incorrect email or password.', 'auth');
    if (db.session) transferGuest(db, db.session, u.id);
    db.session = u.id; save();
    return strip(u);
  },
  async signInDemo() {
    await wait();
    const db = load();
    const u = db.users.find((x) => x.id === 'user_demo') ?? seedDemoAccount(db);
    if (db.session) transferGuest(db, db.session, u.id);
    db.session = u.id; save();
    return strip(u);
  },
  async resetPassword() { await wait(); },
  async signOut() {
    const db = load();
    if (db.users.find((x) => x.id === db.session)?.isGuest) return; // a guest's only key to their work is this session — never drop it silently
    db.session = null; save();
  },
  async updateProfile(patch) { const db = load(); const u = me(db); Object.assign(u, patch); save(); return strip(u); },
  async deleteAccount() {
    const db = load(); const u = me(db);
    db.sites.filter((s) => s.ownerId === u.id).forEach((s) => delete db.published[s.slug]);
    db.sites = db.sites.filter((s) => s.ownerId !== u.id);
    db.users = db.users.filter((x) => x.id !== u.id); db.session = null; save();
  },

  async listSites() {
    const db = load(); const u = me(db);
    return db.sites.filter((s) => s.ownerId === u.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map((s) => structuredClone(s));
  },
  async getSite(id) {
    const db = load(); const u = me(db);
    const s = db.sites.find((x) => x.id === id && x.ownerId === u.id);
    return s ? structuredClone(s) : null;
  },
  async createSite(site) {
    const db = load(); const u = me(db);
    const limit = limitsFor(u).sites;
    if (db.sites.filter((s) => s.ownerId === u.id).length >= limit) throw u.isGuest ? new RepoError('As a guest you can build one website. Create a free account to save it and start more.', 'signup') : new RepoError(`Your ${PLANS[u.plan].name} plan allows ${limit} site${limit > 1 ? 's' : ''}. Upgrade to create more.`, 'limit');
    let slug = slugify(site.slug || site.name), n = 2;
    while (isReservedSlug(slug) || db.sites.some((s) => s.slug === slug)) slug = `${slugify(site.slug || site.name)}-${n++}`;
    const s = { ...structuredClone(site), ownerId: u.id, slug };
    db.sites.push(s);
    db.versions.push({ id: uid('ver'), siteId: s.id, label: 'Site created', kind: 'manual', createdAt: now(), snapshot: structuredClone(s) });
    save();
    return structuredClone(s);
  },
  async saveSite(site) {
    const { db, s } = mySite(site.id);
    const pagesLimit = limitsFor(me(db)).pagesPerSite;
    if (site.pages.length > pagesLimit) throw new RepoError(me(db).isGuest ? `Guests can create up to ${pagesLimit} pages. Create a free account to keep going.` : `Your plan allows ${pagesLimit} pages per site.`, me(db).isGuest ? 'signup' : 'limit');
    Object.assign(s, structuredClone(site), { updatedAt: now() });
    save();
    return structuredClone(s);
  },
  async deleteSite(id) {
    const { db, s } = mySite(id);
    delete db.published[s.slug];
    db.sites = db.sites.filter((x) => x.id !== id);
    db.versions = db.versions.filter((v) => v.siteId !== id);
    save();
  },
  async duplicateSite(id) {
    const { s } = mySite(id);
    const copy: Site = { ...structuredClone(s), id: uid('site'), name: s.name + ' (copy)', slug: s.slug + '-copy', status: 'draft', publishedAt: undefined, customDomain: undefined, createdAt: now(), updatedAt: now() };
    return localRepo.createSite(copy);
  },
  async isSlugAvailable(slug, except) {
    const db = load();
    return !isReservedSlug(slug) && !db.sites.some((s) => s.slug === slug && s.id !== except);
  },

  async listVersions(siteId) {
    mySite(siteId);
    return load().versions.filter((v) => v.siteId === siteId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 60);
  },
  async createVersion(site, label, kind) {
    const db = load(); mySite(site.id);
    const v: SiteVersion = { id: uid('ver'), siteId: site.id, label, kind, createdAt: now(), snapshot: structuredClone(site) };
    db.versions.push(v);
    const auto = db.versions.filter((x) => x.siteId === site.id && x.kind === 'autosave');
    if (auto.length > 20) db.versions = db.versions.filter((x) => x !== auto[0]);
    save();
    return v;
  },

  async publishSite(site) {
    const pre = load(); const owner = me(pre);
    if (owner.isGuest) throw needAccount('publish your website');
    const lim = limitsFor(owner).publishedSites;
    const live = pre.sites.filter((x) => x.ownerId === owner.id && x.status === 'published' && x.id !== site.id).length;
    if (live >= lim) throw new RepoError(`Your ${PLANS[owner.plan].name} plan includes ${lim} published website${lim > 1 ? 's' : ''}. Unpublish one or upgrade.`, 'limit');
    const block = premiumPublishBlock(owner.plan, site.templateId ? findTemplate(pre.templates, site.templateId, true) : null);
    if (block) throw new RepoError(block, 'limit');
    await wait(500);
    const saved = await localRepo.saveSite(site);
    const db = load();
    const { s } = mySite(saved.id);
    for (const [slug, snap] of Object.entries(db.published)) if (snap.id === s.id) delete db.published[slug];
    s.status = 'published'; s.publishedAt = now();
    const owner2 = me(db); const prem = demoPremium(db, owner2);
    const { pub, priv } = splitPublic(publishSnapshot(s, sitePlan({ plan: owner2.plan, premiumSites: prem }, s.id), s.publishedAt));
    db.published[s.slug] = pub;
    db.privates[s.id] = priv;
    db.versions.push({ id: uid('ver'), siteId: s.id, label: 'Published', kind: 'publish', createdAt: now(), snapshot: structuredClone(s) });
    save();
    return structuredClone(s);
  },
  async unpublishSite(id) {
    const { db, s } = mySite(id);
    delete db.published[s.slug];
    s.status = 'draft'; s.publishedAt = undefined; save();
    return structuredClone(s);
  },
  async getPublishedBySlug(slug) {
    const db = load();
    const p = db.published[slug];
    return p ? structuredClone(p) : null;
  },
  async connectDomain(siteId, domain) {
    const { db, u, s } = mySite(siteId);
    if (u.isGuest) throw needAccount('connect a domain');
    const parsed = parseDomain(domain, env.rootDomain);
    if (!parsed.ok) throw new RepoError(parsed.error, 'validation');
    domain = parsed.value.domain;
    if (db.sites.some((x) => x.id !== siteId && x.customDomain?.domain === domain)) throw new RepoError('That domain is already connected to another site.', 'validation');
    if (u.plan === 'free') throw new RepoError('Custom domains come with a paid plan.', 'limit');
    const prem = demoPremium(db, u);
    if (!prem.includes(siteId)) throw new RepoError('Custom domains are for your premium website. Make this website premium first (Plan & billing → Premium websites).', 'limit');
    const used = db.sites.filter((x) => x.ownerId === u.id && x.customDomain && x.id !== siteId && prem.includes(x.id)).length;
    if (used >= PLANS[u.plan].limits.customDomains) throw new RepoError(`Your ${PLANS[u.plan].name} plan includes ${PLANS[u.plan].limits.customDomains} custom domain${PLANS[u.plan].limits.customDomains > 1 ? 's' : ''}.`, 'limit');
    s.customDomain = { domain, status: 'pending', verificationToken: 'ewd-verify-' + uid('t').slice(2, 14), sslStatus: 'none' };
    save();
    return structuredClone(s);
  },
  async searchDomains(name) {
    const u = me();
    if (u.isGuest) throw needAccount('search for a domain');
    const sld = toSld(name);
    const err = sldError(sld);
    if (err) throw new RepoError(err, 'validation');
    const db = load();
    const owned = new Set([...db.sites.map((x) => x.customDomain?.domain).filter(Boolean), ...(db.domainOrders ?? []).map((o) => o.domain)]);
    // Demo: a few well-known names are taken; everything else is free.
    const taken = (d: string) => owned.has(d) || /^(google|takealot|afrihost|kopjegoods|carringtonguesthouse|thewordchurch)\./.test(d) || /taken\./.test(d);
    await new Promise((r) => setTimeout(r, 450));
    const [first, ...alts] = candidates(sld);
    const list: [string, ShopTld][] = [...SHOP_TLDS.map((t) => [first, t] as [string, ShopTld]), ...alts.map((a) => [a, 'co.za'] as [string, ShopTld])];
    return { query: sld, results: list.map(([x, tld]) => { const d = `${x}.${tld}`; return { domain: d, sld: x, tld, available: !taken(d), price: priceFor(tld), reason: taken(d) ? 'Already registered' : undefined }; }) };
  },
  async buyDomain(siteId, domain, registrant) {
    const errs = registrantErrors(registrant);
    if (Object.keys(errs).length) throw new RepoError(Object.values(errs)[0]!, 'validation');
    const { s: cur } = mySite(siteId);
    if (cur.customDomain) throw new RepoError('This website already has a domain. Disconnect it first to use a different one.', 'validation');
    const site = await localRepo.connectDomain(siteId, domain); // same plan, premium and allowance rules
    const db = load(); const u = me(db);
    const s = db.sites.find((x) => x.id === siteId)!;
    s.customDomain = { ...site.customDomain!, status: 'active', sslStatus: 'active', checkedAt: now(), purchased: true };
    (db.domainOrders ??= []).unshift({ id: uid('dom'), ownerId: u.id, domain: site.customDomain!.domain, siteId, status: 'registered', autoRenew: true, expiresAt: new Date(Date.now() + 365 * 864e5).toISOString(), renewAmount: priceFor(tldOf(site.customDomain!.domain) ?? 'co.za'), hasCard: true, createdAt: now() });
    save();
    return { site: structuredClone(s) };
  },
  async listDomainOrders() {
    const db = load(); const u = me(db);
    return structuredClone((db.domainOrders ?? []).filter((o) => o.ownerId === u.id)).map(({ ownerId: _o, ...o }) => o);
  },
  async setDomainAutoRenew(id, on) {
    const db = load(); const u = me(db);
    const o = (db.domainOrders ?? []).find((x) => x.id === id && x.ownerId === u.id);
    if (!o) throw new RepoError('Domain not found.', 'not_found');
    o.autoRenew = on; save();
  },
  async lookupDomain(domain) {
    const parsed = parseDomain(domain, env.rootDomain);
    if (!parsed.ok) throw new RepoError(parsed.error, 'validation');
    // Real lookup over DNS-over-HTTPS; null when the browser can't reach it.
    const ns = await doh(parsed.value.apex, 'NS');
    return { domain: parsed.value.domain, registered: ns === null ? null : ns.length > 0, nameservers: ns ?? [], providerId: ns ? detectProvider(ns)?.id ?? null : null };
  },
  async verifyDomain(siteId, opts) {
    await wait(300);
    const { s } = mySite(siteId);
    if (!s.customDomain) throw new RepoError('No domain connected.', 'validation');
    const d = s.customDomain;
    if (opts?.simulate) {
      s.customDomain = { ...d, status: 'active', sslStatus: 'active', checkedAt: now() }; save();
      return { site: structuredClone(s), message: 'Demo: connection simulated. On the live site, EWD checks your real DNS and issues SSL automatically.' };
    }
    // Real DNS check from the browser. Demo can't issue certificates, so correct records show as "verified".
    const r = await dohCheck(d.domain, d.verificationToken);
    if (!r) {
      s.customDomain = { ...d, checkedAt: now() }; save();
      return { site: structuredClone(s), message: 'Couldn’t reach DNS from this preview. Use “Simulate connection” to see the rest of the flow.' };
    }
    const status = r.owned && r.routed ? 'verified' as const : 'pending' as const;
    s.customDomain = { ...d, status, sslStatus: status === 'verified' ? 'provisioning' : 'none', checkedAt: now() }; save();
    const missing = r.checks.filter((c) => !c.ok && c.id !== 'www').length;
    return { site: structuredClone(s), checks: r.checks, aaaa: r.aaaa, message: status === 'verified' ? 'Your records are correct. On the live site, SSL is issued now and the domain goes live.' : `${missing} record${missing === 1 ? '' : 's'} still to go. Changes can take a few minutes (sometimes a few hours) to show up.` };
  },
  async removeDomain(siteId) {
    const { s } = mySite(siteId);
    s.customDomain = undefined; save();
    return structuredClone(s);
  },

  async listMedia() {
    const db = load(); const u = me(db);
    return db.media.filter((m) => m.ownerId === u.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async uploadMedia(file) {
    const db = load(); const u = me(db);
    if (file.size > 15 * 1024 * 1024) throw new RepoError('Files must be under 15 MB.', 'validation');
    const usedMB = db.media.filter((m) => m.ownerId === u.id).reduce((n, m) => n + m.size, 0) / 1048576;
    const capMB = limitsFor(u).storageMB;
    if (usedMB + file.size / 1048576 > capMB) throw new RepoError(u.isGuest ? `Guest uploads are limited to ${capMB} MB. Create a free account for ${PLANS.free.limits.storageMB} MB.` : `You've reached your ${capMB} MB storage limit.`, u.isGuest ? 'signup' : 'limit');
    const kind: MediaAsset['kind'] = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'file';
    if (kind === 'video' && file.size > 4 * 1024 * 1024) throw new RepoError('Demo mode stores videos in your browser, so keep them under 4 MB. Production uploads go to Supabase Storage.', 'validation');
    const url = kind === 'image' ? await compressImage(file) : await readAsDataURL(file);
    const asset = { id: uid('m'), ownerId: u.id, name: file.name, url, kind, size: Math.round(url.length * 0.75), createdAt: now() };
    db.media.push(asset); save();
    return asset;
  },
  async deleteMedia(id) { const db = load(); const u = me(db); db.media = db.media.filter((m) => !(m.id === id && m.ownerId === u.id)); save(); },
  async renameMedia(id, name) {
    const db = load(); const u = me(db);
    const clean = name.trim().slice(0, 160);
    if (!clean) throw new RepoError('Give the file a name.', 'validation');
    const a = db.media.find((m) => m.id === id && m.ownerId === u.id);
    if (!a) throw new RepoError('That file no longer exists.', 'not_found');
    a.name = clean; save();
    return a;
  },
  async listComponents() { const db = load(); const u = me(db); return db.components.filter((c) => c.ownerId === u.id); },
  async saveComponent(name, block) {
    const db = load(); const u = me(db);
    const c = { id: uid('cmp'), ownerId: u.id, name, block: structuredClone(block), createdAt: now() };
    db.components.push(c); save(); return c;
  },
  async deleteComponent(id) { const db = load(); db.components = db.components.filter((c) => c.id !== id); save(); },

  async submitForm(siteId, form, data) {
    await wait(300);
    const db = load();
    db.submissions.push({ id: uid('sub'), siteId, form, data, createdAt: now() });
    save();
    await localFormHook(siteId, form, data);
  },
  async listSubmissions(siteId) {
    const db = load(); const u = me(db);
    const mine = new Set(db.sites.filter((s) => s.ownerId === u.id).map((s) => s.id));
    return db.submissions.filter((s) => mine.has(s.siteId) && (!siteId || s.siteId === siteId)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },
  async track(siteId, path, entry) {
    const db = load();
    let visitor = 'anon';
    try { visitor = sessionStorage.getItem('ewd:vid') || uid('v'); sessionStorage.setItem('ewd:vid', visitor); } catch { /* ignore */ }
    db.views.push({ siteId, path, at: now(), visitor, device: deviceFromUA(navigator.userAgent), ...(entry ? { source: classifySource(entry.referrer, entry.utm, location.hostname) } : {}) });
    save();
  },
  async getAnalytics(siteId): Promise<AnalyticsSummary> {
    const db = load();
    return summarize(db.views.filter((v) => v.siteId === siteId), db.submissions.filter((s) => s.siteId === siteId).length);
  },

  async aiGenerate(prompt) {
    const u = me();
    if (prompt.trim().length < 8) throw new RepoError('Describe your website in a little more detail.', 'validation');
    chargeCredits(AI_COST.generateSite);
    const seed = prompt + Date.now();
    const brief = localBrief(prompt);
    const { site } = reviewSite(composeSite(brief, localPlan(brief, seed), u.id, seed), prompt);
    return { result: site, engine: 'demo', creditsUsed: AI_COST.generateSite };
  },
  async aiStrategy(prompt) {
    me();
    if (prompt.trim().length < 8) throw new RepoError('Describe your website in a little more detail.', 'validation');
    chargeCredits(AI_COST.generateSite);
    // In the Next.js app without Supabase, Claude is used when the server has a key; otherwise the built-in engine.
    const server = await tryServer<{ brief: Brief; plan: Plan; ticket: string }>('/api/ai/generate', { stage: 'strategy', prompt, demo: true });
    return server?.plan && server.ticket ? { engine: 'claude', brief: server.brief, plan: server.plan, ticket: server.ticket } : { engine: 'local' };
  },
  async aiPage(req) {
    const server = await tryServer<{ blocks: AIBlock[] }>('/api/ai/generate', { stage: 'page', ...req });
    if (!server?.blocks) throw new RepoError('The AI couldn’t write this page right now.', 'unknown');
    return server;
  },
  async aiEdit({ site, pageId, instruction, selectedBlockId }) {
    me();
    chargeCredits(AI_COST.editSite);
    const server = await tryServer<{ result: unknown }>('/api/ai/edit', { site, pageId, instruction, selectedBlockId, demo: true });
    if (server?.result) {
      const parsed = EditResultSchema.safeParse(server.result);
      if (parsed.success) return { result: parsed.data, engine: 'claude', creditsUsed: AI_COST.editSite };
    }
    await wait(700);
    return { result: localEdit(site, pageId, instruction, selectedBlockId), engine: 'demo', creditsUsed: AI_COST.editSite };
  },

  async aiTranslate(req) {
    me();
    // Real translation needs a language model — never fake it. Use Claude when this server has a key.
    const server = await tryServer<{ result: Record<string, string> }>('/api/ai/translate', { ...req, demo: true });
    if (server?.result) { chargeCredits(AI_COST.translateBatch); return { result: server.result, engine: 'claude', creditsUsed: AI_COST.translateBatch }; }
    throw new RepoError('AI translation runs on the EWD server with Claude, which isn’t connected in this demo. Type translations here, or deploy EWD with an ANTHROPIC_API_KEY to translate automatically.', 'validation');
  },

  async startCheckout(plan, _provider, term = 'month', welcome = false) {
    await wait(700);
    const db = load(); const u = me(db);
    if (u.isGuest) throw needAccount('choose a plan');
    if (welcome) { const st = demoWelcome(db, u); if (!st.eligible || !st.claimed) throw new RepoError(st.reason ?? 'Claim the welcome offer first.', 'validation'); u.welcomeUsedAt = now(); }
    if (plan === 'free') { u.plan = 'free'; delete (u as any).demoSub; save(); return { upgraded: true }; }
    u.plan = plan;
    const end = new Date(); end.setMonth(end.getMonth() + TERM_MONTHS[term]);
    (u as any).demoSub = { plan, term, renewsAt: end.toISOString(), autoRenew: true, renewAmount: checkoutAmounts(plan, term, false).renew } satisfies DemoSub;
    save(); demoPremium(db, u);
    return { upgraded: true };
  },
  async getSubscription() {
    const u = me(); const s = (u as any).demoSub as DemoSub | undefined;
    if (!s || u.plan === 'free') return null;
    return { provider: 'payfast' as const, plan: u.plan, status: s.autoRenew ? 'active' : 'non-renewing', renewsAt: s.renewsAt, term: s.term, autoRenew: s.autoRenew, renewAmount: s.renewAmount };
  },
  async getWelcome() { const db = load(); return demoWelcome(db, me(db)); },
  async claimWelcome() {
    const db = load(); const u = me(db); const st = demoWelcome(db, u);
    if (!st.eligible) return st;
    u.welcomeClaimedAt = u.welcomeClaimedAt ?? now(); save();
    return { ...st, claimed: true };
  },
  async setPremiumSite(siteId, opts = {}) {
    await wait(300);
    const db = load(); const u = me(db);
    if (u.plan === 'free') throw new RepoError('Premium websites come with a paid plan.', 'limit');
    const site = db.sites.find((x) => x.id === siteId && x.ownerId === u.id);
    if (!site) throw new RepoError('Site not found.', 'not_found');
    let prem = demoPremium(db, u);
    if (prem.includes(siteId)) return { premiumSites: prem };
    const slots = PLANS[u.plan].limits.premiumSites;
    let losing: string | null = null;
    if (prem.length >= slots) {
      losing = opts.replace ?? (slots === 1 ? prem[0] : null);
      if (!losing || !prem.includes(losing)) throw new RepoError('Choose which premium website to replace.', 'validation');
      prem = prem.filter((id) => id !== losing);
    }
    u.premiumSites = [...prem, siteId];
    let movedDomain: string | null = null;
    const republish = (s: Site) => {
      if (s.status !== 'published') return;
      for (const [slug, snap] of Object.entries(db.published)) if (snap.id === s.id) delete db.published[slug];
      const { pub, priv } = splitPublic(publishSnapshot(s, sitePlan(u, s.id), s.publishedAt));
      db.published[s.slug] = pub; db.privates[s.id] = priv;
    };
    if (losing) {
      const old = db.sites.find((x) => x.id === losing)!;
      if (old.customDomain) { if (opts.moveDomain && !site.customDomain) { site.customDomain = old.customDomain; movedDomain = old.customDomain.domain; } old.customDomain = undefined; }
      republish(old);
    }
    republish(site);
    save();
    return { premiumSites: u.premiumSites, movedDomain };
  },
  async setAutoRenew(on) {
    const u = me(); const s = (u as any).demoSub as DemoSub | undefined;
    if (!s) throw new RepoError('No active plan to change.', 'not_found');
    s.autoRenew = on; save();
    return { autoRenew: on, endsAt: s.renewsAt };
  },
  async openBillingPortal() {
    return { message: 'Demo mode: billing portal opens Stripe or PayFast once credentials are configured.' };
  },

  // ---------- templates ----------
  async listTemplates(o) { await wait(40); const db = load(); return listSummaries(db.templates, !!o?.includeDrafts && isAdminUser(db)); },
  async getTemplate(id, o) { const db = load(); return findTemplate(db.templates, id, !!o?.includeDrafts && isAdminUser(db)); },
  async useTemplate(id, o = {}) {
    const db = load();
    const t = findTemplate(db.templates, id, isAdminUser(db));
    if (!t) throw new RepoError('That template is no longer available.', 'not_found');
    const u = me(db);
    const site = instantiateTemplate(t, { ...o, ownerId: u.id });
    const created = await localRepo.createSite(site);
    const d2 = load();
    const rec = d2.templates.find((r) => r.id === id);
    if (rec) rec.uses++; else d2.templates.push({ id, data: null, hidden: false, uses: 1, updatedAt: now() });
    save();
    localRepo.createVersion(created, `Started from the ${t.name} template`, 'manual').catch(() => {});
    return created;
  },
  async saveTemplate(t) {
    const db = load(); requireAdmin(db);
    const issues = validateTemplate(t).filter((i) => i.level === 'error');
    if (t.status === 'published' && issues.length) throw new RepoError(`Fix before publishing: ${issues[0].message}`, 'validation');
    const prev = db.templates.find((r) => r.id === t.id);
    const data: TemplateDef = { ...t, version: (prev?.data?.version ?? t.version ?? 0) + 1, addedAt: t.addedAt || now() };
    if (prev) Object.assign(prev, { data, hidden: false, updatedAt: now() }); else db.templates.push({ id: t.id, data, hidden: false, uses: 0, updatedAt: now() });
    save();
    return data;
  },
  async deleteTemplate(id) {
    const db = load(); requireAdmin(db);
    const rec = db.templates.find((r) => r.id === id);
    if (builtinTemplate(id)) { if (rec) Object.assign(rec, { hidden: true, updatedAt: now() }); else db.templates.push({ id, data: null, hidden: true, uses: 0, updatedAt: now() }); }
    else db.templates = db.templates.filter((r) => r.id !== id);
    save();
  },
  async restoreTemplate(id) {
    const db = load(); requireAdmin(db);
    const rec = db.templates.find((r) => r.id === id);
    if (rec) { rec.hidden = false; if (builtinTemplate(id)) rec.data = null; rec.updatedAt = now(); }
    save();
  },
  ...localBizMethods,
};

function readAsDataURL(file: File) {
  return new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new RepoError('Could not read file.', 'validation'));
    r.readAsDataURL(file);
  });
}

async function compressImage(file: File): Promise<string> {
  const src = await readAsDataURL(file);
  if (file.type === 'image/svg+xml' || file.type === 'image/gif') return src;
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      const max = 1600;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.82));
    };
    img.onerror = () => res(src);
    img.src = src;
  });
}
