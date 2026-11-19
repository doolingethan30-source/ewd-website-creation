/**
 * EWD App Marketplace — integrations a site owner can install, configure and remove.
 *
 * Every integration here is real: script integrations load the vendor's official tag on the
 * published site, verification integrations emit the vendor's meta tag in the server-rendered
 * HTML, and automation integrations deliver signed webhooks from the server. Config values are
 * validated against strict patterns and only ever inserted into fixed templates, so an
 * installed app can never inject arbitrary markup.
 */
import type { InstalledApp, WebhookEvent } from './biz/types';
import type { PlanId } from './types';

export type AppCategory = 'Analytics' | 'Marketing' | 'Communication' | 'SEO' | 'Automation' | 'Payments';

export interface AppField { key: string; label: string; placeholder: string; pattern: RegExp; help: string; optional?: boolean }

export interface AppDef {
  id: string;
  name: string;
  vendor: string;
  category: AppCategory;
  description: string;
  minPlan: PlanId;
  price: string; // shown in the marketplace
  kind: 'script' | 'meta' | 'webhook' | 'builtin';
  fields: AppField[];
  permissions: string[];
  /** Events forwarded to webhook apps. */
  events?: WebhookEvent[];
  format?: 'json' | 'slack';
  color: string; // tile colour
  initials: string;
  docs: string;
}

