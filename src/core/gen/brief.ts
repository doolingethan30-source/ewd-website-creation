/**
 * Stage 1 — Understand the prompt. Converts a free-text description into a structured website
 * brief. Claude does this on the server; the deterministic extractor below powers demo mode and
 * fills gaps. Every assumption made for missing details is recorded so the user can see it.
 */
import { z } from 'zod';
import { DIRECTIONS } from '../design';
import { COLOR_WORDS } from './palette';
import { INDUSTRIES, industryById, type Feature, type IndustryId } from './industries';

const FEATURES = ['booking', 'shop', 'events', 'blog', 'menu', 'gallery', 'pricing', 'courses', 'members', 'listings', 'newsletter', 'faq', 'team', 'process'] as const;
const INDUSTRY_IDS = INDUSTRIES.map((i) => i.id) as [IndustryId, ...IndustryId[]];

export const BriefSchema = z.object({
  name: z.string().min(1).max(80),
  industry: z.enum(INDUSTRY_IDS),
  businessType: z.string().max(80),
  location: z.string().max(80).default(''),
  audience: z.string().max(200),
  objectives: z.array(z.string().max(120)).min(1).max(5),
  personality: z.array(z.string().max(30)).min(1).max(5),
  style: z.string().max(40).nullable().default(null), // requested art direction id, if any
  colours: z.object({ base: z.string().nullable().default(null), accent: z.string().nullable().default(null), dark: z.boolean().default(false) }).default({ base: null, accent: null, dark: false }),
  features: z.array(z.enum(FEATURES)).max(10),
  pages: z.array(z.string().max(40)).max(10).default([]), // extra pages explicitly asked for
  offerings: z.array(z.string().max(80)).max(8).default([]), // named products/services from the prompt
  tone: z.string().max(60).default('confident and warm'),
  language: z.string().max(10).default('en'),
  assumptions: z.array(z.string().max(160)).max(8).default([]),
});
export type Brief = z.infer<typeof BriefSchema>;

const has = (t: string, words: string[]) => words.some((w) => new RegExp(`(^|[^a-z])${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z]|$)`).test(t));

export function detectIndustry(prompt: string): { id: IndustryId; confident: boolean } {
  const t = prompt.toLowerCase();
  let best: IndustryId = 'professional', score = 0;
  for (const i of INDUSTRIES) {
    const s = i.keywords.reduce((n, k) => n + (has(t, [k]) ? k.length + 4 : 0), 0);
    if (s > score) { score = s; best = i.id; }
  }
  return { id: best, confident: score > 0 };
}

export function extractName(prompt: string): string | null {
  const quoted = prompt.match(/["“‘']([^"”’']{2,40})["”’']/);
  if (quoted) return quoted[1].trim();
  const called = prompt.match(/\b(?:called|named)\s+([A-Z0-9][\w&'’.-]*(?:\s+(?:[A-Z0-9&][\w&'’.-]*|of|and|the|de|du|la)){0,4})/);
  if (called) return called[1].trim().replace(/\s+(in|for|based|located)$/i, '');
  const forX = prompt.match(/\bfor\s+([A-Z][\w&'’.-]*(?:\s+[A-Z&][\w&'’.-]*){0,4})/);
  if (forX && !/^(A|An|The|My|Our)$/.test(forX[1])) return forX[1].trim();
  return null;
}

export function extractLocation(prompt: string): string {
  const m = prompt.match(/\b(?:in|based in|located in|from|serving)\s+([A-Z][a-zA-Z'-]+(?:[\s,]+(?!And\b|For\b|With\b)[A-Z][a-zA-Z'-]+){0,2})/);
  return m ? m[1].replace(/,\s*$/, '').trim() : '';
}

const DEFAULT_NAMES: Record<IndustryId, string> = {
  restaurant: 'Ember & Oak', hotel: 'The Linden House', church: 'Grace Community Church', realestate: 'Keystone Properties', store: 'Common Goods', agency: 'Northbound Studio',
  gym: 'Forge Fitness', medical: 'Riverside Family Practice', school: 'Brightwood Academy', construction: 'Bedrock Builders', beauty: 'Atelier Glow', photography: 'Lumen Photography',
  saas: 'Flowline', professional: 'Clearpath Advisory', events: 'Solstice Festival', travel: 'Wild Horizon Tours',
};

