/**
 * Stage 3 — Build. Turns a brief + plan into a complete, editable EWD site: every page, nav and
 * footer, business tools wired to real data, art-directed variants, rhythm, motion, responsive
 * overrides and SEO. When Claude wrote the page content, its blocks are used and only the design
 * layer is applied; otherwise the industry copy library writes the content.
 */
import { BLOCKS, createBlock, uid } from '../blocks';
import { defaultBusiness } from '../biz/defaults';
import type { SiteBusiness } from '../biz/types';
import { directionById, type Direction } from '../design';
import { slugify } from '../factory';
import { art, type ArtKind } from '../images';
import { materializeBlock } from '../ops';
import type { Background, Block, Page, Site } from '../types';
import type { Brief } from './brief';
import { starterData, type StarterData } from './data';
import { industryById, type IndustryPack } from './industries';
import { hash, pick, type Intent, type Plan } from './plan';

export interface AIBlock { type: string; props?: Record<string, any>; style?: Record<string, any> }

interface Ctx { brief: Brief; plan: Plan; d: Direction; pack: IndustryPack; seed: string; data: StarterData; pal: string[]; paths: Record<string, string>; page: string }

const linkId = () => uid('i');
const sentence = (s: string) => (/[.!?]$/.test(s.trim()) ? s.trim() : s.trim() + '.');

function img(c: Ctx, kind: ArtKind, key: string, w = 1400, h = 900) { return art(c.seed + c.page + key, kind, c.pal, w, h); }

/** Choose a variant that differs from the one used just before (no repeated layouts in a row). */
function variety(options: string[] | undefined, fallback: string[], seed: string, prev?: string) {
  const list = options?.length ? options : fallback;
  const first = pick(list, seed);
  if (first !== prev || list.length === 1) return first;
  return list[(list.indexOf(first) + 1) % list.length];
}

function hero(c: Ctx, pageIndex: number, title: string, purpose: string, key = ''): Block {
  const { pack, brief, d, seed } = c;
  const name = brief.name, loc = brief.location;
  if (pageIndex === 0) {
    const layout = variety(d.hero, ['split'], seed + 'hero');
    const b = createBlock('hero', {
      eyebrow: pick(pack.copy.eyebrow, seed + 'eb') + (loc && hash(seed) % 2 ? ` · ${loc}` : ''),
      title: pick(pack.copy.headline, seed + 'hl')(name, loc),
      subtitle: pack.copy.sub(name, loc),
      primaryLabel: c.plan.navCta.label, primaryHref: c.plan.navCta.path,
      secondaryLabel: c.paths.services ? 'What we offer' : c.paths.about ? 'Our story' : '', secondaryHref: c.paths.services ?? c.paths.about ?? '',
      image: img(c, pack.art.hero, 'hero', 1600, 1000), image2: img(c, pack.art.gallery[0], 'hero2', 900, 1100), image3: img(c, pack.art.gallery[1] ?? pack.art.about, 'hero3', 900, 900),
      layout, imageShape: pick(d.imageShape ?? ['rect'], seed + 'shape'), imageSide: hash(seed + 'side') % 3 === 0 ? 'left' : 'right',
    });
    b.style = { ...b.style, paddingY: ['minimal', 'editorial'].includes(layout) ? 'xl' : 'lg', align: ['split', 'editorial', 'framed', 'collage', 'grid'].includes(layout) ? 'left' : 'center', fullHeight: ['cover', 'video', 'wave'].includes(layout), animation: 'fade' };
    return b;
  }
  const immersive = d.id === 'cinematic';
  const layout = immersive ? 'cover' : pick(['minimal', 'centered'], seed + title);
  const b = createBlock('hero', { eyebrow: name, title, subtitle: innerSub(c, title, purpose, key), primaryLabel: '', primaryHref: '', secondaryLabel: '', secondaryHref: '', image: img(c, pick(pack.art.gallery, seed + title), 'ph' + title, 1600, 700), layout });
  b.style = { ...b.style, paddingY: 'lg', background: immersive ? 'dark' : 'muted', align: 'center', fullHeight: false, animation: 'fade' };
  return b;
}