const ALL_EVENTS: WebhookEvent[] = ['order.created', 'order.paid', 'booking.created', 'rsvp.created', 'contact.created', 'form.submitted', 'review.submitted', 'member.joined'];
const httpsUrl = /^https:\/\/[^\s"'<>]{8,500}$/;

export const APPS: AppDef[] = [
  { id: 'ga4', name: 'Google Analytics 4', vendor: 'Google', category: 'Analytics', kind: 'script', minPlan: 'free', price: 'Free',
    description: 'Send page views and conversions to your Google Analytics property.',
    fields: [{ key: 'measurementId', label: 'Measurement ID', placeholder: 'G-XXXXXXXXXX', pattern: /^G-[A-Z0-9]{4,12}$/, help: 'Admin → Data streams → your web stream.' }],
    permissions: ['Adds the Google tag to every page of your published site', 'Visitors’ page views are sent to Google'], color: '#E37400', initials: 'GA', docs: 'https://support.google.com/analytics/answer/9539598' },
  { id: 'gtm', name: 'Google Tag Manager', vendor: 'Google', category: 'Analytics', kind: 'script', minPlan: 'starter', price: 'Free · Starter plan',
    description: 'Manage all your marketing tags from one Google Tag Manager container.',
    fields: [{ key: 'containerId', label: 'Container ID', placeholder: 'GTM-XXXXXXX', pattern: /^GTM-[A-Z0-9]{4,10}$/, help: 'Shown at the top of your GTM workspace.' }],
    permissions: ['Loads your GTM container on every page', 'Tags you publish in GTM run on your site'], color: '#246FDB', initials: 'GTM', docs: 'https://support.google.com/tagmanager/answer/6103696' },
  { id: 'clarity', name: 'Microsoft Clarity', vendor: 'Microsoft', category: 'Analytics', kind: 'script', minPlan: 'free', price: 'Free',
    description: 'Free heatmaps and session recordings to see how visitors use your site.',
    fields: [{ key: 'projectId', label: 'Project ID', placeholder: 'abcd1234ef', pattern: /^[a-z0-9]{6,16}$/, help: 'Settings → Overview in Clarity.' }],
    permissions: ['Loads the Clarity tag', 'Records anonymised visitor sessions'], color: '#0078D4', initials: 'MC', docs: 'https://learn.microsoft.com/clarity/setup-and-installation/clarity-setup' },
  { id: 'hotjar', name: 'Hotjar', vendor: 'Hotjar', category: 'Analytics', kind: 'script', minPlan: 'starter', price: 'Free · Starter plan',
    description: 'Heatmaps, recordings and on-site surveys.',
    fields: [{ key: 'siteId', label: 'Site ID', placeholder: '1234567', pattern: /^\d{5,10}$/, help: 'Sites & Organizations in Hotjar.' }],
    permissions: ['Loads the Hotjar tracking code'], color: '#FD3A5C', initials: 'HJ', docs: 'https://help.hotjar.com/hc/en-us/articles/115009336727' },
  { id: 'meta_pixel', name: 'Meta Pixel', vendor: 'Meta', category: 'Marketing', kind: 'script', minPlan: 'free', price: 'Free',
    description: 'Measure Facebook & Instagram ad results and build retargeting audiences. Purchases are tracked automatically.',
    fields: [{ key: 'pixelId', label: 'Pixel ID', placeholder: '123456789012345', pattern: /^\d{10,20}$/, help: 'Events Manager → Data sources.' }],
    permissions: ['Loads the Meta Pixel', 'Sends PageView and Purchase events to Meta'], color: '#0866FF', initials: 'M', docs: 'https://www.facebook.com/business/help/952192354843755' },
  { id: 'tiktok_pixel', name: 'TikTok Pixel', vendor: 'TikTok', category: 'Marketing', kind: 'script', minPlan: 'starter', price: 'Free · Starter plan',
    description: 'Track conversions from TikTok ads.',
    fields: [{ key: 'pixelId', label: 'Pixel ID', placeholder: 'C1ABCDEF2GHIJKLMNOPQ', pattern: /^[A-Z0-9]{16,24}$/, help: 'TikTok Ads Manager → Assets → Events.' }],
    permissions: ['Loads the TikTok Pixel', 'Sends page views to TikTok'], color: '#111111', initials: 'TT', docs: 'https://ads.tiktok.com/help/article/get-started-pixel' },
  { id: 'google_ads', name: 'Google Ads conversion tracking', vendor: 'Google', category: 'Marketing', kind: 'script', minPlan: 'starter', price: 'Free · Starter plan',
    description: 'Report purchases to Google Ads so you can see which campaigns sell.',
    fields: [{ key: 'conversionId', label: 'Conversion ID', placeholder: 'AW-123456789', pattern: /^AW-\d{6,12}$/, help: 'Goals → Conversions → Tag setup.' }, { key: 'purchaseLabel', label: 'Purchase conversion label', placeholder: 'AbC-D_efG-h12_34', pattern: /^[A-Za-z0-9_-]{6,40}$/, help: 'Optional — tracks completed orders.', optional: true }],
    permissions: ['Loads the Google tag', 'Sends purchase conversions to Google Ads'], color: '#34A853', initials: 'Ads', docs: 'https://support.google.com/google-ads/answer/6095821' },
  { id: 'whatsapp', name: 'WhatsApp chat button', vendor: 'WhatsApp', category: 'Communication', kind: 'script', minPlan: 'free', price: 'Free',
    description: 'A floating button that opens a WhatsApp chat with your business.',
    fields: [{ key: 'phone', label: 'WhatsApp number (international)', placeholder: '27821234567', pattern: /^\d{8,15}$/, help: 'Digits only, with country code, no +.' }, { key: 'message', label: 'Pre-filled message', placeholder: 'Hi! I have a question about…', pattern: /^[^<>]{0,200}$/, help: 'Optional.', optional: true }],
    permissions: ['Shows a chat button on every page'], color: '#25D366', initials: 'WA', docs: 'https://faq.whatsapp.com/5913398998672934' },
  { id: 'tawk', name: 'tawk.to live chat', vendor: 'tawk.to', category: 'Communication', kind: 'script', minPlan: 'free', price: 'Free',
    description: 'Free live chat widget — answer visitors from the tawk.to app.',
    fields: [{ key: 'propertyId', label: 'Property ID', placeholder: '64f0c0a1b2c3d4e5f6a7b8c9', pattern: /^[a-f0-9]{24}$/, help: 'Administration → Chat widget → Direct chat link.' }, { key: 'widgetId', label: 'Widget ID', placeholder: '1h9abcd2e', pattern: /^[a-z0-9]{6,12}$/, help: 'The last part of the direct chat link.' }],
    permissions: ['Loads the tawk.to chat widget'], color: '#03A84E', initials: 'tk', docs: 'https://help.tawk.to/article/adding-a-widget-to-your-website' },
  { id: 'search_console', name: 'Google Search Console', vendor: 'Google', category: 'SEO', kind: 'meta', minPlan: 'free', price: 'Free',
    description: 'Verify your site with Google to see search performance and submit your sitemap.',
    fields: [{ key: 'token', label: 'HTML tag verification code', placeholder: 'abc123…', pattern: /^[A-Za-z0-9_-]{20,80}$/, help: 'Use the “HTML tag” method and paste only the content value.' }],
    permissions: ['Adds a google-site-verification meta tag'], color: '#4285F4', initials: 'GSC', docs: 'https://support.google.com/webmasters/answer/9008080' },
  { id: 'bing', name: 'Bing Webmaster Tools', vendor: 'Microsoft', category: 'SEO', kind: 'meta', minPlan: 'free', price: 'Free',
    description: 'Verify your site with Bing (also powers DuckDuckGo and Copilot results).',
    fields: [{ key: 'token', label: 'msvalidate.01 code', placeholder: '0123456789ABCDEF0123456789ABCDEF', pattern: /^[A-F0-9]{32}$/, help: 'Choose the meta tag option.' }],
    permissions: ['Adds an msvalidate.01 meta tag'], color: '#008373', initials: 'B', docs: 'https://www.bing.com/webmasters/help/add-and-verify-site-12184f8b' },
  { id: 'meta_domain', name: 'Meta domain verification', vendor: 'Meta', category: 'SEO', kind: 'meta', minPlan: 'free', price: 'Free',
    description: 'Verify domain ownership in Meta Business Manager (needed for ads and link editing).',
    fields: [{ key: 'token', label: 'Verification code', placeholder: 'abcdefghij1234567890abcdefghij', pattern: /^[a-z0-9]{20,40}$/, help: 'Brand safety → Domains → Meta-tag verification.' }],
    permissions: ['Adds a facebook-domain-verification meta tag'], color: '#0866FF', initials: 'MV', docs: 'https://www.facebook.com/business/help/321167023127050' },
  { id: 'slack', name: 'Slack notifications', vendor: 'Slack', category: 'Automation', kind: 'webhook', minPlan: 'starter', price: 'Free · Starter plan', format: 'slack',
    description: 'Get a Slack message for new orders, bookings, enquiries and reviews.',
    fields: [{ key: 'url', label: 'Incoming webhook URL', placeholder: 'https://hooks.slack.com/services/…', pattern: /^https:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/_-]{20,200}$/, help: 'Create an Incoming Webhook app in your Slack workspace.' }],
    events: ['order.paid', 'booking.created', 'form.submitted', 'review.submitted', 'rsvp.created'],
    permissions: ['Sends order, booking, form and review details to your Slack channel'], color: '#4A154B', initials: 'S', docs: 'https://api.slack.com/messaging/webhooks' },
  { id: 'zapier', name: 'Zapier', vendor: 'Zapier', category: 'Automation', kind: 'webhook', minPlan: 'pro', price: 'Pro plan', format: 'json',
    description: 'Connect EWD to 6,000+ apps with “Webhooks by Zapier” — sheets, CRMs, accounting and more.',
    fields: [{ key: 'url', label: 'Catch Hook URL', placeholder: 'https://hooks.zapier.com/hooks/catch/…', pattern: /^https:\/\/hooks\.zapier\.com\/[A-Za-z0-9/_-]{10,200}$/, help: 'Trigger: Webhooks by Zapier → Catch Hook.' }],
    events: ALL_EVENTS, permissions: ['Sends all business events (orders, bookings, contacts, forms) to Zapier'], color: '#FF4F00', initials: 'Z', docs: 'https://zapier.com/apps/webhook/integrations' },
  { id: 'make', name: 'Make', vendor: 'Make', category: 'Automation', kind: 'webhook', minPlan: 'pro', price: 'Pro plan', format: 'json',
    description: 'Build visual automations in Make (formerly Integromat) from EWD events.',
    fields: [{ key: 'url', label: 'Custom webhook URL', placeholder: 'https://hook.eu1.make.com/…', pattern: /^https:\/\/hook\.[a-z0-9]+\.make\.com\/[A-Za-z0-9]{10,100}$/, help: 'Add a “Webhooks → Custom webhook” module.' }],
    events: ALL_EVENTS, permissions: ['Sends all business events to Make'], color: '#6D00CC', initials: 'Mk', docs: 'https://www.make.com/en/help/tools/webhooks' },
  { id: 'stripe', name: 'Stripe', vendor: 'Stripe', category: 'Payments', kind: 'builtin', minPlan: 'free', price: 'Built in · Stripe fees apply',
    description: 'Card payments for your store, bookings and tickets. Connected by EWD — no setup on your site.', fields: [], permissions: ['Processes checkout payments'], color: '#635BFF', initials: 'S', docs: 'https://stripe.com/pricing' },
  { id: 'payfast', name: 'PayFast', vendor: 'PayFast', category: 'Payments', kind: 'builtin', minPlan: 'free', price: 'Built in · PayFast fees apply',
    description: 'South African payments: cards, Instant EFT, SnapScan and more. Connected by EWD.', fields: [], permissions: ['Processes checkout payments'], color: '#E3263A', initials: 'PF', docs: 'https://payfast.io/fees/' },
];

