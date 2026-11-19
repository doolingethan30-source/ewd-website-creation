/**
 * Design intelligence: art directions that turn the same content into visibly
 * different, agency-quality sites (type pairing, palette, rhythm, motion, layout
 * variants). Used by the offline generator, AI redesigns and as guidance for Claude.
 */
import type { GlobalStyles } from './biz/types';
import { biz, withBiz } from './biz/defaults';
import { createBlock } from './blocks';
import type { EditOp } from './ops';
import type { Animation, Background, Block, Page, Site, SiteTheme } from './types';

export interface Direction {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  headingFont: string;
  bodyFont: string;
  radius: SiteTheme['radius'];
  buttonStyle: GlobalStyles['buttonStyle'];
  headingScale: number;
  sectionSpacing: number;
  hero: string[];
  features: string[];
  gallery: string[];
  testimonials: string[];
  animation: Animation;
  rhythm: Background[]; // background cycle for content sections
  extras: ('marquee' | 'bento')[];
  palette?: Partial<SiteTheme>;
  /** Richer layout vocabulary used by the generation engine. */
  nav?: string[];
  footer?: string[];
  about?: string[];
  cta?: string[];
  imageShape?: string[];
  /** Palette mood for the generator: light, dark or tinted backgrounds. */
  mood?: 'light' | 'dark' | 'tinted';
}