/** Deterministic brief extraction used in demo mode and to fill gaps in AI output. */
export function localBrief(prompt: string): Brief {
  const t = prompt.toLowerCase();
  const ind = detectIndustry(prompt);
  const pack = industryById(ind.id);
  const assumptions: string[] = [];
  const name = extractName(prompt);
  if (!name) assumptions.push(`No business name given — used “${DEFAULT_NAMES[ind.id]}”. Rename it anytime.`);
  if (!ind.confident) assumptions.push('Business type wasn’t clear — built a professional services site you can adapt.');
  const location = extractLocation(prompt);
  if (!location) assumptions.push('No location given — copy is written without a town. Add it in the editor or SEO settings.');

  const style = DIRECTIONS.find((d) => d.keywords.some((k) => has(t, [k])) && /(style|look|feel|vibe|aesthetic|design|luxur|elegant|minimal|modern|bold|dark|cinematic|editorial|playful|corporate|warm)/.test(t))?.id ?? null;
  if (!style) assumptions.push(`No visual style requested — chose a direction that suits a ${pack.label.toLowerCase()}.`);

  const hexes = prompt.match(/#[0-9a-f]{6}\b/gi) ?? [];
  const words = Object.keys(COLOR_WORDS).filter((w) => has(t, [w]) && !['white', 'black'].includes(w));
  const base = hexes[0] ?? (words[0] ? COLOR_WORDS[words[0]] : null);
  const accent = hexes[1] ?? (words[1] ? COLOR_WORDS[words[1]] : null);
  const dark = has(t, ['dark', 'black background', 'moody', 'night']);

  const features = new Set<Feature>(pack.features);
  const add = (f: Feature, kw: string[]) => { if (has(t, kw)) features.add(f); };
  add('booking', ['book', 'booking', 'bookings', 'appointment', 'appointments', 'reservation', 'reservations', 'reserve', 'schedule']);
  if (/(online (shop|store)|web ?shop|e-?commerce|sell(s|ing)? (products|online|our)|shop online|online orders|merch|buy online)/.test(t) || (/\b(shop|store)\b/.test(t) && !/(coffee|barber|tattoo|repair|flower|bike|pawn|thrift|charity) (shop|store)/.test(t) && ind.id === 'store')) features.add('shop');
  add('events', ['event', 'events', 'tickets', 'rsvp', 'conference', 'concert']);
  add('blog', ['blog', 'news', 'articles', 'sermons', 'podcast', 'insights']);
  add('gallery', ['gallery', 'portfolio', 'photos', 'pictures']);
  add('pricing', ['pricing', 'prices', 'packages', 'rates', 'plans', 'membership']);
  add('courses', ['course', 'courses', 'lessons', 'online learning']);
  add('members', ['members', 'membership area', 'login', 'members-only']);
  add('listings', ['listings', 'properties', 'catalogue', 'directory']);
  add('newsletter', ['newsletter', 'mailing list', 'subscribe']);
  add('team', ['team', 'staff', 'coaches', 'doctors', 'stylists']);

  const offerings = Array.from(prompt.matchAll(/\b(?:offer(?:s|ing)?|sell(?:s|ing)?|specialis(?:e|ing) in|specializ(?:e|ing) in)\s+([^.;]+)/gi))
    .flatMap((m) => m[1].split(/,|\band\b/).map((x) => x.trim()).filter((x) => x.length > 2 && x.length < 60)).slice(0, 6);

  const audienceMatch = prompt.match(/\bfor\s+((?:young|busy|local|small|families|parents|students|professionals|couples|travellers|tourists|kids|children|teens|women|men|businesses|startups|seniors)[^.,;]{0,60})/i);
  return {
    name: name ?? DEFAULT_NAMES[ind.id], industry: ind.id, businessType: pack.label, location,
    audience: audienceMatch ? audienceMatch[1].trim() : pack.audience, objectives: pack.goals, personality: pack.personality,
    style, colours: { base, accent, dark }, features: Array.from(features).slice(0, 10), pages: [], offerings,
    tone: has(t, ['fun', 'playful', 'quirky']) ? 'playful and upbeat' : has(t, ['luxury', 'premium', 'exclusive', 'elegant']) ? 'refined and assured' : has(t, ['corporate', 'professional', 'law', 'finance']) ? 'clear and authoritative' : 'confident and warm',
    language: has(t, ['afrikaans']) ? 'af' : 'en', assumptions: assumptions.slice(0, 8),
  };
}