export const appDef = (id: string) => APPS.find((a) => a.id === id);

export function validateAppConfig(app: AppDef, config: Record<string, string>): { ok: true; config: Record<string, string> } | { ok: false; error: string } {
  const out: Record<string, string> = {};
  for (const f of app.fields) {
    const v = String(config[f.key] ?? '').trim();
    if (!v) { if (f.optional) continue; return { ok: false, error: `${f.label} is required.` }; }
    if (!f.pattern.test(v)) return { ok: false, error: `${f.label} doesn’t look right — expected something like ${f.placeholder}.` };
    out[f.key] = v;
  }
  return { ok: true, config: out };
}

/** Verification meta tags for the server-rendered <head>. */
export function appMetaTags(apps: Record<string, InstalledApp>): Record<string, string> {
  const meta: Record<string, string> = {};
  const get = (id: string) => { const a = apps[id]; const def = appDef(id); if (!a?.enabled || !def) return null; const v = validateAppConfig(def, a.config); return v.ok ? v.config : null; };
  const gsc = get('search_console'); if (gsc) meta['google-site-verification'] = gsc.token;
  const bing = get('bing'); if (bing) meta['msvalidate.01'] = bing.token;
  const fb = get('meta_domain'); if (fb) meta['facebook-domain-verification'] = fb.token;
  return meta;
}

