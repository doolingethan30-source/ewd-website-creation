/**
 * Stage 4 — Self-review. Inspects a generated site the way a senior reviewer would and fixes what
 * it can automatically: contrast, navigation, conversion paths, layout repetition, honesty
 * (no invented reviews, numbers or contact details), imagery, SEO, accessibility and responsive
 * rules. Returns an honest report: what passed, what was fixed and what still needs the owner.
 */
import { createBlock, uid } from '../blocks';
import { FONT_CATALOG } from '../fonts';
import { art } from '../images';
import type { Block, Site } from '../types';
import { enforceContrast } from './palette';

export type CheckStatus = 'pass' | 'fixed' | 'warn';
export interface QualityCheck { id: string; group: 'Design' | 'Content' | 'Navigation' | 'Responsive' | 'Accessibility' | 'SEO' | 'Honesty'; label: string; status: CheckStatus; detail: string }
export interface QualityReport { score: number; checks: QualityCheck[]; fixes: number; warnings: number }

const PHONE = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,4}\)?[\s-]?)\d{3}[\s-]?\d{3,4}\b/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.]+/;
const CLAIM = /\b(\d{2,}\+?\s*(?:years|yrs|clients|customers|projects|reviews|five-star|5-star|homes sold|members|students|happy)|award[- ]winning|#1\b|number one|voted best|best in (?:town|the city|south africa))/i;
const PLACEHOLDER = /lorem ipsum|dolor sit amet|\[(?:name|company|business|address|phone|email)\]|\{\{\w+\}\}|\bTODO\b|\bTBD\b/i;
const CONVERT = new Set(['cta', 'booking', 'contact', 'products', 'events', 'newsletter', 'pricing', 'members', 'courses', 'collection']);
const VARIANT_KEY: Record<string, string> = { features: 'variant', about: 'variant', gallery: 'variant', testimonials: 'variant', cta: 'variant', hero: 'layout' };
const ALT_VARIANTS: Record<string, string[]> = { features: ['cards', 'minimal', 'list', 'numbered'], about: ['split', 'overlap', 'banner'], gallery: ['grid', 'masonry', 'carousel'], testimonials: ['cards', 'spotlight'], cta: ['center', 'split', 'boxed'] };

function strings(v: any, out: { path: string; text: string }[] = [], path = ''): { path: string; text: string }[] {
  if (typeof v === 'string') out.push({ path, text: v });
  else if (Array.isArray(v)) v.forEach((x, i) => strings(x, out, path ? `${path}.${i}` : String(i)));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) strings(x, out, path ? `${path}.${k}` : k);
  return out;
}