function innerSub(c: Ctx, title: string, purpose: string, key = '') {
  const n = c.brief.name;
  const byKey: Record<string, string> = {
    menu: `Seasonal dishes and drinks at ${n}. Prices and availability may change.`, rooms: `Find the room that suits your stay at ${n}.`, gallery: `A closer look at ${n}.`, work: 'Selected projects and the thinking behind them.', projects: 'A selection of completed work, from first sketch to handover.',
    book: 'Choose a time that suits you — confirmation is instant.', events: 'What’s coming up — RSVP or get tickets online.', contact: `We’d love to hear from you. Send ${n} a message and we’ll reply soon.`, visit: 'Everything you need to know before you come — times, directions and what to expect.',
    pricing: 'Clear pricing with no surprises.', services: `What ${n} offers, clearly explained — and how to get started.`, features: `Everything ${n} can do for your team, in one place.`, team: `The people behind ${n}.`, blog: 'News, stories and ideas worth sharing.',
    faq: 'Answers to the questions we hear most often.', courses: 'Learn at your own pace and track your progress.', listings: 'Browse what’s available right now.', destinations: 'Tours and experiences, planned with care.', shop: 'Browse the full collection — delivered to your door.',
    about: sentence(c.pack.copy.about(n, c.brief.location).split(/(?<=\.)\s/)[0]),
  };
  return byKey[key] ?? `More about ${title.toLowerCase()} at ${n}.`;
}

function services(c: Ctx, variant: string): Block {
  const { pack, brief } = c;
  const items = (brief.offerings.length >= 3 ? brief.offerings.slice(0, 4).map((t, i) => ({ title: t.replace(/^\w/, (x) => x.toUpperCase()), text: pack.copy.services[i % pack.copy.services.length].text })) : pack.copy.services).map((s) => ({ id: linkId(), icon: '', title: s.title, text: s.text }));
  return createBlock('features', { eyebrow: pack.copy.valueTitle, title: pick([pack.copy.valueTitle, `What ${brief.name} offers`, 'Everything you need, done well'], c.seed + 'svt'), subtitle: '', items, variant });
}

function process(c: Ctx): Block {
  return createBlock('features', { eyebrow: 'How it works', title: pick(['Simple from the first step', 'How it works', 'Three easy steps'], c.seed + 'pt'), subtitle: '', items: c.pack.copy.process.map((s) => ({ id: linkId(), icon: '', title: s.title, text: s.text })), variant: 'numbered' });
}

function about(c: Ctx, variant: string, side: 'left' | 'right'): Block {
  const { pack, brief } = c;
  return createBlock('about', { eyebrow: 'About', title: pack.copy.aboutTitle, text: pack.copy.about(brief.name, brief.location), image: img(c, pack.art.about, 'about', 1200, 1400), imageSide: side, variant, imageShape: pick(c.d.imageShape ?? ['rect'], c.seed + 'abs') });
}

function gallery(c: Ctx, variant: string, title = ''): Block {
  const { pack, brief } = c;
  const kinds = Array.from(new Set<ArtKind>([...pack.art.gallery, pack.art.about, pack.art.hero, 'botanical', 'pattern']));
  return createBlock('gallery', { title, variant, images: Array.from({ length: 6 }, (_, i) => ({ id: linkId(), src: img(c, kinds[i % kinds.length], 'g' + i, 1200, 1200), caption: '', alt: `${brief.businessType} — ${brief.name} (${i + 1})` })) });
}

