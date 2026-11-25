/**
 * Ad conversion tracking (Meta Pixel + Google tag), loaded only after the visitor agrees.
 * IDs come from NEXT_PUBLIC_META_PIXEL_ID and NEXT_PUBLIC_GA_ID; with neither set nothing loads and no banner shows.
 * Never runs on customers' published websites (see isPlatformHost).
 */
export const META_PIXEL_ID = (process.env.NEXT_PUBLIC_META_PIXEL_ID || '').replace(/\D/g, '');
export const GA_ID = (process.env.NEXT_PUBLIC_GA_ID || '').trim();
export const trackingConfigured = !!(META_PIXEL_ID || GA_ID);

const KEY = 'ewd:consent';
export type Consent = 'yes' | 'no' | null;

export function getConsent(): Consent {
  try { const v = localStorage.getItem(KEY); return v === 'yes' || v === 'no' ? v : null; } catch { return null; }
}
export function setConsent(v: 'yes' | 'no') {
  try { localStorage.setItem(KEY, v); } catch { /* storage blocked */ }
  if (v === 'yes') loadTrackers();
}

/** The EWD app itself, not a customer's website on a subdomain or custom domain. */
export function isPlatformHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  const root = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'ewdmarketing.co.za').toLowerCase();
  let app = `app.${root}`;
  try { if (process.env.NEXT_PUBLIC_APP_URL) app = new URL(process.env.NEXT_PUBLIC_APP_URL).hostname; } catch { /* keep default */ }
  return host === app || host === root || host === `www.${root}` || host === 'localhost' || host === '127.0.0.1' || host.endsWith('.vercel.app');
}

type W = Window & { fbq?: any; _fbq?: any; dataLayer?: any[]; gtag?: (...a: any[]) => void };
let loaded = false;

export function loadTrackers() {
  if (loaded || typeof window === 'undefined' || !trackingConfigured || !isPlatformHost() || getConsent() !== 'yes') return;
  loaded = true;
  const w = window as W;
  if (META_PIXEL_ID && !w.fbq) {
    const n: any = function (...args: any[]) { n.callMethod ? n.callMethod(...args) : n.queue.push(args); };
    n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
    w.fbq = n; w._fbq = n;
    const s = document.createElement('script'); s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js'; document.head.appendChild(s);
    w.fbq('init', META_PIXEL_ID);
  }
  if (GA_ID && !w.gtag) {
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer!.push(arguments); };
    w.gtag('js', new Date());
    w.gtag('config', GA_ID, { send_page_view: false });
    const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`; document.head.appendChild(s);
  }
}

function ready(): W | null {
  if (typeof window === 'undefined' || !trackingConfigured || !isPlatformHost() || getConsent() !== 'yes') return null;
  loadTrackers();
  return window as W;
}

export function trackPageView() {
  const w = ready(); if (!w) return;
  w.fbq?.('track', 'PageView');
  w.gtag?.('event', 'page_view', { page_location: location.href, page_title: document.title });
}

/** Conversion events. Values are in rand. No personal details are ever sent. */
export type TrackEvent =
  | { name: 'build' }
  | { name: 'signup' }
  | { name: 'checkout'; plan: string; value: number }
  | { name: 'purchase'; plan: string; value: number };

export function track(e: TrackEvent) {
  const w = ready(); if (!w) return;
  if (e.name === 'build') { w.fbq?.('track', 'Lead'); w.gtag?.('event', 'generate_lead'); }
  if (e.name === 'signup') { w.fbq?.('track', 'CompleteRegistration'); w.gtag?.('event', 'sign_up'); }
  if (e.name === 'checkout') { w.fbq?.('track', 'InitiateCheckout', { value: e.value, currency: 'ZAR', content_name: e.plan }); w.gtag?.('event', 'begin_checkout', { value: e.value, currency: 'ZAR', items: [{ item_name: e.plan }] }); }
  if (e.name === 'purchase') { w.fbq?.('track', 'Purchase', { value: e.value, currency: 'ZAR', content_name: e.plan }); w.gtag?.('event', 'purchase', { value: e.value, currency: 'ZAR', items: [{ item_name: e.plan }] }); }
}

/** Remember a checkout across the trip to PayFast so the purchase can be counted when the visitor comes back. */
export function rememberCheckout(plan: string, value: number) {
  try { sessionStorage.setItem('ewd:checkout', JSON.stringify({ plan, value })); } catch { /* ignore */ }
}
export function completeCheckout() {
  try {
    const raw = sessionStorage.getItem('ewd:checkout'); if (!raw) return;
    sessionStorage.removeItem('ewd:checkout');
    const c = JSON.parse(raw); if (c && typeof c.value === 'number') track({ name: 'purchase', plan: String(c.plan), value: c.value });
  } catch { /* ignore */ }
}
