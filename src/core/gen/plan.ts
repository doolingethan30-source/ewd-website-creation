/**
 * Stage 2 — Art direction and site plan. Chooses a design direction, builds an accessible design
 * system (palette, type, shape, rhythm) and plans every page: its purpose and an ordered list of
 * sections with layout variants. Two different briefs — or the same brief generated twice — get
 * different compositions, because choices are seeded and recipes vary per direction.
 */
import { z } from 'zod';
import { DIRECTIONS, directionById, type Direction } from '../design';
import { buildPalette, enforceContrast } from './palette';
import type { Brief } from './brief';
import { industryById, type PageKey } from './industries';

export const INTENTS = ['hero', 'statement', 'services', 'process', 'about', 'gallery', 'products', 'pricing', 'team', 'faq', 'cta', 'contact', 'booking', 'events', 'blog', 'listings', 'menu', 'newsletter', 'proof', 'marquee', 'bento', 'courses', 'members', 'video'] as const;
export type Intent = (typeof INTENTS)[number];

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
export const PlanSchema = z.object({
  direction: z.string(),
  rationale: z.string().max(400),
  design: z.object({
    headingFont: z.string().max(40), bodyFont: z.string().max(40),
    radius: z.enum(['none', 'sm', 'md', 'lg', 'full']), buttonStyle: z.enum(['solid', 'outline', 'pill', 'sharp']),
    headingScale: z.number().min(0.85).max(1.3), sectionSpacing: z.number().min(0.85).max(1.3),
    mood: z.enum(['light', 'dark', 'tinted']),
    palette: z.object({ primary: z.string().regex(HEX), accent: z.string().regex(HEX), background: z.string().regex(HEX), surface: z.string().regex(HEX), text: z.string().regex(HEX) }),
  }),
  navCta: z.object({ label: z.string().max(30), path: z.string().max(40) }),
  pages: z.array(z.object({
    key: z.string().max(30), title: z.string().max(40), path: z.string().max(40), purpose: z.string().max(160),
    sections: z.array(z.object({ intent: z.enum(INTENTS), variant: z.string().max(30).optional(), background: z.enum(['default', 'muted', 'primary', 'dark', 'accent']).optional() })).min(1).max(12),
  })).min(1).max(8),
});
export type Plan = z.infer<typeof PlanSchema>;
export type PlanSection = Plan['pages'][number]['sections'][number];

// ---------- seeded randomness ----------
export function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export const pick = <T,>(arr: T[], seed: string): T => arr[hash(seed) % arr.length];

// ---------- home compositions per direction (two or three each, chosen by seed) ----------
const HOME: Record<string, Intent[][]> = {
  luxury: [['hero', 'statement', 'about', 'services', 'gallery', 'proof', 'cta'], ['hero', 'about', 'services', 'gallery', 'statement', 'faq', 'cta']],
  elegant: [['hero', 'statement', 'services', 'about', 'gallery', 'proof', 'cta'], ['hero', 'about', 'gallery', 'services', 'faq', 'cta']],
  editorial: [['hero', 'marquee', 'statement', 'services', 'about', 'gallery', 'faq', 'cta'], ['hero', 'services', 'about', 'statement', 'gallery', 'cta']],
  artistic: [['hero', 'marquee', 'services', 'gallery', 'about', 'proof', 'cta'], ['hero', 'statement', 'gallery', 'services', 'about', 'cta']],
  bold: [['hero', 'marquee', 'bento', 'process', 'about', 'faq', 'cta'], ['hero', 'services', 'process', 'about', 'proof', 'cta']],
  tech: [['hero', 'bento', 'process', 'services', 'pricing', 'faq', 'cta'], ['hero', 'services', 'about', 'process', 'faq', 'cta']],
  minimal: [['hero', 'services', 'about', 'process', 'faq', 'cta'], ['hero', 'statement', 'services', 'about', 'cta']],
  corporate: [['hero', 'services', 'process', 'about', 'proof', 'faq', 'cta'], ['hero', 'about', 'services', 'process', 'cta']],
  warm: [['hero', 'services', 'about', 'gallery', 'proof', 'faq', 'cta'], ['hero', 'about', 'services', 'process', 'gallery', 'cta']],
  ecommerce: [['hero', 'products', 'marquee', 'services', 'about', 'newsletter', 'faq'], ['hero', 'products', 'about', 'services', 'proof', 'newsletter']],
  cinematic: [['hero', 'statement', 'gallery', 'services', 'about', 'cta'], ['hero', 'marquee', 'about', 'gallery', 'services', 'proof', 'cta']],
};