function pricing(c: Ctx): Block {
  const { brief } = c;
  const plans = brief.industry === 'hotel'
    ? [['Standard Room', 'R950', '/night', 'Sample rate\nBreakfast option\nEn-suite'], ['Deluxe Room', 'R1,350', '/night', 'Sample rate\nBreakfast option\nLarger room'], ['Family Suite', 'R1,900', '/night', 'Sample rate\nSleeps 4\nKitchenette']]
    : brief.industry === 'gym' ? [['Starter', 'R399', '/month', '2 classes a week\nApp access'], ['Unlimited', 'R699', '/month', 'Unlimited classes\nOpen gym'], ['Coaching', 'R1,499', '/month', 'Unlimited classes\nMonthly coaching session']]
    : brief.industry === 'saas' ? [['Free', 'R0', '/month', 'For individuals\nCore features'], ['Team', 'R199', '/user/month', 'Everything in Free\nCollaboration\nAutomations'], ['Business', 'Custom', '', 'Advanced security\nPriority support']]
    : [['Essential', 'R—', '', 'Describe what’s included'], ['Popular', 'R—', '', 'Describe what’s included'], ['Premium', 'R—', '', 'Describe what’s included']];
  return createBlock('pricing', { title: brief.industry === 'hotel' ? 'Rooms & rates' : 'Pricing', subtitle: 'Sample pricing — replace with your own rates.', plans: plans.map(([name, price, period, features], i) => ({ id: linkId(), name, price, period, features, featured: i === 1, ctaLabel: c.plan.navCta.label, ctaHref: c.plan.navCta.path })) });
}

function faq(c: Ctx): Block { return createBlock('faq', { title: 'Questions, answered', items: c.pack.copy.faqs.map(([q, a]) => ({ id: linkId(), q, a })) }); }

function cta(c: Ctx, variant: string): Block {
  return createBlock('cta', { variant, title: pick(c.pack.copy.ctaTitle, c.seed + 'cta' + variant), text: c.pack.copy.ctaText, buttonLabel: c.plan.navCta.label, buttonHref: c.plan.navCta.path, image: img(c, c.pack.art.hero, 'ctaimg', 1600, 900) });
}

/** Honest placeholders: hidden on the live site until the owner adds real content. */
function proof(c: Ctx, variant: string): Block {
  const b = createBlock('testimonials', { title: 'What clients say', variant, items: [1, 2, 3].map((n) => ({ id: linkId(), quote: 'Paste a real review from a customer here (from Google, Facebook or WhatsApp — with their permission).', name: 'Customer name', role: 'Where they’re from', avatar: '' })) });
  b.style = { ...b.style, hidden: true };
  return b;
}
function team(c: Ctx): Block {
  const b = createBlock('team', { title: 'Meet the team', items: [1, 2, 3].map((n) => ({ id: linkId(), name: 'Team member name', role: 'Role', photo: art(c.seed + 'tm' + n, 'portrait', c.pal, 800, 1000) })) });
  b.style = { ...b.style, hidden: true };
  return b;
}

