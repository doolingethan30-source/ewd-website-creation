import { createBrowserClient } from '@supabase/ssr';
import { track } from '@/lib/track';
import type { SupabaseClient } from '@supabase/supabase-js';
import { uid } from '@/core/blocks';
import { slugify } from '@/core/factory';
import type { AnalyticsSummary, Site, SiteVersion, UserProfile } from '@/core/types';
import { env } from '@/lib/env';
import { shrinkImage } from '@/lib/shrink-image';
import type { TemplateDef } from '@/core/templates';
import { RepoError, type Repo } from './repo';
import type { TemplateRecord } from './templates';

// The template catalogue and the AI validators are large; they load only when a screen needs them,
// so sign-in, the dashboard and published sites don't download them.
const templatesLib = () => import('./templates');
const templatesCore = () => import('@/core/templates');

let client: SupabaseClient | null = null;

/** Admin-managed template rows (RLS returns drafts to administrators only). */
async function templateRecords(): Promise<TemplateRecord[]> {
  const { data, error } = await supabase().from('templates').select('id,data,hidden,uses,updated_at');
  if (error) return []; // the built-in library still works if the table isn't migrated yet
  return (data ?? []).map((r: any) => ({ id: r.id, data: r.data, hidden: !!r.hidden, uses: r.uses ?? 0, updatedAt: r.updated_at }));
}
export function supabase() {
  if (!client) client = createBrowserClient(env.supabaseUrl, env.supabaseAnonKey);
  return client;
}

function fail(e: { message: string; code?: string } | null, fallback = 'Something went wrong.'): never {
  const msg = e?.message ?? fallback;
  if (/site limit|page limit|plan allows/i.test(msg)) throw new RepoError(msg.replace(/^.*?:\s*/, ''), 'limit');
  if (/jwt|not authenticated|auth/i.test(msg)) throw new RepoError('Please sign in to continue.', 'auth');
  throw new RepoError(msg, 'unknown');
}

async function api<T>(path: string, body?: unknown, method = 'POST'): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new RepoError('Network error — check your connection.', 'network');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new RepoError(json.error ?? `Request failed (${res.status})`, json.code === 'signup' ? 'signup' : res.status === 401 ? 'auth' : res.status === 402 ? 'limit' : res.status === 404 ? 'not_found' : res.status === 400 ? 'validation' : 'unknown');
  return json as T;
}

function toProfile(row: any): UserProfile {
  return { id: row.id, email: row.email, fullName: row.full_name ?? '', plan: row.plan ?? 'free', billingProvider: row.billing_provider ?? undefined, isAdmin: !!row.is_admin, aiCreditsUsed: row.ai_credits_used ?? 0, aiCreditsPeriodStart: row.ai_credits_period_start, createdAt: row.created_at, premiumSites: row.premium_sites ?? [], welcomeClaimedAt: row.welcome_claimed_at ?? undefined, welcomeUsedAt: row.welcome_used_at ?? undefined };
}

const fromRow = (row: any): Site => ({ ...(row.document as Site), id: row.id, ownerId: row.owner_id, name: row.name, slug: row.slug, status: row.status, publishedAt: row.published_at ?? undefined, customDomain: row.domain ?? (row.document as Site).customDomain, updatedAt: row.updated_at, createdAt: row.created_at });
const toRow = (s: Site) => ({ id: s.id, owner_id: s.ownerId, name: s.name, slug: s.slug, document: { ...s, customDomain: undefined }, status: s.status });

/** The signed-in user's id for new rows. Read from the local session (no network round trip);
 *  the database still checks ownership on every write. */
async function uidOrThrow() {
  const { data } = await supabase().auth.getSession();
  const id = data.session?.user?.id;
  if (!id) throw new RepoError('Please sign in to continue.', 'auth');
  return id;
}