export const DIRECTIONS: Direction[] = [
  { id: 'luxury', name: 'Luxury', description: 'Refined serif display type, generous space, cinematic imagery, slow elegant motion.', keywords: ['luxury', 'luxurious', 'elegant', 'premium', 'high-end', 'boutique', 'exclusive', 'refined', 'classy', 'upmarket'], headingFont: 'Cormorant Garamond', bodyFont: 'Manrope', radius: 'none', buttonStyle: 'sharp', headingScale: 1.18, sectionSpacing: 1.2, hero: ['cover', 'editorial'], features: ['minimal', 'numbered'], gallery: ['masonry', 'carousel'], testimonials: ['spotlight'], animation: 'rise', rhythm: ['default', 'muted', 'default', 'dark'], extras: [], palette: { primary: '#1A1A1A', accent: '#B08D57', background: '#FBF9F5', surface: '#F1ECE3', text: '#1A1A1A' } },
  { id: 'editorial', name: 'Editorial', description: 'Magazine layouts, oversized headlines, rules and numbered lists.', keywords: ['editorial', 'magazine', 'journal', 'story', 'stories', 'writer', 'author', 'publication', 'architect', 'gallery'], headingFont: 'Fraunces', bodyFont: 'Inter Tight', radius: 'sm', buttonStyle: 'solid', headingScale: 1.1, sectionSpacing: 1.1, hero: ['editorial', 'minimal'], features: ['numbered', 'list'], gallery: ['masonry'], testimonials: ['spotlight', 'cards'], animation: 'fade-up', rhythm: ['default', 'default', 'muted', 'default'], extras: ['marquee'] },
  { id: 'bold', name: 'Bold & modern', description: 'High-contrast grotesk type, bento grids, 3D motion and marquee energy.', keywords: ['bold', 'modern', 'startup', 'futuristic', 'energetic', 'vibrant', 'creative', 'gym', 'fitness', 'agency', 'young', 'youth'], headingFont: 'Space Grotesk', bodyFont: 'Inter', radius: 'lg', buttonStyle: 'pill', headingScale: 1.12, sectionSpacing: 1, hero: ['wave', 'video', 'centered'], features: ['cards'], gallery: ['carousel', 'grid'], testimonials: ['marquee'], animation: 'zoom', rhythm: ['default', 'muted', 'dark', 'default'], extras: ['marquee', 'bento'] },
  { id: 'minimal', name: 'Minimal', description: 'Quiet, airy, typographic — lets content breathe.', keywords: ['minimal', 'minimalist', 'clean', 'simple', 'calm', 'scandinavian', 'quiet', 'zen'], headingFont: 'Manrope', bodyFont: 'Manrope', radius: 'md', buttonStyle: 'solid', headingScale: 1, sectionSpacing: 1.15, hero: ['minimal', 'centered'], features: ['minimal'], gallery: ['grid'], testimonials: ['cards'], animation: 'fade', rhythm: ['default', 'default', 'muted', 'default'], extras: [] },
  { id: 'warm', name: 'Warm & welcoming', description: 'Friendly serif headings, rounded shapes and photography-led sections.', keywords: ['warm', 'friendly', 'family', 'cosy', 'cozy', 'welcoming', 'community', 'church', 'cafe', 'bakery', 'kids', 'local'], headingFont: 'DM Serif Display', bodyFont: 'DM Sans', radius: 'lg', buttonStyle: 'pill', headingScale: 1.05, sectionSpacing: 1, hero: ['split', 'cover'], features: ['cards'], gallery: ['carousel', 'masonry'], testimonials: ['cards', 'spotlight'], animation: 'fade-up', rhythm: ['default', 'muted', 'default', 'muted'], extras: [] },
  { id: 'corporate', name: 'Corporate & professional', description: 'Confident sans-serif type, structured grids, restrained colour and clear proof points.', keywords: ['corporate', 'professional', 'enterprise', 'firm', 'consulting', 'finance', 'legal', 'law', 'accounting', 'construction', 'engineering', 'insurance'], headingFont: 'Plus Jakarta Sans', bodyFont: 'Inter', radius: 'sm', buttonStyle: 'solid', headingScale: 1.02, sectionSpacing: 1.05, hero: ['split', 'framed', 'grid'], features: ['cards', 'list'], gallery: ['grid'], testimonials: ['cards'], animation: 'fade-up', rhythm: ['default', 'muted', 'default', 'primary'], extras: [], nav: ['standard'], footer: ['columns'], about: ['split', 'overlap'], cta: ['split', 'boxed'], imageShape: ['rect'], mood: 'light' },
  { id: 'artistic', name: 'Creative & artistic', description: 'Expressive display type, asymmetric collage layouts, bold colour blocks and playful motion.', keywords: ['artistic', 'art', 'artist', 'creative', 'experimental', 'playful', 'quirky', 'illustrator', 'design studio', 'gallery', 'expressive'], headingFont: 'Syne', bodyFont: 'Work Sans', radius: 'none', buttonStyle: 'outline', headingScale: 1.22, sectionSpacing: 1.1, hero: ['collage', 'editorial', 'minimal'], features: ['numbered', 'list'], gallery: ['masonry'], testimonials: ['spotlight'], animation: 'slide-left', rhythm: ['default', 'accent', 'default', 'dark'], extras: ['marquee'], nav: ['minimal'], footer: ['wordmark'], about: ['banner', 'overlap'], cta: ['center'], imageShape: ['blob', 'arch', 'rect'], mood: 'tinted' },
  { id: 'elegant', name: 'Elegant & sophisticated', description: 'Graceful high-contrast serif, soft neutral palette, arches and delicate detail.', keywords: ['elegant', 'sophisticated', 'graceful', 'feminine', 'bridal', 'wedding', 'spa', 'beauty', 'salon', 'florist', 'boutique'], headingFont: 'Playfair Display', bodyFont: 'Jost', radius: 'sm', buttonStyle: 'outline', headingScale: 1.12, sectionSpacing: 1.18, hero: ['split', 'editorial', 'framed'], features: ['minimal', 'numbered'], gallery: ['masonry', 'carousel'], testimonials: ['spotlight'], animation: 'fade', rhythm: ['default', 'muted', 'default', 'muted'], extras: [], nav: ['centered'], footer: ['columns'], about: ['split', 'overlap'], cta: ['image', 'center'], imageShape: ['arch', 'portrait'], mood: 'tinted', palette: { primary: '#3E2F3A', accent: '#B07D62', background: '#FCF8F5', surface: '#F3EAE4', text: '#2A2228' } },
  { id: 'ecommerce', name: 'Modern e-commerce', description: 'Product-first grids, clean sans type, strong price hierarchy and frictionless calls to buy.', keywords: ['shop', 'store', 'e-commerce', 'ecommerce', 'products', 'merch', 'fashion', 'apparel', 'brand', 'skincare'], headingFont: 'DM Sans', bodyFont: 'DM Sans', radius: 'md', buttonStyle: 'solid', headingScale: 1.04, sectionSpacing: 0.95, hero: ['split', 'cover', 'grid'], features: ['minimal', 'cards'], gallery: ['grid', 'carousel'], testimonials: ['cards'], animation: 'fade-up', rhythm: ['default', 'default', 'muted', 'default'], extras: ['marquee'], nav: ['standard'], footer: ['columns'], about: ['banner', 'split'], cta: ['split'], imageShape: ['rect'], mood: 'light' },
  { id: 'cinematic', name: 'Cinematic & immersive', description: 'Full-bleed imagery, dark atmospheric palette, oversized type and slow, dramatic motion.', keywords: ['cinematic', 'immersive', 'dramatic', 'dark', 'moody', 'film', 'safari', 'adventure', 'festival', 'nightlife', 'photography', 'travel'], headingFont: 'Bebas Neue', bodyFont: 'Inter', radius: 'none', buttonStyle: 'sharp', headingScale: 1.25, sectionSpacing: 1.15, hero: ['cover', 'video', 'wave'], features: ['numbered', 'minimal'], gallery: ['carousel', 'masonry'], testimonials: ['spotlight'], animation: 'blur', rhythm: ['dark', 'default', 'dark', 'default'], extras: ['marquee'], nav: ['dark', 'minimal'], footer: ['wordmark'], about: ['banner'], cta: ['image'], imageShape: ['rect'], mood: 'dark' },
  { id: 'tech', name: 'Technical & futuristic', description: 'Crisp product-led layouts, bento features, dark accents and precise motion.', keywords: ['saas', 'software', 'app', 'platform', 'tech', 'ai', 'developer', 'fintech', 'product', 'tool'], headingFont: 'Inter Tight', bodyFont: 'Inter', radius: 'lg', buttonStyle: 'solid', headingScale: 1.05, sectionSpacing: 1, hero: ['centered', 'wave'], features: ['cards'], gallery: ['grid'], testimonials: ['marquee', 'cards'], animation: 'blur', rhythm: ['default', 'muted', 'default', 'dark'], extras: ['bento'] },
];