function build(c: Ctx, intent: Intent, pageIndex: number, page: Plan['pages'][number], prev: Record<string, string>, k: number): Block[] {
  const { d, seed, data, brief } = c;
  const s = seed + page.key + k;
  switch (intent) {
    case 'hero': return [hero(c, pageIndex, page.title, page.purpose, page.key)];
    case 'statement': { const b = createBlock('text', { title: c.pack.copy.statement(brief.name), body: '' }); b.style = { ...b.style, align: 'center', width: 'narrow', paddingY: 'xl' }; return [b]; }
    case 'services': return [services(c, prev.features = variety(d.features, ['cards'], s, prev.features))];
    case 'process': return [process(c)];
    case 'about': return [about(c, prev.about = variety(d.about, ['split'], s, prev.about), (prev.side = prev.side === 'left' ? 'right' : 'left') as 'left' | 'right')];
    case 'gallery': return [gallery(c, variety(d.gallery, ['grid'], s), pageIndex === 0 ? pick(['A closer look', 'Inside ' + brief.name, ''], s) : '')];
    case 'products': return data.products.length ? [createBlock('products', { title: pageIndex === 0 ? 'Bestsellers' : 'All products', limit: pageIndex === 0 ? 3 : 12 })] : [];
    case 'pricing': return [pricing(c)];
    case 'team': return [team(c)];
    case 'faq': return [faq(c)];
    case 'cta': return [cta(c, variety(d.cta, ['center'], s, prev.cta))];
    case 'contact': return [createBlock('contact', { title: `Get in touch with ${brief.name}`, text: 'Send us a message and we’ll get back to you as soon as we can.', email: '', phone: '', address: '' })];
    case 'booking': return data.services.length ? [createBlock('booking', { title: brief.industry === 'hotel' ? 'Check availability' : brief.industry === 'restaurant' ? 'Reserve a table' : 'Book online', subtitle: 'Live availability — confirmed instantly.' })] : [];
    case 'events': return data.events.length ? [createBlock('events', { title: pageIndex === 0 ? 'Coming up' : 'Upcoming events' })] : [];
    case 'blog': return data.posts.length ? [createBlock('blog', { title: pageIndex === 0 ? 'Latest' : 'All posts', limit: pageIndex === 0 ? 3 : 9 })] : [];
    case 'listings': return data.listingsId ? [createBlock('collection', { title: pageIndex === 0 ? (brief.industry === 'travel' ? 'Featured tours' : 'Featured properties') : 'Browse all', collectionId: data.listingsId, showFilters: pageIndex > 0, filterField: brief.industry === 'travel' ? '' : 'type' })] : [];
    case 'menu': return data.menuId ? [createBlock('collection', { title: pageIndex === 0 ? 'From the menu' : 'Full menu', collectionId: data.menuId, layout: 'list', filterField: 'section', enquiry: false, showFilters: pageIndex > 0 })] : [];
    case 'newsletter': return [createBlock('newsletter', { title: `Stay in touch with ${brief.name}`, text: 'News, offers and updates — straight to your inbox. Unsubscribe anytime.' })];
    case 'proof': return [proof(c, variety(d.testimonials, ['cards'], s))];
    case 'marquee': { const words = [...c.pack.copy.services.map((x) => x.title), ...brief.personality.map((p) => p.replace(/^\w/, (x) => x.toUpperCase()))]; const b = createBlock('marquee', { items: words.map((text) => ({ id: linkId(), text })) }); b.style = { ...b.style, paddingY: 'none', background: d.mood === 'dark' ? 'accent' : 'primary' }; return [b]; }
    case 'bento': return [createBlock('bento', { eyebrow: c.pack.copy.valueTitle, title: pick(['Built around you', 'Everything in one place', 'Why people choose us'], s), subtitle: '', items: c.pack.copy.services.slice(0, 3).concat(c.pack.copy.process.slice(0, 1)).map((x, i) => ({ id: linkId(), title: x.title, text: x.text, image: i === 0 ? img(c, c.pack.art.about, 'bento') : '', size: i === 0 ? 'large' : i === 3 ? 'wide' : 'small' })) })];
    case 'courses': return data.courses.length ? [createBlock('courses', { title: 'Courses' })] : [];
    case 'members': return data.courses.length ? [createBlock('members', { title: 'Your account' })] : [];
    case 'video': return [];
  }
}

/** Replace AI image tokens with on-brand artwork (photos are resolved on the server when available). */
function brandImages(v: any, c: Ctx, key: string): any {
  if (typeof v === 'string') {
    if (v.startsWith('art:')) { const [, kind, seed] = v.split(':'); return img(c, (kind || 'scene') as ArtKind, key + (seed ?? '')); }
    if (v.startsWith('photo:')) return img(c, pick(c.pack.art.gallery, key + v), key + v);
    return v;
  }
  if (Array.isArray(v)) return v.map((x, i) => brandImages(x, c, key + i));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, brandImages(x, c, key + k)]));
  return v;
}

