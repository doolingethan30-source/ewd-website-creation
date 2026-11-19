/**
 * Make an AI brief/plan fit our strict schemas instead of rejecting it for a small slip
 * (a title that's a few characters too long, "#FFF" vs "#FFFFFF", an unknown section intent...).
 * Anything that can't be repaired falls back to the matching value from the local engine,
 * so a generation never fails just because one field was off.
 */
import { INDUSTRIES } from './industries';
import { BriefSchema, type Brief } from './brief';
import { INTENTS, PlanSchema, type Plan } from './plan';

const FEATURES = ['booking', 'shop', 'events', 'blog', 'menu', 'gallery', 'pricing', 'courses', 'members', 'listings', 'newsletter', 'faq', 'team', 'process'];
const str = (v: unknown, max: number, fallback = '') => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : fallback);
const strs = (v: unknown, max: number, count: number, fallback: string[] = []) => {
  const a = Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()).map((x) => (x as string).trim().slice(0, max)).slice(0, count) : [];
  return a.length ? a : fallback;
};
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T => {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return (options as readonly string[]).includes(s) ? (s as T) : fallback;
};
const num = (v: unknown, min: number, max: number, fallback: number) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v) : NaN;
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};
/** "#abc" / "abc" / "#AABBCC" → "#aabbcc"; anything else → fallback. */
export function hex(v: unknown, fallback: string): string {
  const s = typeof v === 'string' ? v.trim().replace(/^#?/, '#') : '';
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(s)) return ('#' + s.slice(1).split('').map((c) => c + c).join('')).toLowerCase();
  return fallback;
}
const INTENT_ALIASES: Record<string, (typeof INTENTS)[number]> = {
  testimonials: 'proof', reviews: 'proof', stats: 'proof', features: 'services', offerings: 'services', how: 'process', steps: 'process',
  story: 'about', intro: 'statement', mission: 'statement', portfolio: 'gallery', work: 'gallery', shop: 'products', store: 'products',
  plans: 'pricing', rates: 'pricing', questions: 'faq', 'call-to-action': 'cta', calltoaction: 'cta', form: 'contact', reservations: 'booking',
  book: 'booking', schedule: 'events', classes: 'courses', news: 'blog', articles: 'blog', properties: 'listings', rooms: 'listings', subscribe: 'newsletter',
  logos: 'marquee', 'page-header': 'hero', header: 'hero', banner: 'hero',
};

export function repairBrief(raw: any, draft: Brief): Brief {
  const r = raw && typeof raw === 'object' ? raw : {};
  const ids = INDUSTRIES.map((i) => i.id);
  const candidate = {
    name: str(r.name, 80, draft.name),
    industry: oneOf(r.industry, ids, draft.industry),
    businessType: str(r.businessType, 80, draft.businessType),
    location: str(r.location, 80, draft.location),
    audience: str(r.audience, 200, draft.audience),
    objectives: strs(r.objectives, 120, 5, draft.objectives),
    personality: strs(r.personality, 30, 5, draft.personality),
    style: typeof r.style === 'string' && r.style.trim() ? r.style.trim().slice(0, 40) : draft.style,
    colours: {
      base: r.colours?.base ? hex(r.colours.base, '') || null : draft.colours.base,
      accent: r.colours?.accent ? hex(r.colours.accent, '') || null : draft.colours.accent,
      dark: typeof r.colours?.dark === 'boolean' ? r.colours.dark : draft.colours.dark,
    },
    features: Array.isArray(r.features) ? [...new Set(r.features.map((f: unknown) => String(f).toLowerCase()).filter((f: string) => FEATURES.includes(f)))].slice(0, 10) : draft.features,
    pages: strs(r.pages, 40, 10, draft.pages),
    offerings: strs(r.offerings, 80, 8, draft.offerings),
    tone: str(r.tone, 60, draft.tone),
    language: str(r.language, 10, draft.language),
    assumptions: strs(r.assumptions, 160, 8, draft.assumptions),
  };
  const parsed = BriefSchema.safeParse(candidate);
  return parsed.success ? parsed.data : draft;
}

export function repairPlan(raw: any, fallback: Plan): { plan: Plan; repaired: boolean } {
  const r = raw && typeof raw === 'object' ? raw : null;
  if (!r || !Array.isArray(r.pages) || !r.pages.length) return { plan: fallback, repaired: false };
  const d = r.design && typeof r.design === 'object' ? r.design : {};
  const fp = fallback.design.palette;
  const pages = r.pages.slice(0, 8).map((p: any, i: number) => {
    const title = str(p?.title, 40, `Page ${i + 1}`);
    const sections = (Array.isArray(p?.sections) ? p.sections : []).map((s: any) => {
      const key = String(typeof s === 'string' ? s : s?.intent ?? '').trim().toLowerCase();
      const intent = (INTENTS as readonly string[]).includes(key) ? (key as (typeof INTENTS)[number]) : INTENT_ALIASES[key];
      if (!intent) return null;
      const out: Plan['pages'][number]['sections'][number] = { intent };
      if (typeof s?.variant === 'string' && s.variant.trim()) out.variant = s.variant.trim().slice(0, 30);
      if (['default', 'muted', 'primary', 'dark', 'accent'].includes(s?.background)) out.background = s.background;
      return out;
    }).filter(Boolean).slice(0, 12);
    return {
      key: str(p?.key, 30, title.toLowerCase().replace(/[^a-z0-9]+/g, '-')),
      title, path: str(p?.path, 40, i === 0 ? '/' : '/' + title.toLowerCase().replace(/[^a-z0-9]+/g, '-')),
      purpose: str(p?.purpose, 160, `${title} for visitors`),
      sections: sections.length ? sections : [{ intent: i === 0 ? 'hero' : 'statement' } as const, { intent: 'cta' } as const],
    };
  });
  const candidate = {
    direction: str(r.direction, 40, fallback.direction),
    rationale: str(r.rationale, 400, fallback.rationale),
    design: {
      headingFont: str(d.headingFont, 40, fallback.design.headingFont), bodyFont: str(d.bodyFont, 40, fallback.design.bodyFont),
      radius: oneOf(d.radius, ['none', 'sm', 'md', 'lg', 'full'] as const, fallback.design.radius),
      buttonStyle: oneOf(d.buttonStyle, ['solid', 'outline', 'pill', 'sharp'] as const, fallback.design.buttonStyle),
      headingScale: num(d.headingScale, 0.85, 1.3, fallback.design.headingScale),
      sectionSpacing: num(d.sectionSpacing, 0.85, 1.3, fallback.design.sectionSpacing),
      mood: oneOf(d.mood, ['light', 'dark', 'tinted'] as const, fallback.design.mood),
      palette: {
        primary: hex(d.palette?.primary, fp.primary), accent: hex(d.palette?.accent, fp.accent), background: hex(d.palette?.background, fp.background),
        surface: hex(d.palette?.surface, fp.surface), text: hex(d.palette?.text, fp.text),
      },
    },
    navCta: { label: str(r.navCta?.label, 30, fallback.navCta.label), path: str(r.navCta?.path, 40, pages[pages.length - 1]?.path ?? '/contact') },
    pages,
  };
  const parsed = PlanSchema.safeParse(candidate);
  return parsed.success ? { plan: parsed.data, repaired: true } : { plan: fallback, repaired: false };
}
