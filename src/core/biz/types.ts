/** Business-layer types. Public config lives in the site document; private records live in the biz record store. */

// ---------- Public config (in site document) ----------
export interface ProductVariant { id: string; name: string; price: number; stock: number | null; sku?: string }

export interface ShippingMethod { id: string; name: string; kind: 'delivery' | 'collection'; price: number; freeOver?: number; eta?: string }

export interface CommerceSettings {
  currency: string;
  taxRate: number; // e.g. 15 (VAT %)
  pricesIncludeTax: boolean;
  categories: string[];
  shipping: ShippingMethod[];
  checkoutNote: string;
  abandonedCartHours: number;
  loyaltyPointsPerCurrency: number; // points earned per 1 unit spent
  /** Restaurant-style ordering window. null = orders accepted any time. */
  orderingHours: WorkingHours | null;
  /** Restaurant kitchen workflow for paid orders. */
  kitchen: boolean;
  reviewsRequireApproval: boolean;
}

export interface WorkingHours { [day: number]: [string, string] | null } // 0=Sun … 6=Sat, "09:00"

export interface StaffMember { id: string; name: string; role: string; photo: string; bio: string; hours: WorkingHours }

export interface BookingService {
  id: string;
  name: string;
  description: string;
  kind: 'appointment' | 'class' | 'table' | 'room';
  duration: number; // minutes (appointment/class/table)
  price: number;
  deposit: number; // amount payable online
  capacity: number; // seats per slot (class/table) or units (room)
  staffIds: string[];
  schedule: { day: number; time: string }[]; // fixed sessions for classes
  bufferMinutes: number;
  active: boolean;
}

export interface BookingSettings {
  services: BookingService[];
  staff: StaffMember[];
  hours: WorkingHours; // default business hours
  slotStep: number; // minutes
  leadTimeHours: number;
  cancelHours: number;
  daysAhead: number;
  requireConfirmation: boolean;
  smsReminders: boolean;
}

export interface TicketType { id: string; name: string; price: number; quantity: number }
export interface SiteEvent {
  id: string; title: string; description: string; start: string; end: string; venue: string; image: string;
  tickets: TicketType[]; rsvpOnly: boolean; status: 'draft' | 'published';
  waitlist?: boolean; online?: boolean; onlineUrl?: string;
}

export interface CollectionField { key: string; label: string; type: 'text' | 'longtext' | 'number' | 'image' | 'select' | 'url' | 'date' | 'boolean'; options?: string[] }
export interface CollectionItem { id: string; slug: string; data: Record<string, any>; status: 'draft' | 'published' }
export interface ContentCollection { id: string; name: string; slug: string; fields: CollectionField[]; items: CollectionItem[] }
export interface Author { id: string; name: string; bio: string; avatar: string }

export interface Lesson { id: string; title: string; content: string; videoUrl: string; minutes: number }
export interface Course { id: string; title: string; description: string; image: string; price: number; lessons: Lesson[]; status: 'draft' | 'published' }

export interface GlobalStyles {
  headingScale: number; // 0.85 – 1.25
  bodyScale: number;
  sectionSpacing: number; // multiplier
  buttonStyle: 'solid' | 'outline' | 'pill' | 'sharp';
  animations: boolean;
  customCss: string;
  customJs: string;
}

// ---------- Growth & platform config (public, in site document) ----------
export type ModuleId = 'store' | 'bookings' | 'events' | 'crm' | 'marketing' | 'content' | 'learning' | 'restaurant' | 'reviews' | 'popups' | 'seo' | 'multilingual' | 'apps' | 'developers' | 'aichat';

export interface InstalledApp { enabled: boolean; installedAt: string; config: Record<string, string> }

export interface Redirect { id: string; from: string; to: string; code: 301 | 302 }
export interface SiteSEO {
  titleTemplate: string; // e.g. "%s | Carrington"
  defaultDescription: string;
  defaultOgImage: string;
  indexing: boolean; // false = whole site noindex
  robotsExtra: string; // extra robots.txt lines (Disallow: /private)
  redirects: Redirect[];
  business: { type: string; phone: string; email: string; street: string; city: string; region: string; postalCode: string; country: string; priceRange: string; latitude?: string; longitude?: string };
  social: { twitter: string; facebook: string; instagram: string; linkedin: string };
}

export type PopupTrigger = 'load' | 'delay' | 'scroll' | 'exit';
export interface Popup {
  id: string; name: string; active: boolean;
  trigger: PopupTrigger; delaySeconds: number; scrollPercent: number;
  pages: string[]; // page paths; empty = all pages
  frequency: 'session' | 'once' | 'always' | 'days';
  frequencyDays: number;
  layout: 'center' | 'bottom' | 'side';
  heading: string; body: string; image: string;
  action: 'link' | 'newsletter' | 'coupon' | 'none';
  buttonLabel: string; buttonHref: string; coupon: string; tag: string;
  successMessage: string;
  devices: 'all' | 'desktop' | 'mobile';
}

