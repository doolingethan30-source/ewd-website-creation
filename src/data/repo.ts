import type { DomainOrder, DomainResult, Registrant } from '@/core/domain-shop';
import type { BillingTerm, WelcomeState } from '@/core/plans';
import type { RecordCheck } from '@/core/domains';
import type { EditResult } from '@/core/ops';
import type { BizRecord, RecordKind, TeamMember } from '@/core/biz/types';
import type { Brief } from '@/core/gen/brief';
import type { Plan } from '@/core/gen/plan';
import type { AIBlock } from '@/core/gen/compose';
import type { PublicAction } from '@/core/biz/engine';
import type { TemplateDef, TemplateSummary } from '@/core/templates';
import type { AdminStats } from '@/core/admin';
import type { UsageSummary, AnalyticsSummary, Block, FormSubmission, MediaAsset, PlanId, ReusableComponent, Site, SiteVersion, UserProfile } from '@/core/types';

export class RepoError extends Error {
  constructor(message: string, public code: 'auth' | 'limit' | 'not_found' | 'validation' | 'network' | 'config' | 'signup' | 'confirm' | 'unknown' = 'unknown') {
    super(message);
    // Account-only actions open the friendly sign-up sheet wherever they happen.
    if (code === 'signup' && typeof window !== 'undefined') setTimeout(() => window.dispatchEvent(new CustomEvent('ewd:signup-required', { detail: message })), 0);
  }
}

export interface AIEditRequest { site: Site; pageId: string; instruction: string; selectedBlockId?: string | null }
export interface AIOutcome<T> { result: T; engine: 'claude' | 'demo'; creditsUsed: number }

export interface Repo {
  mode: 'demo' | 'supabase';

  // Auth & account
  getUser(): Promise<UserProfile | null>;
  /** Start (or resume) a guest session so visitors can build without an account. */
  ensureGuest(): Promise<UserProfile>;
  /** Social sign-in providers available in this environment. */
  socialProviders(): ('google' | 'github' | 'facebook' | 'apple')[];
  signInWithProvider(provider: 'google' | 'github' | 'facebook' | 'apple'): Promise<void>;
  /** Permanently delete the guest project (only on explicit request). */
  discardGuest(): Promise<void>;
  getUsage(): Promise<UsageSummary>;
  /** Owner dashboard (administrators only). */
  adminStats(): Promise<AdminStats>;
  signUp(email: string, password: string, fullName: string): Promise<UserProfile>;
  signIn(email: string, password: string): Promise<UserProfile>;
  signInDemo?(): Promise<UserProfile>;
  resetPassword(email: string): Promise<void>;
  /** Sends the sign-up confirmation email again (live mode only). */
  resendConfirmation?(email: string): Promise<void>;
  signOut(): Promise<void>;
  updateProfile(patch: Partial<Pick<UserProfile, 'fullName'>>): Promise<UserProfile>;
  deleteAccount(): Promise<void>;

  // Sites
  listSites(): Promise<Site[]>;
  getSite(id: string): Promise<Site | null>;
  createSite(site: Site): Promise<Site>;
  saveSite(site: Site): Promise<Site>;
  deleteSite(id: string): Promise<void>;
  duplicateSite(id: string): Promise<Site>;
  isSlugAvailable(slug: string, exceptSiteId?: string): Promise<boolean>;

  // Versions
  listVersions(siteId: string): Promise<SiteVersion[]>;
  createVersion(site: Site, label: string, kind: SiteVersion['kind']): Promise<SiteVersion>;

  // Publishing & domains
  publishSite(site: Site): Promise<Site>;
  unpublishSite(siteId: string): Promise<Site>;
  getPublishedBySlug(slug: string): Promise<Site | null>;
  connectDomain(siteId: string, domain: string): Promise<Site>;
  /** Who runs the domain's DNS (for provider-specific steps). providerId null = unknown; registered false = no such domain found. */
  lookupDomain(domain: string): Promise<{ domain: string; registered: boolean | null; nameservers: string[]; providerId: string | null }>;
  verifyDomain(siteId: string, opts?: { simulate?: boolean }): Promise<{ site: Site; message: string; checks?: RecordCheck[]; aaaa?: string[] }>;
  removeDomain(siteId: string): Promise<Site>;
  /** Buy a domain inside EWD (Domains.co.za). Search checks the name and a few alternatives at the registry. */
  searchDomains(name: string): Promise<{ query: string; results: DomainResult[] }>;
  /** Live: returns the PayFast form. Demo: buys and connects at once and returns the site. */
  buyDomain(siteId: string, domain: string, registrant: Registrant): Promise<{ form?: { action: string; fields: Record<string, string> }; site?: Site }>;
  listDomainOrders(): Promise<DomainOrder[]>;
  setDomainAutoRenew(id: string, on: boolean): Promise<void>;

  // Media & components
  listMedia(): Promise<MediaAsset[]>;
  uploadMedia(file: File): Promise<MediaAsset>;
  deleteMedia(id: string): Promise<void>;
  /** Rename a file in the library (a folder is a `Folder/` prefix on the name). The URL never changes, so sites using it keep working. */
  renameMedia(id: string, name: string): Promise<MediaAsset>;
  listComponents(): Promise<ReusableComponent[]>;
  saveComponent(name: string, block: Block): Promise<ReusableComponent>;
  deleteComponent(id: string): Promise<void>;