export const directionById = (id?: string) => DIRECTIONS.find((d) => d.id === id);

function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const pick = <T,>(arr: T[], seed: string) => arr[hash(seed) % arr.length];

const PRESET_DIRECTION: Record<string, string[]> = {
  restaurant: ['warm', 'editorial'], guesthouse: ['luxury', 'warm'], church: ['warm', 'bold'], agency: ['editorial', 'bold'], fitness: ['bold'], salon: ['luxury', 'minimal'],
  saas: ['tech'], store: ['minimal', 'editorial'], professional: ['minimal', 'editorial'], photography: ['editorial', 'luxury'], realestate: ['luxury', 'minimal'], events: ['bold', 'editorial'], education: ['warm', 'tech'],
};

export function pickDirection(prompt: string, presetId: string): Direction {
  const t = prompt.toLowerCase();
  let best: Direction | undefined, score = 0;
  for (const d of DIRECTIONS) {
    const s = d.keywords.reduce((n, k) => n + (new RegExp(`\\b${k}\\b`).test(t) ? 2 : 0), 0);
    if (s > score) { score = s; best = d; }
  }
  if (best) return best;
  return directionById(pick(PRESET_DIRECTION[presetId] ?? ['minimal', 'warm'], prompt)) ?? DIRECTIONS[3];
}

const ENTER: Record<string, Animation> = { hero: 'fade', navbar: 'none', footer: 'none', marquee: 'none' };

/** Design-only changes for one block (content untouched). */
export function restyleBlock(b: Block, d: Direction, i: number, seed: string, bgIndex: number): { props: Record<string, any>; style: Partial<Block['style']> } {
  const props: Record<string, any> = {};
  const style: Partial<Block['style']> = { animation: ENTER[b.type] ?? d.animation };
  if (b.type === 'hero') {
    props.layout = pick(d.hero, seed + i);
    style.align = ['split'].includes(props.layout) ? 'left' : ['editorial'].includes(props.layout) ? 'left' : 'center';
    style.fullHeight = ['cover', 'video', 'wave'].includes(props.layout);
    style.paddingY = props.layout === 'minimal' || props.layout === 'editorial' ? 'xl' : b.style.paddingY;
  }
  if (b.type === 'features') { props.variant = pick(d.features, seed + i); style.stagger = props.variant === 'cards' || props.variant === 'minimal'; }
  if (b.type === 'gallery') props.variant = pick(d.gallery, seed + i);
  if (b.type === 'testimonials') props.variant = pick(d.testimonials, seed + i);
  if (['features', 'testimonials', 'team', 'pricing', 'products', 'blog', 'bento'].includes(b.type)) style.stagger = style.stagger ?? true;
  if (!['navbar', 'hero', 'footer', 'cta', 'stats', 'marquee', 'countdown'].includes(b.type)) style.background = d.rhythm[bgIndex % d.rhythm.length];
  return { props, style };
}