const STYLE_KEYS = ['align', 'background', 'paddingY', 'fullHeight', 'width', 'columns'];
const pickStyle = (st?: Record<string, any>) => Object.fromEntries(Object.entries(st ?? {}).filter(([k]) => STYLE_KEYS.includes(k)));

const NO_RHYTHM = new Set(['navbar', 'hero', 'footer', 'cta', 'marquee', 'countdown']);
const GRID = new Set(['features', 'testimonials', 'team', 'pricing', 'products', 'blog', 'bento', 'collection', 'gallery', 'courses']);

/** Design layer: rhythm, motion and responsive behaviour — applied to local and AI-written pages alike. */
export function artDirect(blocks: Block[], d: Direction, seed: string, plannedBg?: (Background | undefined)[]): Block[] {
  let bg = 0;
  return blocks.map((b, i) => {
    const style = { ...b.style };
    if (!NO_RHYTHM.has(b.type)) { style.background = plannedBg?.[i] ?? d.rhythm[bg % d.rhythm.length]; bg++; }
    if (!['navbar', 'footer', 'marquee'].includes(b.type) && !style.animation) style.animation = b.type === 'hero' ? 'fade' : d.animation;
    if (GRID.has(b.type)) style.stagger = true;
    const mobile: Record<string, any> = { ...(b.responsive?.mobile ?? {}) };
    const tablet: Record<string, any> = { ...(b.responsive?.tablet ?? {}) };
    if (['features', 'testimonials', 'team', 'pricing', 'products', 'blog', 'courses', 'collection'].includes(b.type)) { mobile.columns = 1; tablet.columns = Math.min(2, style.columns ?? 3); }
    if (b.type === 'gallery') { mobile.columns = 2; tablet.columns = 2; }
    if (['xl'].includes(style.paddingY ?? '')) mobile.paddingY = 'lg';
    if (b.type === 'hero' && style.align === 'left' && !['split'].includes(b.props.layout)) mobile.align = 'left';
    return { ...b, style, responsive: { ...(b.responsive ?? {}), ...(Object.keys(tablet).length ? { tablet } : {}), mobile } };
  });
}