/** Loaders for script apps on the published site. Only validated IDs are interpolated. */
export function installScriptApps(apps: Record<string, InstalledApp>, doc: Document = document): string[] {
  const loaded: string[] = [];
  const w = window as any;
  const add = (id: string, src: string, attrs: Record<string, string> = {}) => {
    if (doc.getElementById(id)) return;
    const s = doc.createElement('script'); s.id = id; s.async = true; s.src = src;
    Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v));
    doc.head.appendChild(s);
  };
  const cfg = (id: string) => { const a = apps[id]; const def = appDef(id); if (!a?.enabled || !def || def.kind !== 'script') return null; const v = validateAppConfig(def, a.config); return v.ok ? v.config : null; };

  const gtagIds = [cfg('ga4')?.measurementId, cfg('google_ads')?.conversionId].filter(Boolean) as string[];
  if (gtagIds.length) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = w.gtag || function () { w.dataLayer.push(arguments); };
    w.gtag('js', new Date());
    gtagIds.forEach((id) => w.gtag('config', id));
    add('ewd-app-gtag', `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gtagIds[0])}`);
    loaded.push(...(cfg('ga4') ? ['ga4'] : []), ...(cfg('google_ads') ? ['google_ads'] : []));
  }
  const gtm = cfg('gtm');
  if (gtm) {
    w.dataLayer = w.dataLayer || []; w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    add('ewd-app-gtm', `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm.containerId)}`); loaded.push('gtm');
  }
  const clarity = cfg('clarity');
  if (clarity) { w.clarity = w.clarity || function () { (w.clarity.q = w.clarity.q || []).push(arguments); }; add('ewd-app-clarity', `https://www.clarity.ms/tag/${encodeURIComponent(clarity.projectId)}`); loaded.push('clarity'); }
  const hj = cfg('hotjar');
  if (hj) { w.hj = w.hj || function () { (w.hj.q = w.hj.q || []).push(arguments); }; w._hjSettings = { hjid: Number(hj.siteId), hjsv: 6 }; add('ewd-app-hotjar', `https://static.hotjar.com/c/hotjar-${hj.siteId}.js?sv=6`); loaded.push('hotjar'); }
  const fb = cfg('meta_pixel');
  if (fb) {
    if (!w.fbq) { const n: any = (w.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }); if (!w._fbq) w._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = []; }
    w.fbq('init', fb.pixelId); w.fbq('track', 'PageView');
    add('ewd-app-fbq', 'https://connect.facebook.net/en_US/fbevents.js'); loaded.push('meta_pixel');
  }
  const tt = cfg('tiktok_pixel');
  if (tt) {
    const q: any[] = []; w.ttq = w.ttq || Object.assign(q, { page: () => q.push(['page']), track: (...a: any[]) => q.push(['track', ...a]) });
    w.ttq.page?.();
    add('ewd-app-ttq', `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${encodeURIComponent(tt.pixelId)}&lib=ttq`); loaded.push('tiktok_pixel');
  }
  const tawk = cfg('tawk');
  if (tawk) { w.Tawk_API = w.Tawk_API || {}; add('ewd-app-tawk', `https://embed.tawk.to/${tawk.propertyId}/${tawk.widgetId}`, { charset: 'UTF-8', crossorigin: '*' }); loaded.push('tawk'); }
  return loaded;
}