export interface I18nSettings {
  languages: string[]; // additional languages (default language is site.settings.language)
  showSwitcher: boolean;
  /** lang → key → translated text. Keys: "b:{blockId}:{propPath}", "p:{pageId}:title|seoTitle|seoDescription", "post:{postId}:title|excerpt|content". */
  translations: Record<string, Record<string, string>>;
}

export interface ModifierOption { id: string; name: string; price: number }
export interface ModifierGroup { id: string; name: string; required: boolean; multiple: boolean; options: ModifierOption[] }

export interface PublicReview { id: string; productId: string; name: string; rating: number; title: string; body: string; date: string; reply?: string; verified: boolean }

export interface SiteBusiness {
  commerce: CommerceSettings;
  bookings: BookingSettings;
  events: SiteEvent[];
  cms: { collections: ContentCollection[]; authors: Author[]; postCategories: string[] };
  courses: Course[];
  members: { enabled: boolean; allowSignup: boolean; welcome: string };
  globalStyles: GlobalStyles;
  modules: Partial<Record<ModuleId, boolean>>;
  apps: Record<string, InstalledApp>;
  seo: SiteSEO;
  popups: Popup[];
  i18n: I18nSettings;
  reviews: PublicReview[]; // approved reviews only
  /** AI chat assistant on the live site (Pro and Business). */
  chat: ChatSettings;
}

/** An answer the owner taught the assistant. Public: it is shown to visitors. */
export interface ChatAnswer { id: string; question: string; answer: string }
export interface ChatSettings {
  tone: 'friendly' | 'professional' | 'short';
  /** Shown under "Hi there." on the welcome screen. */
  welcome: string;
  /** WhatsApp number visitors can switch to (digits, international format). Empty = none. */
  whatsapp: string;
  /** Offer table/appointment booking in the chat (needs at least one bookable service). */
  bookings: boolean;
  /** Offer to take the visitor's details when it can't help. */
  leads: boolean;
  answers: ChatAnswer[];
}

// ---------- Private records ----------
export type RecordKind =
  | 'contact' | 'order' | 'coupon' | 'giftcard' | 'cart' | 'booking' | 'rsvp' | 'deal' | 'invoice' | 'activity'
  | 'campaign' | 'automation' | 'job' | 'outbox' | 'member' | 'download' | 'progress'
  | 'review' | 'waitlist' | 'apikey' | 'webhook' | 'delivery' | 'paycfg' | 'paylink' | 'chat';

/** One visitor conversation with the site's AI assistant. Written only by the server. */
export interface ChatMessage { role: 'visitor' | 'assistant'; text: string; at: string; action?: string }
export interface ChatConversation {
  token: string; // visitor's access key for continuing the conversation
  messages: ChatMessage[];
  page: string;
  startedAt: string;
  lastAt: string;
  /** The assistant could not answer something (owner can teach it). */
  unanswered: string[];
  lead?: { name: string; contact: string; note: string; contactId?: string; at: string };
  booking?: { id: string; service: string; start: string; name: string; at: string };
  credits: number;
}

/** A payment request the owner sends (usually on WhatsApp); the customer pays it on the website with PayFast. */
export interface PayLink {
  code: string;            // public, unguessable code used in the URL: /pay/{code}
  description: string;     // shown to the customer
  amount: number;
  currency: string;
  customerName: string;
  customerPhone: string;
  status: 'open' | 'paid' | 'cancelled';
  expiresAt: string | null;
  openedAt?: string;
  paidAt?: string;
  provider?: string;
  ref?: string;
  payerEmail?: string;
}

export interface BizRecord<T = any> { id: string; siteId: string; kind: RecordKind; data: T; createdAt: string; updatedAt: string }

export interface Contact {
  name: string; email: string; phone: string; tags: string[]; source: string; notes: string;
  points: number; totalSpent: number; orders: number; lastSeen: string; marketingOptIn: boolean; company?: string;
}

export interface OrderItem { productId: string; variantId?: string; name: string; price: number; qty: number; type: 'physical' | 'digital' | 'subscription'; modifiers?: { group: string; option: string; price: number }[] }
export interface Order {
  number: number; contactId: string; name: string; email: string; phone: string;
  items: OrderItem[]; subtotal: number; discount: number; giftCard: number; shipping: number; tax: number; total: number; currency: string;
  couponCode?: string; giftCardCode?: string; shippingMethod?: string; address?: string;
  status: 'pending' | 'paid' | 'fulfilled' | 'cancelled' | 'refunded';
  payment: { provider: 'stripe' | 'payfast' | 'manual' | 'demo' | 'none'; ref?: string };
  downloads: { name: string; url: string }[];
  notes: string; accessToken: string;
  kitchen?: 'new' | 'preparing' | 'ready' | 'completed';
}