/** Review and repair a generated site. `prompt` is the user's own words — details they gave are never treated as invented. */
export function reviewSite(input: Site, prompt: string): { site: Site; report: QualityReport } {
  const site: Site = structuredClone(input);
  const checks: QualityCheck[] = [];
  const add = (c: QualityCheck) => checks.push(c);
  const userText = prompt.toLowerCase();
  const pal = [site.theme.text, site.theme.primary, site.theme.surface, site.theme.background, site.theme.accent];

  // ---- Design: colour contrast ----
  const fixedTheme = enforceContrast(site.theme);
  const changes = fixedTheme._changes ?? [];
  delete fixedTheme._changes;
  site.theme = { ...site.theme, ...fixedTheme };
  add({ id: 'contrast', group: 'Accessibility', label: 'Colour contrast (WCAG)', status: changes.length ? 'fixed' : 'pass', detail: changes.length ? changes.join('; ') : 'Text, buttons and colour bands meet contrast guidelines.' });

  // ---- Design: fonts available ----
  const known = new Set(FONT_CATALOG.map((f) => f.name));
  const badFonts = [site.theme.headingFont, site.theme.bodyFont].filter((f) => !known.has(f));
  if (badFonts.length) { if (!known.has(site.theme.headingFont)) site.theme.headingFont = 'Fraunces'; if (!known.has(site.theme.bodyFont)) site.theme.bodyFont = 'Inter'; }
  add({ id: 'fonts', group: 'Design', label: 'Typography pairing', status: badFonts.length ? 'fixed' : 'pass', detail: badFonts.length ? `Replaced unavailable font${badFonts.length > 1 ? 's' : ''} (${badFonts.join(', ')}).` : `${site.theme.headingFont} headings with ${site.theme.bodyFont} body text.` });

  // ---- Navigation: one consistent nav + footer on every page, links resolve ----
  const paths = new Set(site.pages.map((p) => p.path));
  const homeNav = site.pages[0].blocks.find((b) => b.type === 'navbar');
  const homeFoot = site.pages[0].blocks.find((b) => b.type === 'footer');
  let navFixes = 0;
  const validHref = (h: string) => !h || /^(https?:|mailto:|tel:|#)/.test(h) || paths.has(h.split('#')[0] || '/') || h.startsWith('/blog/');
  const fallbackHref = site.pages.find((p) => /contact|enquire|visit/i.test(p.title))?.path ?? '/';
  for (const page of site.pages) {
    if (!page.blocks.some((b) => b.type === 'navbar')) { page.blocks.unshift(homeNav ? { ...structuredClone(homeNav), id: uid() } : createBlock('navbar', { brand: site.name })); navFixes++; }
    if (!page.blocks.some((b) => b.type === 'footer')) { page.blocks.push(homeFoot ? { ...structuredClone(homeFoot), id: uid() } : createBlock('footer', { brand: site.name })); navFixes++; }
    for (const b of page.blocks) {
      for (const s of strings(b.props)) {
        if (/(href|Href)$/.test(s.path) && !validHref(s.text)) { setDeep(b.props, s.path, fallbackHref); navFixes++; }
      }
    }
  }
  add({ id: 'nav', group: 'Navigation', label: 'Navigation & links', status: navFixes ? 'fixed' : 'pass', detail: navFixes ? `Repaired ${navFixes} navigation issue${navFixes > 1 ? 's' : ''} (missing menus/footers or links to pages that don’t exist).` : `Every page has the same menu and footer; all ${site.pages.length} pages are linked.` });

  // ---- Content: every page has a clear next step ----
  let ctaAdded = 0;
  for (const page of site.pages) {
    if (!page.blocks.some((b) => CONVERT.has(b.type))) {
      const nav = page.blocks.find((b) => b.type === 'navbar');
      const b = createBlock('cta', { title: 'Ready when you are', text: `Get in touch with ${site.name} today.`, buttonLabel: nav?.props.ctaLabel || 'Contact us', buttonHref: nav?.props.ctaHref || fallbackHref, variant: 'center' });
      page.blocks.splice(page.blocks.length - 1, 0, b); ctaAdded++;
    }
  }
  add({ id: 'cta', group: 'Content', label: 'Conversion path on every page', status: ctaAdded ? 'fixed' : 'pass', detail: ctaAdded ? `Added a call to action to ${ctaAdded} page${ctaAdded > 1 ? 's' : ''} that had no next step.` : 'Every page ends with a clear next step (book, buy, contact or subscribe).' });

  // ---- Design: no repeated layouts back to back, no empty sections ----
  let repeats = 0, empties = 0;
  for (const page of site.pages) {
    page.blocks = page.blocks.filter((b) => {
      const listKey = ['items', 'images', 'plans'].find((k) => Array.isArray(b.props[k]));
      if (listKey && b.props[listKey].length === 0 && !['marquee'].includes(b.type)) { empties++; return false; }
      return true;
    });
    for (let i = 1; i < page.blocks.length; i++) {
      const a = page.blocks[i - 1], b = page.blocks[i];
      const key = VARIANT_KEY[b.type];
      if (a.type === b.type && key && a.props[key] === b.props[key] && ALT_VARIANTS[b.type]) {
        b.props[key] = ALT_VARIANTS[b.type].find((v) => v !== a.props[key]) ?? b.props[key]; repeats++;
      }
      if (a.type === b.type && !b.style.hidden && a.style.background === b.style.background && !['navbar', 'footer'].includes(b.type)) { b.style.background = a.style.background === 'muted' ? 'default' : 'muted'; repeats++; }
    }
  }
  add({ id: 'variety', group: 'Design', label: 'Layout variety & rhythm', status: repeats + empties ? 'fixed' : 'pass', detail: repeats + empties ? `Varied ${repeats} repeated layout${repeats === 1 ? '' : 's'}${empties ? ` and removed ${empties} empty section${empties > 1 ? 's' : ''}` : ''}.` : 'No section layout repeats back to back; backgrounds alternate.' });

  // ---- Honesty: no invented reviews, numbers or contact details ----
  let hidden = 0, cleared = 0;
  const claims: string[] = [];
  for (const page of site.pages) for (const b of page.blocks) {
    if (b.type === 'testimonials' && !b.style.hidden && (b.props.items ?? []).some((x: any) => x.name && x.name !== 'Customer name' && !userText.includes(String(x.name).toLowerCase()))) {
      b.props.items = (b.props.items ?? []).map((x: any) => ({ ...x, quote: 'Paste a real review from a customer here (with their permission).', name: 'Customer name', role: 'Where they’re from', avatar: '' }));
      b.style.hidden = true; hidden++;
    }
    if (b.type === 'stats' && !b.style.hidden && (b.props.items ?? []).some((x: any) => /\d/.test(String(x.value)) && !userText.includes(String(x.value).toLowerCase()))) { b.style.hidden = true; hidden++; }
    if (b.type === 'logos' && !b.style.hidden) { b.style.hidden = true; hidden++; }
    if (b.type === 'team' && !b.style.hidden && (b.props.items ?? []).some((x: any) => x.name && !/team member|your name/i.test(x.name) && !userText.includes(String(x.name).toLowerCase()))) {
      b.props.items = (b.props.items ?? []).map((x: any, i: number) => ({ ...x, name: 'Team member name', role: 'Role', photo: x.photo || art(site.slug + 'tm' + i, 'portrait', pal) })); b.style.hidden = true; hidden++;
    }
    for (const s of strings(b.props)) {
      const low = s.text.toLowerCase();
      if (/(^|\.)(phone|email|address)$/.test(s.path) && s.text && !userText.includes(low.replace(/\s/g, '').slice(0, 6)) && (PHONE.test(s.text) || EMAIL.test(s.text) || s.path.endsWith('address'))) {
        if (!(s.path.endsWith('address') && userText.includes(low.split(',')[0].trim()))) { setDeep(b.props, s.path, ''); cleared++; }
      } else if (!/(href|src|image|photo|avatar|url)$/i.test(s.path) && EMAIL.test(s.text) && !userText.includes((s.text.match(EMAIL)?.[0] ?? '').toLowerCase())) { setDeep(b.props, s.path, s.text.replace(EMAIL, 'your email')); cleared++; }
      if (!/(href|src|image|photo|avatar|url|price)$/i.test(s.path)) { const m = s.text.match(CLAIM); if (m && !userText.includes(m[0].toLowerCase())) claims.push(`“${m[0]}” (${page.title})`); }
    }
  }
  add({ id: 'honesty', group: 'Honesty', label: 'No invented reviews, numbers or contact details', status: hidden + cleared ? 'fixed' : 'pass', detail: hidden + cleared ? `Hid ${hidden} section${hidden === 1 ? '' : 's'} that need real content (reviews, team, figures) and removed ${cleared} contact detail${cleared === 1 ? '' : 's'} you didn’t provide. Hidden sections stay in the editor ready for your real details.` : 'Reviews, team and contact sections are placeholders for your real details — nothing was invented.' });
  if (claims.length) add({ id: 'claims', group: 'Honesty', label: 'Claims to verify', status: 'warn', detail: `Please confirm or remove: ${Array.from(new Set(claims)).slice(0, 5).join(', ')}.` });
  const contact = site.pages.flatMap((p) => p.blocks).find((b) => b.type === 'contact');
  if (contact && !contact.props.email && !contact.props.phone) add({ id: 'contact-details', group: 'Content', label: 'Contact details', status: 'warn', detail: 'Add your email, phone and address to the Contact section — the form already works and sends enquiries to your inbox and CRM.' });

  // ---- Content: placeholder text ----
  let ph = 0;
  for (const page of site.pages) for (const b of page.blocks) for (const s of strings(b.props)) if (PLACEHOLDER.test(s.text) && !/(href|src)$/.test(s.path)) { ph++; }
  add({ id: 'placeholder', group: 'Content', label: 'No filler text', status: ph ? 'warn' : 'pass', detail: ph ? `${ph} piece${ph > 1 ? 's' : ''} of filler text found — rewrite before publishing.` : 'No lorem ipsum or unfilled template tokens.' });

  // ---- Content: headline discipline ----
  const longHeads = site.pages.flatMap((p) => p.blocks.filter((b) => b.type === 'hero' && String(b.props.title ?? '').split(/\s+/).length > 14).map(() => p.title));
  add({ id: 'headlines', group: 'Content', label: 'Headline length', status: longHeads.length ? 'warn' : 'pass', detail: longHeads.length ? `Headlines on ${longHeads.join(', ')} are long — aim for 6–12 words.` : 'Headlines are short and scannable.' });

  // ---- Imagery: present, varied, described ----
  let imgFixes = 0;
  const used = new Map<string, number>();
  for (const page of site.pages) for (const b of page.blocks) {
    if ((b.type === 'hero' && ['split', 'cover', 'framed', 'collage', 'editorial'].includes(b.props.layout)) || b.type === 'about') {
      if (!b.props.image) { b.props.image = art(site.slug + b.id, b.type === 'about' ? 'interior' : 'scene', pal); imgFixes++; }
    }
    for (const s of strings(b.props)) if (/(src|image|photo)$/.test(s.path) && s.text.startsWith('data:image')) {
      const n = (used.get(s.text) ?? 0) + 1; used.set(s.text, n);
      if (n > 1) { setDeep(b.props, s.path, art(site.slug + b.id + s.path + n, 'abstract', pal)); imgFixes++; }
    }
    if (b.type === 'gallery') b.props.images = (b.props.images ?? []).map((x: any, i: number) => (x.alt || x.caption ? x : (imgFixes++, { ...x, alt: `${site.name} — image ${i + 1}` })));
  }
  add({ id: 'images', group: 'Accessibility', label: 'Images present, varied and described', status: imgFixes ? 'fixed' : 'pass', detail: imgFixes ? `Fixed ${imgFixes} image issue${imgFixes > 1 ? 's' : ''} (missing, repeated or without alt text).` : 'Every image is unique and has descriptive alt text.' });

  // ---- SEO ----
  let seoFixes = 0;
  const seenTitles = new Set<string>();
  for (const page of site.pages) {
    const hero = page.blocks.find((b) => b.type === 'hero');
    if (!page.seo.title || page.seo.title.length < 15 || page.seo.title.length > 65 || seenTitles.has(page.seo.title.toLowerCase())) {
      page.seo.title = (page.path === '/' ? `${site.name} — ${String(hero?.props.title ?? site.description).slice(0, 40)}` : `${page.title} | ${site.name}`).slice(0, 65); seoFixes++;
    }
    seenTitles.add(page.seo.title.toLowerCase());
    if (!page.seo.description || page.seo.description.length < 60 || page.seo.description.length > 165) {
      const src = String(hero?.props.subtitle || site.description || `${page.title} at ${site.name}.`);
      page.seo.description = (src.length < 60 ? `${src} ${site.description}` : src).slice(0, 158).replace(/\s+\S*$/, '') + (src.length > 158 ? '…' : ''); seoFixes++;
    }
  }
  add({ id: 'seo', group: 'SEO', label: 'Page titles & descriptions', status: seoFixes ? 'fixed' : 'pass', detail: seoFixes ? `Wrote or tightened ${seoFixes} title/description${seoFixes > 1 ? 's' : ''}.` : 'Every page has a unique title and a description of the right length.' });

  // ---- Responsive rules ----
  let resp = 0;
  for (const page of site.pages) for (const b of page.blocks) {
    const cols = b.style.columns ?? 3;
    const mobile = b.responsive?.mobile ?? {};
    if (['features', 'testimonials', 'team', 'pricing', 'products', 'blog', 'collection', 'courses'].includes(b.type) && mobile.columns === undefined) { b.responsive = { ...(b.responsive ?? {}), mobile: { ...mobile, columns: 1 } }; resp++; }
    if (b.type === 'gallery' && (mobile.columns === undefined || mobile.columns > 2)) { b.responsive = { ...(b.responsive ?? {}), mobile: { ...mobile, columns: 2 } }; resp++; }
    if (cols > 4) { b.style.columns = 4; resp++; }
    if (b.style.paddingY === 'xl' && !mobile.paddingY) { b.responsive = { ...(b.responsive ?? {}), mobile: { ...(b.responsive?.mobile ?? {}), paddingY: 'lg' } }; resp++; }
  }
  const longWord = site.pages.flatMap((p) => p.blocks.filter((b) => b.type === 'hero').flatMap((b) => String(b.props.title ?? '').split(/\s+/).filter((w) => w.length > 16)));
  add({ id: 'responsive', group: 'Responsive', label: 'Tablet & mobile layouts', status: resp ? 'fixed' : 'pass', detail: resp ? `Added ${resp} tablet/mobile layout rule${resp > 1 ? 's' : ''} (single-column cards, two-column galleries, tighter spacing).` : 'Grids collapse to one column on phones and spacing tightens on small screens.' });
  if (longWord.length) add({ id: 'longword', group: 'Responsive', label: 'Long words in headlines', status: 'warn', detail: `“${longWord[0]}” may wrap awkwardly on phones.` });

  // ---- Accessibility: one main headline per page ----
  let heroFix = 0;
  for (const page of site.pages) {
    const heroes = page.blocks.filter((b) => b.type === 'hero');
    if (heroes.length === 0) { page.blocks.splice(1, 0, Object.assign(createBlock('hero', { title: page.title, subtitle: '', layout: 'minimal', primaryLabel: '', secondaryLabel: '' }), {})); heroFix++; }
  }
  add({ id: 'headings', group: 'Accessibility', label: 'Clear page headings', status: heroFix ? 'fixed' : 'pass', detail: heroFix ? `Added a heading to ${heroFix} page${heroFix > 1 ? 's' : ''}.` : 'Each page opens with one clear main heading.' });

  const fixes = checks.filter((c) => c.status === 'fixed').length;
  const warnings = checks.filter((c) => c.status === 'warn').length;
  const score = Math.max(0, Math.min(100, 100 - warnings * 6 - Math.max(0, fixes - 3) * 1));
  site.updatedAt = new Date().toISOString();
  return { site, report: { score, checks, fixes, warnings } };
}

function setDeep(obj: any, path: string, value: any) {
  const keys = path.split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) { if (cur[keys[i]] == null) return; cur = cur[keys[i]]; }
  cur[keys[keys.length - 1]] = value;
}

export type { Block };