export function composeSite(brief: Brief, plan: Plan, ownerId: string, seed: string, aiPages?: Record<number, AIBlock[]>): Site {
  const d = directionById(plan.direction) ?? directionById('minimal')!;
  const pack = industryById(brief.industry);
  const p = plan.design.palette;
  const pal = [p.text, p.primary, p.surface, p.background, p.accent];
  const data = starterData(brief, pal);
  const paths: Record<string, string> = Object.fromEntries(plan.pages.map((x) => [x.key, x.path]));
  const c: Ctx = { brief, plan, d, pack, seed, data, pal, paths, page: '' };
  const name = brief.name;

  const navLinks = plan.pages.filter((x, i) => i === 0 || x.key !== 'contact').slice(0, 6).map((x) => ({ label: x.title, href: x.path }));
  const contactPath = plan.pages.find((x) => x.key === 'contact')?.path;
  const navVariant = pick(d.nav ?? ['standard'], seed + 'nav');
  const footVariant = pick(d.footer ?? ['columns'], seed + 'foot');
  const nav = () => { const b = createBlock('navbar', { brand: name, links: navLinks.map((l) => ({ ...l, id: linkId() })), ctaLabel: plan.navCta.label, ctaHref: plan.navCta.path, variant: navVariant, sticky: true }); b.style = { ...b.style, animation: 'none' }; return b; };
  const footer = () => createBlock('footer', { brand: name, tagline: sentence(pack.copy.sub(name, brief.location).split(/[—.]/)[0]), links: [...navLinks, ...(contactPath ? [{ label: 'Contact', href: contactPath }] : [])].map((l) => ({ ...l, id: linkId() })), socials: [], copyright: `© ${new Date().getFullYear()} ${name}. All rights reserved.`, variant: footVariant });

  const pages: Page[] = plan.pages.map((pg, i) => {
    let middle: Block[];
    const ai = aiPages?.[i];
    if (ai?.length) {
      c.page = pg.key + i;
      middle = ai.filter((b) => !['navbar', 'footer'].includes(b.type) && b.type in BLOCKS).map((b, k) => {
        const props = brandImages(b.props ?? {}, c, `ai${k}`);
        if (b.type === 'collection') props.collectionId = /menu/i.test(String(props.collectionId)) ? data.menuId : data.listingsId ?? data.menuId ?? '';
        if (b.type === 'features') props.items = (props.items ?? []).map((x: any) => ({ ...x, icon: '' }));
        return materializeBlock({ type: b.type as any, props, style: pickStyle(b.style) });
      }).filter((b) => b.type !== 'collection' || b.props.collectionId);
    }
    else {
      const prev: Record<string, string> = {};
      c.page = pg.key + i;
      middle = pg.sections.flatMap((sec, k) => build(c, sec.intent, i, pg, prev, k));
    }
    const blocks = artDirect([nav(), ...middle, footer()], d, seed + i, [undefined, ...pg.sections.map((s) => s.background), undefined]);
    const homeTitle = `${name}${brief.location ? ` — ${brief.businessType} in ${brief.location}` : ` — ${brief.businessType}`}`;
    return {
      id: uid('p'), title: pg.title, path: pg.path,
      seo: { title: (i === 0 ? homeTitle : `${pg.title} | ${name}`).slice(0, 65), description: (i === 0 ? pack.copy.sub(name, brief.location) : `${innerSub(c, pg.title, pg.purpose, pg.key)} ${name}${brief.location ? ` · ${brief.location}` : ''}.`).slice(0, 158) },
      blocks,
    };
  });

  const base = defaultBusiness();
  const business: SiteBusiness = {
    ...base,
    globalStyles: { ...base.globalStyles, buttonStyle: plan.design.buttonStyle, headingScale: plan.design.headingScale, sectionSpacing: plan.design.sectionSpacing, animations: true },
    bookings: { ...base.bookings, services: data.services },
    events: data.events,
    cms: { ...base.cms, collections: data.collections },
    courses: data.courses,
    members: { ...base.members, enabled: data.courses.length > 0 },
    commerce: { ...base.commerce, categories: Array.from(new Set(data.products.map((x) => x.category).filter(Boolean) as string[])), kitchen: false },
    modules: { ...(brief.industry === 'restaurant' && data.products.length ? { restaurant: true } : {}) },
    seo: { ...base.seo, defaultDescription: pack.copy.sub(name, brief.location).slice(0, 158), business: { ...base.seo.business, type: SCHEMA_TYPE[brief.industry] ?? 'LocalBusiness', city: brief.location } },
  };
  const now = new Date().toISOString();
  return {
    id: uid('site'), ownerId, name, slug: slugify(name), description: pack.copy.sub(name, brief.location).slice(0, 300),
    theme: { ...p, headingFont: plan.design.headingFont, bodyFont: plan.design.bodyFont, radius: plan.design.radius },
    pages, collections: { posts: data.posts, products: data.products }, business,
    settings: { customHead: '', customBodyEnd: '', analyticsEnabled: true, language: brief.language || 'en' },
    status: 'draft', templateId: pack.presetId, createdAt: now, updatedAt: now,
  };
}

const SCHEMA_TYPE: Partial<Record<string, string>> = { restaurant: 'Restaurant', hotel: 'LodgingBusiness', church: 'Church', realestate: 'RealEstateAgent', store: 'Store', agency: 'ProfessionalService', gym: 'ExerciseGym', medical: 'MedicalBusiness', school: 'School', construction: 'HomeAndConstructionBusiness', beauty: 'BeautySalon', photography: 'ProfessionalService', saas: 'Organization', professional: 'ProfessionalService', events: 'EventVenue', travel: 'TravelAgency' };