/** Fire a purchase conversion to every installed ad/analytics tag. */
export function trackPurchase(apps: Record<string, InstalledApp>, value: number, currency: string, orderId: string) {
  const w = window as any;
  try {
    w.gtag?.('event', 'purchase', { transaction_id: orderId, value, currency });
    const ads = apps.google_ads?.enabled ? apps.google_ads.config : null;
    if (ads?.conversionId && ads.purchaseLabel && /^AW-\d{6,12}$/.test(ads.conversionId) && /^[A-Za-z0-9_-]{6,40}$/.test(ads.purchaseLabel)) w.gtag?.('event', 'conversion', { send_to: `${ads.conversionId}/${ads.purchaseLabel}`, value, currency, transaction_id: orderId });
    w.fbq?.('track', 'Purchase', { value, currency });
    w.ttq?.track?.('CompletePayment', { value, currency });
  } catch { /* never break checkout over analytics */ }
}

export function whatsappLink(apps: Record<string, InstalledApp>): string | null {
  const a = apps.whatsapp; const def = appDef('whatsapp');
  if (!a?.enabled || !def) return null;
  const v = validateAppConfig(def, a.config);
  if (!v.ok) return null;
  return `https://wa.me/${v.config.phone}${v.config.message ? `?text=${encodeURIComponent(v.config.message)}` : ''}`;
}
