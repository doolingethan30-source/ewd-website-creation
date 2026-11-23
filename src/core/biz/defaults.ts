import type { Site } from '../types';
import type { ChatSettings, SiteBusiness, SiteSEO, WorkingHours } from './types';

export const DEFAULT_HOURS: WorkingHours = { 0: null, 1: ['08:00', '17:00'], 2: ['08:00', '17:00'], 3: ['08:00', '17:00'], 4: ['08:00', '17:00'], 5: ['08:00', '17:00'], 6: ['09:00', '13:00'] };

export function defaultBusiness(): SiteBusiness {
  return {
    commerce: {
      currency: 'ZAR', taxRate: 15, pricesIncludeTax: true, categories: [],
      shipping: [
        { id: 'ship-std', name: 'Standard delivery', kind: 'delivery', price: 99, freeOver: 800, eta: '2–4 working days' },
        { id: 'ship-col', name: 'Collect in store', kind: 'collection', price: 0, eta: 'Ready next working day' },
      ],
      checkoutNote: '', abandonedCartHours: 2, loyaltyPointsPerCurrency: 0.1, orderingHours: null, kitchen: false, reviewsRequireApproval: true,
    },
    bookings: { services: [], staff: [], hours: DEFAULT_HOURS, slotStep: 30, leadTimeHours: 2, cancelHours: 24, daysAhead: 60, requireConfirmation: false, smsReminders: false },
    events: [],
    cms: { collections: [], authors: [], postCategories: [] },
    courses: [],
    members: { enabled: false, allowSignup: true, welcome: 'Welcome! Sign in to access members-only content.' },
    globalStyles: { headingScale: 1, bodyScale: 1, sectionSpacing: 1, buttonStyle: 'solid', animations: true, customCss: '', customJs: '' },
    modules: {},
    apps: {},
    seo: defaultSEO(),
    popups: [],
    i18n: { languages: [], showSwitcher: true, translations: {} },
    reviews: [],
    chat: defaultChat(),
  };
}

export function defaultChat(): ChatSettings {
  return { tone: 'friendly', welcome: '', whatsapp: '', bookings: true, leads: true, answers: [] };
}

export function defaultSEO(): SiteSEO {
  return {
    titleTemplate: '', defaultDescription: '', defaultOgImage: '', indexing: true, robotsExtra: '', redirects: [],
    business: { type: 'LocalBusiness', phone: '', email: '', street: '', city: '', region: '', postalCode: '', country: 'ZA', priceRange: '' },
    social: { twitter: '', facebook: '', instagram: '', linkedin: '' },
  };
}

/** Fill in any missing business config (sites created before the upgrade keep working). */
export function biz(site: Site): SiteBusiness {
  const d = defaultBusiness();
  const b = site.business;
  if (!b) return d;
  return {
    commerce: { ...d.commerce, ...b.commerce },
    bookings: { ...d.bookings, ...b.bookings },
    events: b.events ?? [],
    cms: { ...d.cms, ...b.cms },
    courses: b.courses ?? [],
    members: { ...d.members, ...b.members },
    globalStyles: { ...d.globalStyles, ...b.globalStyles },
    modules: { ...b.modules },
    apps: { ...b.apps },
    seo: { ...d.seo, ...b.seo, business: { ...d.seo.business, ...b.seo?.business }, social: { ...d.seo.social, ...b.seo?.social }, redirects: b.seo?.redirects ?? [] },
    popups: b.popups ?? [],
    i18n: { ...d.i18n, ...b.i18n, translations: b.i18n?.translations ?? {} },
    reviews: b.reviews ?? [],
    chat: { ...d.chat, ...b.chat, answers: b.chat?.answers ?? [] },
  };
}

export function withBiz(site: Site, patch: Partial<SiteBusiness>): Site {
  return { ...site, business: { ...biz(site), ...patch } };
}

/** Members-only material that must never appear in the public snapshot. */
export interface PrivateContent { pages: Record<string, Site['pages'][number]['blocks']>; posts: Record<string, string>; lessons: Record<string, { content: string; videoUrl: string }> }

/** Split a site into a public snapshot and private members-only content. */
export function splitPublic(site: Site): { pub: Site; priv: PrivateContent } {
  const priv: PrivateContent = { pages: {}, posts: {}, lessons: {} };
  const b = biz(site);
  const pub: Site = structuredClone(site);
  pub.pages = pub.pages.map((p) => {
    if (p.access !== 'members') return p;
    priv.pages[p.id] = p.blocks;
    return { ...p, blocks: p.blocks.filter((x) => x.type === 'navbar' || x.type === 'footer') };
  });
  pub.collections.posts = pub.collections.posts
    .filter((p) => p.status === 'published' && (!p.publishAt || new Date(p.publishAt) <= new Date()))
    .map((p) => { if (!p.membersOnly) return p; priv.posts[p.id] = p.content; return { ...p, content: '' }; });
  pub.business = { ...b, courses: b.courses.filter((c) => c.status === 'published').map((c) => ({ ...c, lessons: c.lessons.map((l) => { priv.lessons[l.id] = { content: l.content, videoUrl: l.videoUrl }; return { ...l, content: '', videoUrl: '' }; }) })) };
  return { pub, priv };
}

export function mergePrivate(site: Site, priv: PrivateContent): Site {
  const s = structuredClone(site);
  s.pages = s.pages.map((p) => (priv.pages[p.id] ? { ...p, blocks: priv.pages[p.id] } : p));
  s.collections.posts = s.collections.posts.map((p) => (priv.posts[p.id] !== undefined ? { ...p, content: priv.posts[p.id] } : p));
  if (s.business) s.business.courses = s.business.courses.map((c) => ({ ...c, lessons: c.lessons.map((l) => ({ ...l, ...(priv.lessons[l.id] ?? {}) })) }));
  return s;
}

export const money = (n: number, c = 'ZAR') => (c === 'ZAR' ? 'R' + (Math.round(n * 100) / 100).toLocaleString('en-ZA', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) : new Intl.NumberFormat(undefined, { style: 'currency', currency: c }).format(n));