const CLAIM_KEY = 'ewd:pending-claim';
/** Remember the guest's session token so their project can be claimed by the account they sign in to. */
async function rememberGuest() {
  const { data } = await supabase().auth.getSession();
  if (data.session?.user?.is_anonymous) { try { localStorage.setItem(CLAIM_KEY, data.session.access_token); } catch { /* ignore */ } }
}
let claiming = false;
async function claimPendingGuest() {
  let token: string | null = null;
  try { token = localStorage.getItem(CLAIM_KEY); } catch { /* ignore */ }
  if (!token || claiming) return;
  claiming = true;
  try {
    const res = await fetch('/api/guest/claim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) });
    if (res.ok || res.status === 410) localStorage.removeItem(CLAIM_KEY);
  } catch { /* retried on next load */ } finally { claiming = false; }
}

const PROVIDERS = (process.env.NEXT_PUBLIC_AUTH_PROVIDERS || '').split(',').map((s) => s.trim()).filter(Boolean) as ('google' | 'github' | 'facebook' | 'apple')[];

export const supabaseRepo: Repo = {
  mode: 'supabase',

  async getUser() {
    const { data } = await supabase().auth.getUser();
    if (!data.user) return null;
    const isGuest = !!data.user.is_anonymous;
    if (!isGuest) await claimPendingGuest();
    const { data: row } = await supabase().from('profiles').select('*').eq('id', data.user.id).single();
    const base = row ? toProfile(row) : { id: data.user.id, email: data.user.email ?? '', fullName: '', plan: 'free' as const, aiCreditsUsed: 0, aiCreditsPeriodStart: new Date().toISOString(), createdAt: data.user.created_at };
    return { ...base, isGuest };
  },
  async ensureGuest() {
    const cur = await supabaseRepo.getUser();
    if (cur) return cur;
    const { error } = await supabase().auth.signInAnonymously();
    if (error) throw new RepoError(/anonymous/i.test(error.message) ? 'Guest building is not enabled yet (enable Anonymous sign-ins in Supabase Auth). Please create a free account.' : error.message, 'config');
    return (await supabaseRepo.getUser())!;
  },
  socialProviders() { return PROVIDERS; },
  async signInWithProvider(provider) {
    await rememberGuest();
    const { error } = await supabase().auth.signInWithOAuth({ provider, options: { redirectTo: `${location.origin}/auth/callback?next=/dashboard` } });
    if (error) fail(error);
  },
  async discardGuest() { await api('/api/account', undefined, 'DELETE'); await supabase().auth.signOut(); },
  async getUsage() { return api('/api/usage', undefined, 'GET'); },
  async signUp(email, password, fullName) {
    await rememberGuest();
    const { data, error } = await supabase().auth.signUp({ email, password, options: { data: { full_name: fullName }, emailRedirectTo: `${location.origin}/auth/callback` } });
    if (error) fail(error);
    // Supabase hides existing accounts: it returns a user with no identities and sends no email.
    if (!data.session && data.user && (data.user.identities?.length ?? 0) === 0) throw new RepoError('This email already has an account. Sign in instead, or use “Forgot password?” if you can’t remember it.', 'validation');
    track({ name: 'signup' });
    if (!data.session) throw new RepoError('Check your inbox to confirm your email.', 'confirm');
    return (await supabaseRepo.getUser())!;
  },
  async signIn(email, password) {
    await rememberGuest();
    const { error } = await supabase().auth.signInWithPassword({ email, password });
    if (error) throw new RepoError(error.message === 'Invalid login credentials' ? 'Incorrect email or password.' : error.message, 'auth');
    return (await supabaseRepo.getUser())!;
  },
  async resendConfirmation(email) {
    const { error } = await supabase().auth.resend({ type: 'signup', email, options: { emailRedirectTo: `${location.origin}/auth/callback` } });
    if (error) fail(error);
  },
  async resetPassword(email) {
    const { error } = await supabase().auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=/dashboard/settings` });
    if (error) fail(error);
  },
  async signOut() {
    const { data } = await supabase().auth.getUser();
    if (data.user?.is_anonymous) return; // never drop a guest's only key to their work
    await supabase().auth.signOut();
  },
  async updateProfile(patch) {
    const id = await uidOrThrow();
    const { data, error } = await supabase().from('profiles').update({ full_name: patch.fullName }).eq('id', id).select().single();
    if (error) fail(error);
    return toProfile(data);
  },
  async deleteAccount() { await api('/api/account', undefined, 'DELETE'); await supabase().auth.signOut(); },

  async listSites() {
    const { data, error } = await supabase().from('sites').select('*, domain:domains(domain,status,verification_token,ssl_status,checked_at)').order('updated_at', { ascending: false });
    if (error) fail(error);
    return (data ?? []).map((r: any) => fromRow({ ...r, domain: mapDomain(r.domain) }));
  },
  async getSite(id) {
    const { data, error } = await supabase().from('sites').select('*, domain:domains(domain,status,verification_token,ssl_status,checked_at)').eq('id', id).maybeSingle();
    if (error) fail(error);
    return data ? fromRow({ ...data, domain: mapDomain((data as any).domain) }) : null;
  },
  async createSite(site) {
    const owner = await uidOrThrow();
    let slug = slugify(site.slug || site.name), n = 2;
    while (!(await supabaseRepo.isSlugAvailable(slug))) slug = `${slugify(site.slug || site.name)}-${n++}`;
    const s = { ...site, ownerId: owner, slug };
    const { data, error } = await supabase().from('sites').insert(toRow(s)).select().single();
    if (error) fail(error);
    await supabaseRepo.createVersion(s, 'Site created', 'manual');
    return fromRow(data);
  },
  async saveSite(site) {
    const row = toRow(site);
    // Ask only for the columns the database may set; the document is what we just sent (saves re-downloading it on every autosave).
    const { data, error } = await supabase().from('sites').update({ ...row, updated_at: new Date().toISOString() }).eq('id', site.id).select('id, owner_id, name, slug, status, published_at, updated_at, created_at').single();
    if (error) fail(error);
    return fromRow({ ...data, document: row.document, domain: site.customDomain });
  },
  async deleteSite(id) {
    const { error } = await supabase().from('sites').delete().eq('id', id);
    if (error) fail(error);
  },
  async duplicateSite(id) {
    const s = await supabaseRepo.getSite(id);
    if (!s) throw new RepoError('Site not found.', 'not_found');
    return supabaseRepo.createSite({ ...s, id: uid('site'), name: s.name + ' (copy)', slug: s.slug + '-copy', status: 'draft', publishedAt: undefined, customDomain: undefined });
  },
  async isSlugAvailable(slug, except) {
    const { data } = await supabase().rpc('slug_available', { p_slug: slug, p_site: except ?? null });
    return data !== false;
  },

  async listVersions(siteId) {
    const { data, error } = await supabase().from('site_versions').select('*').eq('site_id', siteId).order('created_at', { ascending: false }).limit(60);
    if (error) fail(error);
    return (data ?? []).map((r: any): SiteVersion => ({ id: r.id, siteId: r.site_id, label: r.label, kind: r.kind, createdAt: r.created_at, snapshot: r.snapshot }));
  },
  async createVersion(site, label, kind) {
    const owner = await uidOrThrow();
    const v = { id: uid('ver'), site_id: site.id, owner_id: owner, label, kind, snapshot: site };
    const { error } = await supabase().from('site_versions').insert(v);
    if (error) fail(error);
    return { id: v.id, siteId: site.id, label, kind, createdAt: new Date().toISOString(), snapshot: site };
  },

  async publishSite(site) {
    await supabaseRepo.saveSite(site);
    const { site: s } = await api<{ site: Site }>('/api/publish', { siteId: site.id });
    return s;
  },
  async unpublishSite(siteId) { return (await api<{ site: Site }>('/api/publish', { siteId }, 'DELETE')).site; },
  async getPublishedBySlug(slug) {
    const { data } = await supabase().from('published_sites').select('document').eq('slug', slug).maybeSingle();
    return (data?.document as Site) ?? null;
  },
  async connectDomain(siteId, domain) { return (await api<{ site: Site }>('/api/domains', { siteId, domain })).site; },
  async lookupDomain(domain) { return api('/api/domains/lookup', { domain }); },
  async searchDomains(name) { return api('/api/domains/shop/search', { name }); },
  async buyDomain(siteId, domain, registrant) { return api('/api/domains/shop/checkout', { siteId, domain, registrant }); },
  async listDomainOrders() {
    const owner = await uidOrThrow();
    const { data } = await supabase().from('domain_orders').select('id, domain, site_id, status, auto_renew, expires_at, renew_amount, has_card, created_at').eq('owner_id', owner).neq('status', 'awaiting_payment').order('created_at', { ascending: false });
    return (data ?? []).map((r: any) => ({ id: r.id, domain: r.domain, siteId: r.site_id, status: r.status, autoRenew: !!r.auto_renew, expiresAt: r.expires_at ?? undefined, renewAmount: Number(r.renew_amount), hasCard: !!r.has_card, createdAt: r.created_at }));
  },
  async setDomainAutoRenew(id, on) { await api('/api/domains/shop/auto-renew', { id, on }); },
  async verifyDomain(siteId) { return api('/api/domains/verify', { siteId }); },
  async removeDomain(siteId) { return (await api<{ site: Site }>('/api/domains', { siteId }, 'DELETE')).site; },

  async listMedia() {
    const { data, error } = await supabase().from('media').select('*').order('created_at', { ascending: false });
    if (error) fail(error);
    return (data ?? []).map((r: any) => ({ id: r.id, name: r.name, url: r.url, kind: r.kind, size: r.size, createdAt: r.created_at }));
  },
  async uploadMedia(original) {
    const owner = await uidOrThrow();
    const file = await shrinkImage(original);
    const id = uid('m');
    const path = `${owner}/${id}-${file.name.replace(/[^\w.-]/g, '_')}`;
    const { error: upErr } = await supabase().storage.from('media').upload(path, file, { contentType: file.type, upsert: false });
    if (upErr) fail(upErr, 'Upload failed.');
    const url = supabase().storage.from('media').getPublicUrl(path).data.publicUrl;
    const kind = file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'file';
    const { data, error } = await supabase().from('media').insert({ id, owner_id: owner, name: file.name, path, url, kind, size: file.size }).select().single();
    if (error) fail(error);
    return { id: data.id, name: data.name, url: data.url, kind: data.kind, size: data.size, createdAt: data.created_at };
  },
  async deleteMedia(id) {
    const { data } = await supabase().from('media').select('path').eq('id', id).single();
    if (data?.path) await supabase().storage.from('media').remove([data.path]);
    await supabase().from('media').delete().eq('id', id);
  },
  async renameMedia(id, name) {
    const clean = name.trim().slice(0, 160);
    if (!clean) throw new RepoError('Give the file a name.', 'validation');
    const { data, error } = await supabase().from('media').update({ name: clean }).eq('id', id).select().single();
    if (error) fail(error);
    return { id: data.id, name: data.name, url: data.url, kind: data.kind, size: data.size, createdAt: data.created_at };
  },
  async listComponents() {
    const { data } = await supabase().from('components').select('*').order('created_at', { ascending: false });
    return (data ?? []).map((r: any) => ({ id: r.id, name: r.name, block: r.block, createdAt: r.created_at }));
  },
  async saveComponent(name, block) {
    const owner = await uidOrThrow();
    const { data, error } = await supabase().from('components').insert({ id: uid('cmp'), owner_id: owner, name, block }).select().single();
    if (error) fail(error);
    return { id: data.id, name: data.name, block: data.block, createdAt: data.created_at };
  },
  async deleteComponent(id) { await supabase().from('components').delete().eq('id', id); },

  async submitForm(siteId, form, data) { await api('/api/forms/submit', { siteId, form, data }); },
  async listSubmissions(siteId) {
    let q = supabase().from('form_submissions').select('*').order('created_at', { ascending: false }).limit(500);
    if (siteId) q = q.eq('site_id', siteId);
    const { data, error } = await q;
    if (error) fail(error);
    return (data ?? []).map((r: any) => ({ id: r.id, siteId: r.site_id, form: r.form, data: r.data, createdAt: r.created_at }));
  },
  async track(siteId, path, entry) { fetch('/api/analytics/track', { method: 'POST', body: JSON.stringify({ siteId, path, ...(entry ? { ref: entry.referrer ?? '', utm: entry.utm ?? '', first: true } : {}) }), keepalive: true }).catch(() => {}); },
  async getAnalytics(siteId) { return api<AnalyticsSummary>(`/api/analytics/summary?siteId=${encodeURIComponent(siteId)}`, undefined, 'GET'); },

  async aiGenerate(prompt) {
    const owner = await uidOrThrow();
    const [res, { SiteSpecSchema, specToSite }] = await Promise.all([api<{ spec: unknown; creditsUsed: number }>('/api/ai/generate', { prompt }), import('@/core/ai-spec')]);
    const parsed = SiteSpecSchema.safeParse(res.spec);
    if (!parsed.success) throw new RepoError('The AI returned an invalid site. Please try again.', 'unknown');
    return { result: specToSite(parsed.data, owner), engine: 'claude', creditsUsed: res.creditsUsed };
  },
  async aiEdit(req) {
    const [res, { EditResultSchema }] = await Promise.all([api<{ result: unknown; creditsUsed: number }>('/api/ai/edit', req), import('@/core/ops')]);
    const parsed = EditResultSchema.safeParse(res.result);
    if (!parsed.success) throw new RepoError('The AI returned an invalid change set. Nothing was modified.', 'unknown');
    return { result: parsed.data, engine: 'claude', creditsUsed: res.creditsUsed };
  },
  async aiStrategy(prompt) {
    const r = await api<{ brief: any; plan: any; ticket: string }>('/api/ai/generate', { stage: 'strategy', prompt });
    return { engine: 'claude', brief: r.brief, plan: r.plan, ticket: r.ticket };
  },
  async aiPage(req) { return api<{ blocks: any[] }>('/api/ai/generate', { stage: 'page', ...req }); },
  async aiTranslate(req) {
    const res = await api<{ result: Record<string, string>; creditsUsed: number }>('/api/ai/translate', req);
    return { result: res.result, engine: 'claude', creditsUsed: res.creditsUsed };
  },

  async startCheckout(plan, provider, term = 'month', welcome = false) {
    return api(`/api/billing/${provider}/checkout`, { plan, interval: term, ...(provider === 'payfast' ? { welcome } : {}) });
  },
  async adminStats() { return api('/api/admin/stats', undefined, 'GET'); },
  async openBillingPortal() { return api('/api/billing/stripe/portal', {}); },
  async getSubscription() {
    const owner = await uidOrThrow();
    const { data } = await supabase().from('subscriptions').select('provider, plan, status, current_period_end, term, auto_renew, renew_amount, updated_at').eq('user_id', owner).order('updated_at', { ascending: false }).limit(1).maybeSingle();
    return data ? { provider: data.provider, plan: data.plan, status: String(data.status ?? ''), renewsAt: data.current_period_end ?? undefined, term: data.term ?? undefined, autoRenew: data.auto_renew ?? undefined, renewAmount: data.renew_amount != null ? Number(data.renew_amount) : undefined } : null;
  },
  async getWelcome() { return api('/api/billing/welcome', undefined, 'GET'); },
  async claimWelcome() { return api('/api/billing/welcome', {}); },
  async setPremiumSite(siteId, opts = {}) { return api('/api/sites/premium', { siteId, ...opts }); },
  async setAutoRenew(on) { return api('/api/billing/auto-renew', { on }); },

  async listRecords(siteId, kind) {
    if (kind === 'member') {
      const { data, error } = await supabase().rpc('list_site_members', { p_site: siteId });
      if (error) fail(error);
      return (data ?? []).map((r: any) => ({ id: r.id, siteId, kind, data: { email: r.email, name: r.name, progress: r.progress ?? {} }, createdAt: r.created_at, updatedAt: r.created_at }));
    }
    const { data, error } = await supabase().from('biz_records').select('*').eq('site_id', siteId).eq('kind', kind).order('created_at', { ascending: false }).limit(2000);
    if (error) fail(error);
    return (data ?? []).map((r: any) => ({ id: r.id, siteId: r.site_id, kind: r.kind, data: r.data, createdAt: r.created_at, updatedAt: r.updated_at }));
  },
  async saveRecord(siteId, kind, data, id) {
    const row = { id: id ?? uid(kind.slice(0, 3)), site_id: siteId, kind, data, updated_at: new Date().toISOString() };
    const { data: r, error } = await supabase().from('biz_records').upsert(row).select().single();
    if (error) fail(error);
    return { id: r.id, siteId: r.site_id, kind: r.kind, data: r.data, createdAt: r.created_at, updatedAt: r.updated_at };
  },
  async deleteRecord(_siteId, id) {
    const { error } = await supabase().from('biz_records').delete().eq('id', id);
    if (error) fail(error);
  },
  async bizOp(siteId, op, payload) { return api('/api/biz', { siteId, op, payload: payload ?? {} }); },
  async apiRequest(method, path, key, body) {
    const res = await fetch('/api/v1' + (path.startsWith('/') ? path : '/' + path), { method, headers: { authorization: `Bearer ${key.trim()}`, ...(body !== undefined ? { 'content-type': 'application/json' } : {}) }, body: body !== undefined ? JSON.stringify(body) : undefined });
    return { status: res.status, body: await res.json().catch(() => ({ error: 'Invalid JSON response' })) };
  },
  async siteAction(siteId, action, payload) {
    if (action === 'demo_pay') throw new RepoError('Demo payments are not available on live sites.', 'validation');
    return api('/api/site/action', { siteId, action, payload });
  },
  // ---------- templates ----------
  async listTemplates(o) { const [{ listSummaries }, recs] = await Promise.all([templatesLib(), templateRecords()]); return listSummaries(recs, !!o?.includeDrafts); },
  async getTemplate(id, o) { const [{ findTemplate }, recs] = await Promise.all([templatesLib(), templateRecords()]); return findTemplate(recs, id, !!o?.includeDrafts); },
  async useTemplate(id, o = {}) {
    const [{ findTemplate }, { instantiateTemplate }, recs] = await Promise.all([templatesLib(), templatesCore(), templateRecords()]);
    const t = findTemplate(recs, id, true);
    if (!t) throw new RepoError('That template is no longer available.', 'not_found');
    const owner = await uidOrThrow();
    const created = await supabaseRepo.createSite(instantiateTemplate(t, { ...o, ownerId: owner }));
    supabase().rpc('use_template', { tid: id }).then(() => {}, () => {});
    return created;
  },
  async saveTemplate(t) { return (await api<{ template: TemplateDef }>('/api/templates', { template: t })).template; },
  async deleteTemplate(id) { await api('/api/templates', { id }, 'DELETE'); },
  async restoreTemplate(id) { await api('/api/templates', { id, restore: true }, 'PATCH'); },
  async listTeam() {
    const { data, error } = await supabase().from('team_members').select('*').order('invited_at');
    if (error) fail(error);
    const me = (await supabase().auth.getUser()).data.user?.id;
    return (data ?? []).filter((r: any) => r.owner_id === me).map((r: any) => ({ id: r.id, email: r.email, role: r.role, status: r.status, invitedAt: r.invited_at }));
  },
  async inviteTeam(email, role) {
    const owner = await uidOrThrow();
    const row = { id: uid('tm'), owner_id: owner, email: email.trim().toLowerCase(), role };
    const { data, error } = await supabase().from('team_members').insert(row).select().single();
    if (error) fail(error.code === '23505' ? { message: 'That person is already on your team.' } : /collaborator/i.test(error.message) ? { message: error.message.replace(/^.*?(Your|Collaborators)/, '$1') } : error);
    return { id: data.id, email: data.email, role: data.role, status: data.status, invitedAt: data.invited_at };
  },
  async updateTeam(id, role) { const { error } = await supabase().from('team_members').update({ role }).eq('id', id); if (error) fail(error); },
  async removeTeam(id) { const { error } = await supabase().from('team_members').delete().eq('id', id); if (error) fail(error); },
};

function mapDomain(d: any) {
  const row = Array.isArray(d) ? d[0] : d;
  return row ? { domain: row.domain, status: row.status, verificationToken: row.verification_token, sslStatus: row.ssl_status, checkedAt: row.checked_at ?? undefined, purchased: !!row.purchased } : undefined;
}