  // Forms & analytics
  submitForm(siteId: string, form: string, data: Record<string, string>): Promise<void>;
  listSubmissions(siteId?: string): Promise<FormSubmission[]>;
  track(siteId: string, path: string, entry?: { referrer?: string; utm?: string }): Promise<void>;
  getAnalytics(siteId: string): Promise<AnalyticsSummary>;

  // AI
  aiGenerate(prompt: string): Promise<AIOutcome<Site>>;
  /** Generation stage 1 (charges credits once). Returns the AI brief + plan, or engine "local" when Claude isn't available. */
  aiStrategy(prompt: string): Promise<{ engine: 'claude'; brief: Brief; plan: Plan; ticket: string } | { engine: 'local' }>;
  /** Generation stage 2: Claude writes one page (no extra credits — covered by the ticket). */
  aiPage(req: { ticket: string; brief: Brief; plan: Plan; pageIndex: number }): Promise<{ blocks: AIBlock[] }>;
  aiEdit(req: AIEditRequest): Promise<AIOutcome<EditResult>>;
  /** Translate site text with Claude (server only). */
  aiTranslate(req: { siteName: string; from: string; to: string; items: { key: string; text: string }[] }): Promise<AIOutcome<Record<string, string>>>;

  // Billing
  /** Start paying for a plan. `welcome` asks for the new-account offer (the server decides if it applies). */
  startCheckout(plan: PlanId, provider: 'stripe' | 'payfast' | 'paystack', term?: BillingTerm, welcome?: boolean): Promise<{ redirectUrl?: string; form?: { action: string; fields: Record<string, string> }; upgraded?: boolean }>;
  openBillingPortal(): Promise<{ redirectUrl?: string; message?: string }>;
  /** The signed-in user's current subscription record (read-only, from the payment provider's notifications). */
  getSubscription(): Promise<{ provider: 'stripe' | 'payfast' | 'paystack'; plan: PlanId; status: string; renewsAt?: string; term?: BillingTerm; autoRenew?: boolean; renewAmount?: number } | null>;
  /** Welcome offer (50% off the first payment for new accounts, 48 hours). */
  getWelcome(): Promise<WelcomeState>;
  claimWelcome(): Promise<WelcomeState>;
  /** Choose which website gets the paid plan; `replace` names the premium website that gives it up when all slots are used. */
  setPremiumSite(siteId: string, opts?: { replace?: string; moveDomain?: boolean }): Promise<{ premiumSites: string[]; movedDomain?: string | null }>;
  /** Turn auto-renew on or off for the current plan. */
  setAutoRenew(on: boolean): Promise<{ autoRenew: boolean; endsAt?: string }>;

  // Business records (owner / team, scoped per site)
  listRecords<T = any>(siteId: string, kind: RecordKind): Promise<BizRecord<T>[]>;
  saveRecord<T = any>(siteId: string, kind: RecordKind, data: T, id?: string): Promise<BizRecord<T>>;
  deleteRecord(siteId: string, id: string): Promise<void>;
  /** Owner-side operations that need the engine, messaging or payments on the server. */
  bizOp(siteId: string, op: BizOp, payload?: any): Promise<any>;

  // Public, visitor-facing actions on a published site
  siteAction<T = any>(siteId: string, action: PublicAction | 'demo_pay', payload: any): Promise<T>;

  // Template library (browsing and using templates works for guests too)
  listTemplates(opts?: { includeDrafts?: boolean }): Promise<TemplateSummary[]>;
  getTemplate(id: string, opts?: { includeDrafts?: boolean }): Promise<TemplateDef | null>;
  /** Create a new editable website from a template. The template itself is never changed. */
  useTemplate(id: string, o?: { name?: string; location?: string; description?: string }): Promise<Site>;
  // Template management (administrators only)
  saveTemplate(t: TemplateDef): Promise<TemplateDef>;
  /** Custom templates are deleted; built-ins are hidden (restore with restoreTemplate). */
  deleteTemplate(id: string): Promise<void>;
  restoreTemplate(id: string): Promise<void>;

  // Team
  listTeam(): Promise<TeamMember[]>;
  inviteTeam(email: string, role: TeamMember['role']): Promise<TeamMember>;
  updateTeam(id: string, role: TeamMember['role']): Promise<void>;
  removeTeam(id: string): Promise<void>;
  /** Call the REST API v1 with an API key (demo: runs the same handler in the browser). */
  apiRequest(method: 'GET' | 'POST' | 'PATCH', path: string, key: string, body?: unknown): Promise<{ status: number; body: any }>;
}

export type BizOp = 'process_due' | 'mark_order_paid' | 'remind_cart' | 'send_campaign' | 'send_message' | 'confirm_booking' | 'send_invoice'
  | 'moderate_review' | 'kitchen_status' | 'notify_waitlist' | 'dev_list' | 'create_api_key' | 'revoke_api_key' | 'save_webhook' | 'delete_webhook' | 'test_webhook' | 'webhook_secret' | 'set_webhook_active'
  | 'payments_get' | 'payments_save' | 'payments_disconnect' | 'paylink_create' | 'paylink_cancel';