/** Apply an art direction to a whole site (used by the generator). */
export function applyDirection(site: Site, d: Direction, seed: string, opts: { palette?: boolean } = {}): Site {
  let s: Site = structuredClone(site);
  s.theme = { ...s.theme, headingFont: d.headingFont, bodyFont: d.bodyFont, radius: d.radius, ...(opts.palette && d.palette ? d.palette : {}) };
  s = withBiz(s, { globalStyles: { ...biz(s).globalStyles, buttonStyle: d.buttonStyle, headingScale: d.headingScale, sectionSpacing: d.sectionSpacing, animations: true } });
  s.pages = s.pages.map((p, pi) => {
    let bg = 0;
    const blocks: Block[] = p.blocks.map((b, i): Block => {
      const r = restyleBlock(b, d, i + pi * 10, seed, ['navbar', 'hero', 'footer', 'cta', 'stats'].includes(b.type) ? bg : bg++);
      return { ...b, props: { ...b.props, ...(pi === 0 || b.type !== 'hero' ? r.props : {}), ...(b.type === 'hero' && pi > 0 ? { layout: pick(['centered', 'minimal'], seed + pi) } : {}) }, style: { ...b.style, ...r.style } };
    });
    if (pi === 0) {
      const heroIdx = blocks.findIndex((b) => b.type === 'hero');
      if (d.extras.includes('marquee') && heroIdx >= 0) {
        const words = (blocks.find((b) => b.type === 'features')?.props.items ?? []).map((x: any) => x.title).filter(Boolean);
        if (words.length >= 3) blocks.splice(heroIdx + 1, 0, { ...createBlock('marquee', { items: words.map((text: string, j: number) => ({ id: `mq${j}${seed.length}`, text })) }), style: { paddingY: 'none', background: 'primary' } });
      }
      if (d.extras.includes('bento')) {
        const fi = blocks.findIndex((b) => b.type === 'features');
        const f = blocks[fi];
        if (f && (f.props.items ?? []).length >= 3) {
          const items = f.props.items.slice(0, 4).map((x: any, j: number) => ({ id: x.id, title: x.title, text: x.text, image: j === 0 ? s.pages[0].blocks.find((b) => b.type === 'about')?.props.image ?? '' : '', size: j === 0 ? 'large' : j === 3 ? 'wide' : 'small' }));
          blocks[fi] = { ...createBlock('bento', { eyebrow: f.props.eyebrow, title: f.props.title, subtitle: f.props.subtitle, items }), id: f.id, style: { ...f.style, animation: d.animation, stagger: true } };
        }
      }
    }
    return { ...p, blocks };
  });
  return s;
}

/** Edit ops that restyle a page (or whole site) into a direction — content and ids preserved. */
export function redesignOps(site: Site, d: Direction, scope: { pageId?: string; blockId?: string }, seed: string): EditOp[] {
  const ops: EditOp[] = [];
  const pages: Page[] = scope.pageId ? site.pages.filter((p) => p.id === scope.pageId) : site.pages;
  for (const p of pages) {
    let bg = 0;
    p.blocks.forEach((b, i) => {
      if (scope.blockId && b.id !== scope.blockId) { if (!['navbar', 'hero', 'footer', 'cta', 'stats'].includes(b.type)) bg++; return; }
      const r = restyleBlock(b, d, i, seed, ['navbar', 'hero', 'footer', 'cta', 'stats'].includes(b.type) ? bg : bg++);
      if (Object.keys(r.props).length) ops.push({ op: 'update_props', blockId: b.id, props: r.props });
      ops.push({ op: 'update_style', blockId: b.id, style: r.style });
    });
  }
  return ops;
}

export function directionThemeOps(d: Direction, withPalette: boolean): EditOp[] {
  return [
    { op: 'update_theme', theme: { headingFont: d.headingFont, bodyFont: d.bodyFont, radius: d.radius, ...(withPalette && d.palette ? (d.palette as Record<string, string>) : {}) } },
    { op: 'update_globals', styles: { buttonStyle: d.buttonStyle, headingScale: d.headingScale, sectionSpacing: d.sectionSpacing, animations: true } },
  ];
}

/** Guidance injected into Claude prompts. */
export const DESIGN_PRINCIPLES = `Design principles you must apply like a senior agency art director:
- Hierarchy: one dominant headline per view, 6–12 words, specific to the business. Supporting copy 1–2 sentences. Eyebrows are 1–4 words.
- Typography: pair a characterful display face with a highly legible body face (e.g. Cormorant Garamond + Manrope for luxury, Fraunces + Inter Tight for editorial, Space Grotesk + Inter for bold/modern, DM Serif Display + DM Sans for warm, Inter Tight + Inter for tech). Use globalStyles.headingScale 1.05–1.2 for expressive brands.
- Colour: 60% calm neutral background, 30% structural primary, 10% accent reserved for calls to action. Ensure WCAG AA contrast.
- Rhythm: alternate section backgrounds (default / muted, with an occasional dark or primary band). Never repeat the same layout variant twice in a row.
- Composition: vary layouts — split, editorial, bento, numbered lists, masonry or carousel galleries, spotlight testimonials. Use a cinematic cover/video/3D wave hero for hospitality, events, fitness and creative brands; split or centered for services and products.
- Motion: add tasteful entrance animations (style.animation: fade-up | rise | zoom | blur | fade) and style.stagger on grids. Keep motion subtle; hero uses "fade".
- Conversion: every page ends with a clear next step (cta, booking, contact or newsletter).
- Industry tools: hospitality → booking (rooms/tables); salons/clinics/fitness → booking (appointments/classes); shops → products; churches/venues/conferences → events; educators → courses + members; real estate → collection of properties with filters.`;

export const DIRECTION_LIST = DIRECTIONS.map((d) => `${d.id}: ${d.description}`).join('\n');
