/**
 * Offline AI engine used in demo mode (no ANTHROPIC_API_KEY / no server).
 * It is intentionally rule-based and transparent — production uses Claude via /api/ai/*.
 */
import { buildSiteFromPreset } from './factory';
import { applyDirection, DIRECTIONS, directionById, directionThemeOps, pickDirection, redesignOps, restyleBlock } from './design';
import { setupBusiness } from './biz/setup';
import { biz } from './biz/defaults';
import { PRESETS, type Preset } from './presets';
import type { EditOp, EditResult } from './ops';
import type { BlockType, Site } from './types';

export function detectPreset(prompt: string): Preset {
  const t = prompt.toLowerCase();
  let best = PRESETS[3], score = 0;
  for (const p of PRESETS) {
    const s = p.keywords.reduce((n, k) => n + (t.includes(k) ? k.length : 0), 0);
    if (s > score) { score = s; best = p; }
  }
  return best;
}

export function extractName(prompt: string): string | null {
  const quoted = prompt.match(/["“']([^"”']{2,40})["”']/);
  if (quoted) return quoted[1].trim();
  const called = prompt.match(/\b(?:called|named)\s+([A-Z0-9][\w&'’.-]*(?:\s+[A-Z0-9&][\w&'’.-]*){0,4})/);
  if (called) return called[1].trim();
  const forX = prompt.match(/\bfor\s+([A-Z][\w&'’.-]*(?:\s+[A-Z&][\w&'’.-]*){0,4})/);
  if (forX) return forX[1].trim();
  return null;
}

export function extractLocation(prompt: string): string {
  const m = prompt.match(/\b(?:in|based in|located in)\s+([A-Z][a-zA-Z-]+(?:[\s,]+[A-Z][a-zA-Z-]+){0,2})/);
  return m ? m[1].replace(/,\s*$/, '').trim() : '';
}