/** Sections for inner pages (hero is always a page header). */
function innerSections(key: PageKey, brief: Brief): Intent[] {
  const f = new Set(brief.features);
  switch (key) {
    case 'about': return ['hero', 'about', 'statement', ...(f.has('team') ? ['team' as Intent] : []), 'cta'];
    case 'services': case 'features': return ['hero', 'services', 'process', ...(f.has('pricing') ? ['pricing' as Intent] : []), 'faq', 'cta'];
    case 'menu': return ['hero', 'menu', 'cta'];
    case 'rooms': return ['hero', 'services', 'pricing', 'booking'];
    case 'gallery': case 'work': case 'projects': return ['hero', 'gallery', 'cta'];
    case 'pricing': return ['hero', 'pricing', 'faq', 'cta'];
    case 'shop': return ['hero', 'products', 'newsletter'];
    case 'book': return ['hero', 'booking', 'faq'];
    case 'events': return ['hero', 'events', 'newsletter'];
    case 'blog': return ['hero', 'blog', 'newsletter'];
    case 'listings': case 'destinations': return ['hero', 'listings', 'cta'];
    case 'team': return ['hero', 'team', 'cta'];
    case 'courses': return ['hero', 'courses', 'members'];
    case 'faq': return ['hero', 'faq', 'cta'];
    case 'visit': return ['hero', 'process', 'events', 'faq', 'contact'];
    case 'contact': return ['hero', 'contact', 'faq'];
    default: return ['hero', 'about', 'cta'];
  }
}

export function chooseDirection(brief: Brief, seed: string): Direction {
  const requested = brief.style ? directionById(brief.style) : undefined;
  if (requested) return requested;
  if (brief.colours.dark) return directionById(pick(['cinematic', 'tech'], seed))!;
  const prefs = industryById(brief.industry).directions;
  // Weighted toward the best fit but not always the same: 50% first, 30% second, 20% third.
  const r = hash(seed + 'dir') % 10;
  return directionById(prefs[r < 5 ? 0 : r < 8 ? 1 : 2] ?? prefs[0]) ?? DIRECTIONS[0];
}

const PAGE_FOR_FEATURE: Partial<Record<string, PageKey>> = { booking: 'book', shop: 'shop', events: 'events', blog: 'blog', pricing: 'pricing', courses: 'courses', listings: 'listings', gallery: 'gallery' };