export interface Coupon { code: string; type: 'percent' | 'fixed' | 'free_shipping'; value: number; minSpend: number; usageLimit: number; used: number; expiresAt: string; active: boolean }
export interface GiftCard { code: string; initial: number; balance: number; recipient: string; active: boolean }
export interface Cart { email: string; name: string; items: OrderItem[]; total: number; recoveredOrderId?: string; remindedAt?: string; token: string }

export interface Booking {
  serviceId: string; serviceName: string; staffId?: string; staffName?: string; start: string; end: string; // local "YYYY-MM-DDTHH:mm"
  seats: number; contactId: string; name: string; email: string; phone: string; notes: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show';
  price: number; deposit: number; paid: number; token: string; remindedAt?: string;
}

export interface Rsvp { eventId: string; eventTitle: string; ticketTypeId: string; ticketName: string; qty: number; name: string; email: string; contactId: string; code: string; status: 'reserved' | 'paid' | 'checked_in' | 'cancelled'; amount: number }

export interface Deal { title: string; contactId: string; value: number; stage: 'lead' | 'qualified' | 'proposal' | 'won' | 'lost'; notes: string }

export interface InvoiceLine { id: string; description: string; qty: number; price: number }
export interface Invoice {
  type: 'invoice' | 'quote'; number: string; contactId: string; clientName: string; clientEmail: string; items: InvoiceLine[];
  taxRate: number; status: 'draft' | 'sent' | 'paid' | 'overdue' | 'accepted' | 'declined';
  issueDate: string; dueDate: string; notes: string; payments: { amount: number; date: string; method: string }[];
}

export interface Activity { contactId: string; type: string; text: string; ref?: string }

export interface Campaign { name: string; subject: string; body: string; audienceTag: string; status: 'draft' | 'sent'; sentAt?: string; recipients: number }

export type AutomationTrigger = 'review_submitted' | 'contact_created' | 'form_submitted' | 'order_paid' | 'cart_abandoned' | 'booking_created' | 'rsvp_created' | 'tag_added' | 'member_joined';
export type AutomationStep =
  | { type: 'wait'; hours: number }
  | { type: 'email'; subject: string; body: string }
  | { type: 'sms'; body: string }
  | { type: 'tag'; tag: string }
  | { type: 'deal'; title: string; value: number }
  | { type: 'points'; amount: number }
  | { type: 'notify'; text: string };
export interface Automation { name: string; trigger: AutomationTrigger; tagFilter: string; steps: AutomationStep[]; active: boolean; runs: number }
export interface Job { automationId: string; contactId: string; step: number; runAt: string; context: Record<string, string> }

export interface OutboxMessage { channel: 'email' | 'sms'; to: string; subject: string; body: string; status: 'sent' | 'demo' | 'failed' | 'not_configured'; error?: string; source: string }

export interface Member { email: string; name: string; hash: string; salt: string; contactId: string; progress: Record<string, string> }
export interface Download { productId: string; name: string; url: string }

export interface TeamMember { id: string; email: string; role: 'admin' | 'editor' | 'staff' | 'viewer'; status: 'invited' | 'active'; invitedAt: string }

export const ROLE_PERMS: Record<TeamMember['role'], string[]> = {
  admin: ['sites', 'editor', 'store', 'bookings', 'crm', 'marketing', 'billing', 'team'],
  editor: ['sites', 'editor', 'store', 'bookings', 'crm', 'marketing'],
  staff: ['bookings', 'crm', 'store'],
  viewer: [],
};

export interface ReviewRecord { productId: string; productName: string; name: string; email: string; rating: number; title: string; body: string; status: 'pending' | 'approved' | 'rejected'; verified: boolean; reply?: string; contactId?: string }
export interface WaitlistEntry { eventId: string; eventTitle: string; ticketTypeId: string; name: string; email: string; qty: number; status: 'waiting' | 'notified' | 'converted' }

// ---------- Developer platform (private records) ----------
export type ApiScope = 'read:content' | 'read:products' | 'write:products' | 'read:orders' | 'read:contacts' | 'write:contacts' | 'read:bookings';
export interface ApiKey { name: string; prefix: string; hash: string; scopes: ApiScope[]; lastUsedAt?: string; revoked: boolean }
export type WebhookEvent = 'order.created' | 'order.paid' | 'booking.created' | 'rsvp.created' | 'contact.created' | 'form.submitted' | 'review.submitted' | 'member.joined';
export interface Webhook { url: string; events: WebhookEvent[]; secret: string; format: 'json' | 'slack'; active: boolean; description: string }
export interface WebhookDelivery { webhookId: string; event: WebhookEvent; url: string; status: number | 'demo' | 'error'; ok: boolean; error?: string; payload: string; durationMs: number }