export function localGenerate(prompt: string, ownerId: string): Site {
  const preset = detectPreset(prompt);
  const name = extractName(prompt) ?? preset.defaultName;
  const location = extractLocation(prompt);
  const base = buildSiteFromPreset(preset, { name, location, ownerId, description: prompt.slice(0, 300) });
  const direction = pickDirection(prompt, preset.id);
  const wantsPalette = direction.id === 'luxury' && !/#[0-9a-f]{6}/i.test(prompt);
  const site = applyDirection(setupBusiness(base, preset, prompt), direction, prompt, { palette: wantsPalette });
  site.business!.globalStyles.customCss = '';
  const t = prompt.toLowerCase();
  if (/\bdark\b/.test(t)) Object.assign(site.theme, { background: '#0E1622', surface: '#162233', text: '#EEF2F7' });
  const hex = prompt.match(/#[0-9a-f]{6}\b/i);
  if (hex) site.theme.accent = hex[0];
  return site;
}

const COLORS: Record<string, string> = {
  orange: '#F7882F', kumquat: '#F7882F', navy: '#1E3A5F', denim: '#1E3A5F', blue: '#2563EB', red: '#DC2626', green: '#16A34A', emerald: '#059669',
  teal: '#0D9488', purple: '#7C3AED', violet: '#7C3AED', pink: '#DB2777', gold: '#C9A227', yellow: '#EAB308', black: '#111111', brown: '#7C4A2D', grey: '#4B5563', gray: '#4B5563',
};

const SECTION_WORDS: Record<string, BlockType> = {
  testimonial: 'testimonials', testimonials: 'testimonials', review: 'testimonials', reviews: 'testimonials', faq: 'faq', faqs: 'faq', questions: 'faq',
  pricing: 'pricing', prices: 'pricing', plans: 'pricing', gallery: 'gallery', photos: 'gallery', contact: 'contact', form: 'contact', team: 'team', staff: 'team',
  stats: 'stats', numbers: 'stats', cta: 'cta', 'call to action': 'cta', video: 'video', blog: 'blog', posts: 'blog', products: 'products', shop: 'products',
  features: 'features', services: 'features', bento: 'bento', marquee: 'marquee', countdown: 'countdown', booking: 'booking', bookings: 'booking', appointments: 'booking', reservations: 'booking', events: 'events', tickets: 'events', newsletter: 'newsletter', signup: 'newsletter', search: 'search', courses: 'courses', listings: 'collection', properties: 'collection', 'member login': 'members', logos: 'logos', about: 'about', text: 'text', image: 'image', hero: 'hero', 'custom code': 'custom', html: 'custom',
};

function sectionFrom(t: string): BlockType | null {
  const keys = Object.keys(SECTION_WORDS).sort((a, b) => b.length - a.length);
  for (const k of keys) if (new RegExp(`\\b${k}\\b`).test(t)) return SECTION_WORDS[k];
  return null;
}

const punchy = (s: string) => {
  const words = s.replace(/[.!]+$/, '').split(/\s+/);
  return words.length > 7 ? words.slice(0, 7).join(' ') + '.' : s.replace(/\.?$/, '.');
};

export function localEdit(site: Site, pageId: string, instruction: string, selectedBlockId?: string | null): EditResult {
  const t = instruction.toLowerCase().trim();
  const page = site.pages.find((p) => p.id === pageId) ?? site.pages[0];
  const ops: EditOp[] = [];
  const done: string[] = [];
  const quoted = instruction.match(/["“]([^"”]+)["”]/)?.[1];
  const selected = selectedBlockId ? page.blocks.find((b) => b.id === selectedBlockId) : undefined;
  const seed = instruction + Date.now();

  // ---- Template personalisation ("Adapt this template to my business: …") ----
  const adapt = instruction.match(/^\s*adapt (?:this|the) (?:template|website|site)[^:]*:\s*([\s\S]+)/i);
  if (adapt) return adaptToBusiness(site, adapt[1].trim());

  // ---- Design-level requests (handled precisely via restyle ops; content is never rewritten) ----
  const STYLE_WORDS: Record<string, string[]> = { luxury: ['luxury', 'luxurious', 'premium', 'high-end', 'classy', 'upmarket', 'exclusive'], elegant: ['elegant', 'sophisticated', 'graceful', 'refined'], editorial: ['editorial', 'magazine'], bold: ['bold', 'vibrant', 'energetic', 'edgy', 'punchy'], minimal: ['minimal', 'minimalist', 'clean', 'simple', 'calm'], warm: ['warm', 'friendly', 'cosy', 'cozy', 'welcoming', 'inviting'], tech: ['techy', 'sleek', 'futuristic', 'high-tech', 'technical'], corporate: ['corporate', 'professional', 'businesslike', 'trustworthy'], artistic: ['artistic', 'experimental', 'creative', 'quirky', 'playful'], ecommerce: ['shoppable', 'e-commerce', 'ecommerce', 'storefront'], cinematic: ['cinematic', 'immersive', 'dramatic', 'moody'] };
  const named = DIRECTIONS.find((d) => (STYLE_WORDS[d.id] ?? []).some((k) => new RegExp(`\\b${k}\\b`).test(t)));

  // ---- Replace / upgrade the hero ----
  if (/(replace|redo|upgrade|improve|better|more impressive|stronger|new).{0,30}\bhero\b|\bhero\b.{0,30}(more impressive|stand out|better|bigger|wow)/.test(t)) {
    const hero = page.blocks.find((b) => b.type === 'hero');
    if (hero) {
      const d = named ?? DIRECTIONS.find((x) => x.headingFont === site.theme.headingFont) ?? DIRECTIONS[0];
      const options = ['cover', 'collage', 'editorial', 'wave', 'framed'].filter((l) => l !== hero.props.layout);
      const layout = (d.hero.find((l) => options.includes(l) && ['cover', 'collage', 'editorial', 'wave', 'framed', 'video'].includes(l)) ?? options[0]);
      const props: Record<string, any> = { layout };
      if (!hero.props.eyebrow) props.eyebrow = site.name;
      if (layout === 'collage') { const imgs = page.blocks.flatMap((b) => [b.props.image, ...(b.props.images ?? []).map((x: any) => x.src)]).filter((x) => typeof x === 'string' && x && x !== hero.props.image); props.image2 = imgs[0] ?? hero.props.image; props.image3 = imgs[1] ?? hero.props.image; }
      return { summary: `Replaced the hero with a ${({ cover: 'full-screen cinematic image', collage: 'layered image collage', editorial: 'magazine-style editorial', wave: 'animated 3D wave', framed: 'framed showcase' } as Record<string, string>)[layout] ?? layout} layout — same headline, text and buttons, much more presence.`, ops: [{ op: 'update_props', blockId: hero.id, props }, { op: 'update_style', blockId: hero.id, style: { fullHeight: ['cover', 'wave', 'video'].includes(layout), align: ['editorial', 'collage', 'framed'].includes(layout) ? 'left' : 'center', paddingY: 'xl', animation: 'fade' } }] };
    }
  }

  // ---- Conversion optimisation ----
  if (/conversion|convert|more (sales|bookings|leads|enquiries|sign ?ups|customers)|get more (customers|clients|bookings)/.test(t)) {
    const r: EditOp[] = []; const done2: string[] = [];
    const nav = page.blocks.find((b) => b.type === 'navbar');
    const hero = page.blocks.find((b) => b.type === 'hero');
    const ctaLabel = nav?.props.ctaLabel || hero?.props.primaryLabel || 'Get in touch';
    const ctaHref = nav?.props.ctaHref || hero?.props.primaryHref || (site.pages.find((p) => /contact/i.test(p.title))?.path ?? '/');
    const footerIdx = page.blocks.findIndex((b) => b.type === 'footer');
    const end = footerIdx >= 0 ? footerIdx : page.blocks.length;
    if (nav && !nav.props.sticky) { r.push({ op: 'update_props', blockId: nav.id, props: { sticky: true } }); done2.push('made the menu and its call-to-action stay visible while scrolling'); }
    if (hero && (!hero.props.primaryLabel || !hero.props.primaryHref)) { r.push({ op: 'update_props', blockId: hero.id, props: { primaryLabel: ctaLabel, primaryHref: ctaHref } }); done2.push('added a primary button to the hero'); }
    const heroIdx = hero ? page.blocks.indexOf(hero) : 1;
    if (!page.blocks.some((b) => b.type === 'features' && b.props.variant === 'numbered')) { r.push({ op: 'insert_block', pageId: page.id, index: heroIdx + 1, block: { type: 'features', props: { eyebrow: 'How it works', title: 'Simple from the first step', variant: 'numbered', items: [{ title: 'Get in touch', text: 'Tell us what you need — it takes a minute.' }, { title: 'Get a clear plan', text: 'We confirm the details, timing and price.' }, { title: 'Done properly', text: 'We deliver and follow up to make sure you’re happy.' }].map((x) => ({ ...x, icon: '' })) } } }); done2.push('added a “how it works” section near the top to remove uncertainty'); }
    if (!page.blocks.some((b) => b.type === 'testimonials')) { r.push({ op: 'insert_block', pageId: page.id, index: end, block: { type: 'testimonials', props: { title: 'What clients say', items: [1, 2, 3].map(() => ({ quote: 'Paste a real review from a customer here (with their permission).', name: 'Customer name', role: 'Where they’re from', avatar: '' })) }, style: { hidden: true } } }); done2.push('added a reviews section (hidden until you paste real reviews — social proof is one of the biggest conversion boosters)'); }
    if (!page.blocks.some((b) => b.type === 'faq')) { r.push({ op: 'insert_block', pageId: page.id, index: end, block: { type: 'faq' } }); done2.push('added an FAQ to answer objections before they stop people'); }
    if (!page.blocks.some((b) => ['cta', 'contact', 'booking', 'newsletter'].includes(b.type))) { r.push({ op: 'insert_block', pageId: page.id, index: end, block: { type: 'cta', props: { title: 'Ready when you are', text: 'It only takes a minute to get started.', buttonLabel: ctaLabel, buttonHref: ctaHref, variant: 'boxed' } } }); done2.push('ended the page with a clear call to action'); }
    if (!r.length) return { summary: `“${page.title}” already has the key conversion elements (visible call to action, process, FAQ, proof and a closing call to action). Next: add real reviews and test a sharper headline.`, ops: [] };
    return { summary: `Improved “${page.title}” for conversions: ${done2.join('; ')}. No fake reviews or numbers were added.`, ops: r };
  }

  // ---- Complete homepage / page redesign (structure + style, content kept) ----
  if (/(complete(ly)?|total(ly)?|full|entire(ly)?) (re-?design|new look|makeover)|re-?design (the |my )?(whole |entire )?(home ?page|page) completely/.test(t)) {
    const others = DIRECTIONS.filter((d) => d.headingFont !== site.theme.headingFont);
    const d = named ?? others[Math.floor(Math.random() * others.length)] ?? DIRECTIONS[0];
    const r: EditOp[] = [...directionThemeOps(d, !!d.palette && Math.random() > 0.5), ...redesignOps(site, d, { pageId: page.id }, seed)];
    const hero = page.blocks.find((b) => b.type === 'hero');
    const impressive = d.hero.find((l) => l !== hero?.props.layout) ?? d.hero[0];
    if (hero) r.push({ op: 'update_props', blockId: hero.id, props: { layout: impressive } }, { op: 'update_style', blockId: hero.id, style: { fullHeight: ['cover', 'wave', 'video'].includes(impressive), paddingY: 'xl' } });
    // Re-order the middle for a fresh narrative: story earlier, proof later.
    const mid = page.blocks.filter((b) => !['navbar', 'hero', 'footer'].includes(b.type));
    const about = mid.find((b) => b.type === 'about');
    if (about && hero) r.push({ op: 'move_block', blockId: about.id, toIndex: page.blocks.indexOf(hero) + 1 });
    if (d.extras.includes('marquee') && !page.blocks.some((b) => b.type === 'marquee') && hero) {
      const words = (page.blocks.find((b) => b.type === 'features')?.props.items ?? []).map((x: any) => x.title).filter(Boolean);
      if (words.length >= 3) r.push({ op: 'insert_block', pageId: page.id, index: page.blocks.indexOf(hero) + 1, block: { type: 'marquee', props: { items: words.map((text: string) => ({ text })) }, style: { paddingY: 'none', background: 'primary' } } });
    }
    return { summary: `Completely redesigned “${page.title}” in ${/^[aeiou]/i.test(d.name) ? "an" : "a"} ${d.name.toLowerCase()} direction: new type pairing, a ${impressive} hero, a re-ordered story, new section layouts, rhythm and motion. Every headline, paragraph and image you wrote is kept.`, ops: r };
  }
  const current = biz(site).globalStyles;
  if (/redesign|re-design|new look|refresh the (design|look)|make (it|this|my).*(look|feel) (better|professional|modern)/.test(t) || (named && /(look|feel|make|style|more)/.test(t))) {
    const others = DIRECTIONS.filter((d) => d.headingFont !== site.theme.headingFont);
    const d = named ?? others[Math.floor(Math.random() * others.length)] ?? DIRECTIONS[0];
    const wholeSite = /(whole|entire|all|every) (site|website|page)|website|site-wide/.test(t) || (!!named && !/this (page|section)|homepage|home page/.test(t));
    const scope = selected && /this|section|selected/.test(t) ? { blockId: selected.id, pageId: page.id } : wholeSite ? {} : { pageId: page.id };
    const r = [...(scope.blockId ? [] : directionThemeOps(d, d.id === 'luxury' && /luxur|premium|elegant/.test(t))), ...redesignOps(site, d, scope, seed)];
    return { summary: `Redesigned ${scope.blockId ? 'the selected section' : scope.pageId ? `the ${page.title} page` : 'your whole site'} in ${/^[aeiou]/i.test(d.name) ? "an" : "a"} ${d.name.toLowerCase()} direction — ${d.description.charAt(0).toLowerCase() + d.description.slice(1)} Your text, images and structure are unchanged.`, ops: r };
  }
  if (/(improve|better|fix|refine).*(typograph|type|font|spacing|whitespace|hierarchy)|typograph|more (white ?space|breathing)/.test(t)) {
    const d = directionById(site.theme.headingFont === 'Fraunces' ? 'editorial' : 'luxury')!;
    const pairing = /font|typograph|type/.test(t) ? [{ op: 'update_theme' as const, theme: { headingFont: d.headingFont, bodyFont: d.bodyFont } }] : [];
    return { summary: `Improved the typography and rhythm: ${pairing.length ? `${d.headingFont} headings with ${d.bodyFont} body text, ` : ''}a slightly larger heading scale and more generous section spacing for clearer hierarchy.`, ops: [...pairing, { op: 'update_globals', styles: { headingScale: Math.min(1.2, (current.headingScale || 1) + 0.08), sectionSpacing: Math.min(1.3, (current.sectionSpacing || 1) + 0.12) } }] };
  }
  if (/optimi[sz]e.*mobile|mobile[- ]friendly|better on (phones|mobile)|fix mobile|mobile.{0,30}(better|improve|nicer)|improve.{0,20}(mobile|phone)/.test(t)) {
    const r: EditOp[] = [];
    for (const b of page.blocks) {
      const style: Record<string, any> = {};
      if (['xl', 'lg'].includes(b.style.paddingY ?? '')) style.paddingY = 'md';
      if (['gallery'].includes(b.type)) style.columns = 2;
      if (['features', 'testimonials', 'team', 'pricing', 'products', 'blog', 'collection', 'courses'].includes(b.type)) style.columns = 1;
      if (b.type === 'logos') style.hidden = true;
      if (b.type === 'hero' || b.type === 'cta') style.align = 'center';
      if (Object.keys(style).length) r.push({ op: 'update_responsive', blockId: b.id, bp: 'mobile', style });
      if (['features', 'testimonials', 'team', 'pricing', 'products', 'blog', 'collection', 'courses', 'gallery'].includes(b.type)) r.push({ op: 'update_responsive', blockId: b.id, bp: 'tablet', style: { columns: 2 } });
    }
    return { summary: `Optimised “${page.title}” for phones and tablets: tighter section spacing, single-column cards on phones, two-column grids on tablets, two-column galleries, centred heroes and the logo strip hidden on small screens. Desktop is untouched — switch to the mobile preview to see it.`, ops: r };
  }
  if (/(animated|animate|animation|motion|3d|moving).*(hero|header|banner)|hero.*(animat|3d|video|moving)/.test(t)) {
    const hero = page.blocks.find((b) => b.type === 'hero');
    if (hero) return { summary: `Gave the hero ${/video/.test(t) ? 'a video background (add your video URL in the inspector)' : 'an animated 3D flow-wave background'} with a cinematic full-height layout.`, ops: [{ op: 'update_props', blockId: hero.id, props: { layout: /video/.test(t) ? 'video' : 'wave' } }, { op: 'update_style', blockId: hero.id, style: { fullHeight: true, align: 'center', animation: 'fade' } }] };
  }
  if (/(add|more|turn on|enable).*(animation|motion|transition)s?|animate (it|the site|everything|sections)/.test(t)) {
    const d = DIRECTIONS.find((x) => x.headingFont === site.theme.headingFont) ?? DIRECTIONS[1];
    const r: EditOp[] = page.blocks.filter((b) => !['navbar', 'footer'].includes(b.type)).map((b, i) => ({ op: 'update_style' as const, blockId: b.id, style: { animation: restyleBlock(b, d, i, seed, i).style.animation, stagger: ['features', 'testimonials', 'team', 'pricing', 'products', 'bento', 'blog'].includes(b.type) } }));
    return { summary: `Added scroll-triggered entrance animations (${d.animation}) with staggered grids across “${page.title}”. Visitors who prefer reduced motion see a still page.`, ops: [...r, { op: 'update_globals', styles: { animations: true } }] };
  }

  // Theme / colour changes
  if (/dark (mode|theme)|make it dark|darker/.test(t)) {
    ops.push({ op: 'update_theme', theme: { background: '#0E1622', surface: '#162233', text: '#EEF2F7' } }); done.push('switched the site to a dark theme');
  } else if (/light (mode|theme)|make it light|lighter/.test(t)) {
    ops.push({ op: 'update_theme', theme: { background: '#FFFFFF', surface: '#F5F2EC', text: '#16202C' } }); done.push('switched to a light theme');
  }
  const colourMatch = t.match(/(primary|brand|main|accent|button|highlight)?\s*colou?r[s]?\s*(?:to|=|:)?\s*(#[0-9a-f]{6}|\w+)/) || t.match(/make (?:it|the site|everything) (\w+)\b/);
  if (colourMatch) {
    const raw = colourMatch[colourMatch.length - 1];
    const hex = raw.startsWith('#') ? raw : COLORS[raw];
    if (hex) {
      const key = /accent|button|highlight/.test(colourMatch[0]) ? 'accent' : 'primary';
      ops.push({ op: 'update_theme', theme: { [key]: hex } }); done.push(`set the ${key} colour to ${raw}`);
    }
  }
  if (/(more )?(playful|friendly|fun)/.test(t)) { ops.push({ op: 'update_theme', theme: { radius: 'full', headingFont: 'Poppins' } }); done.push('made the style rounder and more playful'); }
  if (/(more )?(minimal|clean|modern)/.test(t) && !/add|remove/.test(t)) { ops.push({ op: 'update_theme', theme: { radius: 'sm', headingFont: 'Inter Tight' } }); done.push('gave it a cleaner, modern type style'); }
  if (/(luxury|elegant|premium|classy)/.test(t)) { ops.push({ op: 'update_theme', theme: { headingFont: 'Fraunces', radius: 'none' } }); done.push('applied an elegant serif style'); }

  // Add page
  const addPage = instruction.match(/add (?:a |an )?(?:new )?page (?:called |named |for )?["“]?([\w &'-]+?)["”]?$/i);
  if (addPage) {
    const title = addPage[1].trim().replace(/\b\w/g, (c) => c.toUpperCase());
    ops.push({ op: 'add_page', title, blocks: [{ type: 'navbar', props: { brand: site.name } }, { type: 'hero', props: { title, subtitle: `Everything about ${title.toLowerCase()} at ${site.name}.`, layout: 'centered', primaryLabel: '', secondaryLabel: '' }, style: { align: 'center', background: 'muted', paddingY: 'lg' } }, { type: 'text', props: { title: `About ${title}`, body: 'Add your content here.' } }, { type: 'footer', props: { brand: site.name } }] });
    done.push(`added a “${title}” page`);
  } else if (/\b(add|insert|include|put)\b/.test(t)) {
    const type = sectionFrom(t);
    if (type) {
      const footerIdx = page.blocks.findIndex((b) => b.type === 'footer');
      let index = footerIdx >= 0 ? footerIdx : page.blocks.length;
      if (selected && /(after|below) (this|it|selected)/.test(t)) index = page.blocks.indexOf(selected) + 1;
      if (/\b(top|beginning|start)\b/.test(t)) index = page.blocks[0]?.type === 'navbar' ? 1 : 0;
      ops.push({ op: 'insert_block', pageId: page.id, index, block: { type } });
      done.push(`added a ${type} section`);
    }
  } else if (/\b(remove|delete)\b/.test(t)) {
    const type = sectionFrom(t);
    const target = /this|selected/.test(t) ? selected : page.blocks.find((b) => b.type === type);
    if (target) { ops.push({ op: 'remove_block', blockId: target.id }); done.push(`removed the ${target.type} section`); }
  }

  // Copy changes
  const hero = page.blocks.find((b) => b.type === 'hero');
  if (/(headline|title|heading)/.test(t) && !addPage) {
    const target = selected && 'title' in selected.props ? selected : hero;
    if (target) {
      const value = quoted ?? (/(short|punch|snappy|bold)/.test(t) ? punchy(target.props.title) : null);
      if (value) { ops.push({ op: 'update_props', blockId: target.id, props: { title: value } }); done.push('updated the headline'); }
    }
  }
  if (selected && /(shorter|shorten|concise|trim)/.test(t)) {
    const props: Record<string, any> = {};
    for (const k of ['subtitle', 'text', 'body']) if (typeof selected.props[k] === 'string') props[k] = selected.props[k].split(/(?<=\.)\s/)[0];
    if (Object.keys(props).length) { ops.push({ op: 'update_props', blockId: selected.id, props }); done.push('tightened the copy in the selected section'); }
  }
  if (/(button|cta)\s*(text|label)?\s*(to|say|=)/.test(t) && quoted) {
    const target = selected ?? hero;
    if (target) {
      const key = ['primaryLabel', 'buttonLabel', 'ctaLabel', 'submitLabel'].find((k) => k in target.props);
      if (key) { ops.push({ op: 'update_props', blockId: target.id, props: { [key]: quoted } }); done.push('changed the button text'); }
    }
  }
  if (selected && /(center|centre)/.test(t)) { ops.push({ op: 'update_style', blockId: selected.id, style: { align: 'center' } }); done.push('centred the section'); }
  if (selected && /(left[- ]align|align left)/.test(t)) { ops.push({ op: 'update_style', blockId: selected.id, style: { align: 'left' } }); done.push('left-aligned the section'); }
  if (selected && /(more space|more padding|spacious)/.test(t)) { ops.push({ op: 'update_style', blockId: selected.id, style: { paddingY: 'xl' } }); done.push('added more breathing room'); }
  if (selected && /(dark background|background dark)/.test(t)) { ops.push({ op: 'update_style', blockId: selected.id, style: { background: 'dark' } }); done.push('gave the section a dark background'); }
  if (/rename (the )?site (to )?/.test(t) && quoted) { ops.push({ op: 'rename_site', name: quoted }); done.push(`renamed the site to “${quoted}”`); }
  if (/seo|meta description/.test(t)) {
    ops.push({ op: 'update_seo', pageId: page.id, seo: { title: `${page.title === 'Home' ? site.name : page.title + ' | ' + site.name}`, description: (hero?.props.subtitle ?? site.description).slice(0, 155) } });
    done.push('wrote an SEO title and description for this page');
  }

  if (!ops.length) {
    return { summary: 'Demo mode understands commands like: “completely redesign my homepage”, “make this website look more luxurious”, “improve the typography and spacing”, “add an animated hero section”, “optimise my website for mobile”, “add a booking section”, “make the primary colour green” or “add a page called Events”. Select a section and say “redesign this section” to focus on it. Connect your Claude API key for unlimited natural-language editing.', ops: [] };
  }
  return { summary: `Done — I ${done.join(', ')}. Everything else is untouched.`, ops };
}


/**
 * Offline personalisation of a template for a business brief. Keeps the layout, design and imagery;
 * updates the name, headline copy, story and SEO. With a Claude key, the server rewrites every section.
 */
export function adaptToBusiness(site: Site, brief: string): EditResult {
  const ops: EditOp[] = [];
  const clean = brief.replace(/\s+/g, ' ').trim();
  const name = clean.match(/["“]([^"”]{2,60})["”]/)?.[1] ?? clean.match(/\bcalled ([A-Z][\w&'’.-]*(?: [A-Z&][\w&'’.-]*){0,4})/)?.[1];
  const loc = clean.match(/\b(?:in|based in|from) ([A-Z][a-zA-Z-]+(?: [A-Z][a-zA-Z-]+)?)/)?.[1];
  const sentence = (clean.match(/^[^.!?]+[.!?]?/)?.[0] ?? clean).slice(0, 220);
  const oldName = site.name;
  if (name && name !== oldName) {
    ops.push({ op: 'rename_site', name });
    site.pages.forEach((p) => p.blocks.forEach((b) => {
      if ((b.type === 'navbar' || b.type === 'footer') && b.props.brand === oldName) ops.push({ op: 'update_props', blockId: b.id, props: { brand: name, ...(b.type === 'footer' ? { copyright: String(b.props.copyright ?? '').split(oldName).join(name) } : {}) } });
    }));
  }
  const home = site.pages[0];
  const hero = home.blocks.find((b) => b.type === 'hero');
  if (hero) ops.push({ op: 'update_props', blockId: hero.id, props: { subtitle: sentence.endsWith('.') ? sentence : sentence + '.', ...(loc && hero.props.eyebrow ? {} : loc ? { eyebrow: loc } : {}) } });
  const story = home.blocks.find((b) => b.type === 'about');
  if (story) ops.push({ op: 'update_props', blockId: story.id, props: { text: `${clean}${/[.!?]$/.test(clean) ? '' : '.'} We’d love to welcome you${loc ? ` in ${loc}` : ''}.` } });
  site.pages.forEach((p) => p.blocks.forEach((b) => {
    if (b.type === 'contact' && loc) ops.push({ op: 'update_props', blockId: b.id, props: { address: loc } });
  }));
  ops.push({ op: 'update_seo', pageId: home.id, seo: { title: `${name ?? oldName}${loc ? ` | ${loc}` : ''}`, description: clean.slice(0, 158) } });
  return { summary: `Personalised the template for ${name ?? 'your business'}${loc ? ` in ${loc}` : ''}: name, headline, story and SEO. The layout and design are unchanged.`, ops };
}