export function localPlan(brief: Brief, seed: string, maxPages?: number): Plan {
  const pack = industryById(brief.industry);
  const d = chooseDirection(brief, seed);
  const mood = brief.colours.dark ? 'dark' : d.mood ?? 'light';
  const userColour = !!brief.colours.base;
  const palette = buildPalette({ base: brief.colours.base ?? d.palette?.primary ?? pack.hue, accent: brief.colours.accent ?? (userColour ? undefined : d.palette?.accent), mood, fixed: !userColour && mood !== 'dark' && hash(seed + 'pal') % 2 === 0 ? d.palette : undefined, variant: hash(seed + 'accent') });

  // Pages: industry blueprint, plus pages for features the brief asked for.
  const pages = [...pack.pages];
  for (const feat of brief.features) {
    const key = PAGE_FOR_FEATURE[feat];
    if (key === 'pricing' && pages.some((p) => ['rooms', 'services', 'features'].includes(p.key))) continue; // pricing lives on that page
    if (key && !pages.some((p) => p.key === key || (key === 'listings' && p.key === 'destinations') || (key === 'gallery' && ['work', 'projects'].includes(p.key)))) {
      const title = { book: 'Book', shop: 'Shop', events: 'Events', blog: 'Blog', pricing: 'Pricing', courses: 'Courses', listings: 'Listings', gallery: 'Gallery' }[key as string] ?? key;
      pages.splice(pages.length - 1, 0, { key, title, purpose: `${title} for visitors` });
    }
  }
  for (const extra of brief.pages) if (!pages.some((p) => p.title.toLowerCase() === extra.toLowerCase())) pages.splice(pages.length - 1, 0, { key: 'about', title: extra.replace(/\b\w/g, (c) => c.toUpperCase()), purpose: `Information about ${extra}` });
  const limited = pages.slice(0, Math.min(6, Math.max(2, maxPages ?? 6))); // 4–6 focused pages by default (also fits every plan's page limit)
  if (!limited.some((p) => p.key === 'contact')) limited[limited.length - 1] = pages.find((p) => p.key === 'contact') ?? limited[limited.length - 1];

  const path = (k: string, title: string, i: number) => (i === 0 ? '/' : '/' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
  const homeRecipe = [...pick(HOME[d.id] ?? HOME.minimal, seed + 'home')];
  // Industry tools on the home page.
  const f = new Set(brief.features);
  const after = (target: Intent, add: Intent) => { const i = homeRecipe.indexOf(target); homeRecipe.splice(i >= 0 ? i + 1 : 1, 0, add); };
  if (f.has('shop') && !homeRecipe.includes('products')) after('hero', 'products');
  if (f.has('listings') && !homeRecipe.includes('listings')) after('hero', 'listings');
  if (f.has('events') && ['church', 'events', 'school'].includes(brief.industry)) after(homeRecipe.includes('services') ? 'services' : 'hero', 'events');
  if (brief.industry === 'restaurant') after('services', 'menu');
  if (f.has('newsletter') && !homeRecipe.includes('newsletter')) homeRecipe.splice(homeRecipe.length - 1, 0, 'newsletter');

  // Never put two card grids back to back: move a grid after the next non-grid section.
  const GRIDS: Intent[] = ['services', 'process', 'bento'];
  for (let i = 1; i < homeRecipe.length; i++) {
    if (GRIDS.includes(homeRecipe[i]) && GRIDS.includes(homeRecipe[i - 1])) {
      const j = homeRecipe.findIndex((x, k) => k > i && !GRIDS.includes(x) && x !== 'cta');
      if (j > 0) { const [g] = homeRecipe.splice(i, 1); homeRecipe.splice(j, 0, g); }
    }
  }
  const planned = limited.map((p, i) => {
    const intents = i === 0 ? homeRecipe : innerSections(p.key, brief);
    return { key: p.key, title: p.title, path: path(p.key, p.title, i), purpose: p.purpose, sections: intents.map((intent) => ({ intent })) };
  });
  const ctaPage = planned.find((p) => p.key === pack.cta.page) ?? planned.find((p) => p.key === 'contact') ?? planned[planned.length - 1];
  return {
    direction: d.id,
    rationale: `${d.name} suits a ${pack.label.toLowerCase()} that wants to feel ${brief.personality.slice(0, 2).join(' and ')}: ${d.description.charAt(0).toLowerCase()}${d.description.slice(1)}`,
    design: { headingFont: d.headingFont, bodyFont: d.bodyFont, radius: d.radius, buttonStyle: d.buttonStyle, headingScale: d.headingScale, sectionSpacing: d.sectionSpacing, mood, palette: { ...palette } },
    navCta: { label: pack.cta.label, path: ctaPage.path },
    pages: planned,
  };
}

/** Normalise an AI-produced plan: valid direction, accessible palette, home first, contact present. */
export function normalisePlan(plan: Plan, brief: Brief): Plan {
  const d = directionById(plan.direction) ?? chooseDirection(brief, plan.rationale);
  const fixed = enforceContrast(plan.design.palette, plan.design.mood === 'dark');
  delete (fixed as any)._changes;
  const pages = plan.pages.slice(0, 6).map((p, i) => ({ ...p, path: i === 0 ? '/' : '/' + (p.path || p.title).replace(/^\/+/, '').toLowerCase().replace(/[^a-z0-9/]+/g, '-').replace(/^-|-$/g, '') }));
  const seen = new Set<string>();
  for (const p of pages) { while (seen.has(p.path)) p.path += '-2'; seen.add(p.path); }
  return { ...plan, direction: d.id, design: { ...plan.design, palette: fixed }, pages, navCta: { ...plan.navCta, path: pages.some((p) => p.path === plan.navCta.path) ? plan.navCta.path : pages[pages.length - 1].path } };
}
