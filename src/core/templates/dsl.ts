/**
 * Small authoring helpers for built-in templates. Everything they produce is plain
 * JSON (TemplateDef), identical to what administrators create in the template manager.
 */
import type { Animation, Background, BlockStyle, SiteTheme, Spacing } from '../types';
import type { BlockSpec, PageSpec, TemplateDef } from './types';

type S = { bg?: Background; pad?: Spacing; align?: 'left' | 'center'; anim?: Animation; width?: BlockStyle['width']; divider?: BlockStyle['divider']; full?: boolean; stagger?: boolean; bgColor?: string; textColor?: string; bgImage?: string; overlay?: number; cols?: number };
export const st = (s: S = {}): BlockStyle => {
  const o: BlockStyle = {};
  if (s.bg) o.background = s.bg;
  o.paddingY = s.pad ?? 'lg';
  if (s.align) o.align = s.align;
  if (s.anim) o.animation = s.anim;
  if (s.width) o.width = s.width;
  if (s.divider) o.divider = s.divider;
  if (s.full) o.fullHeight = true;
  if (s.stagger) o.stagger = true;
  if (s.bgColor) o.bgColor = s.bgColor;
  if (s.textColor) o.textColor = s.textColor;
  if (s.bgImage) { o.bgImage = s.bgImage; o.overlay = s.overlay ?? 0.55; }
  if (s.cols) o.columns = s.cols;
  return o;
};
const B = (type: BlockSpec['type'], props: Record<string, any>, s?: S): BlockSpec => ({ type, props, style: st(s) });

/** Free Unsplash photo (Unsplash License — free for commercial use), sized and compressed by Unsplash's CDN. */
export const photo = (id: string, w = 1600, h?: number) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=80`;

/** Shared micro-interactions for flagship templates (scoped to the site; disabled for reduced motion by the renderer). */
export const PREMIUM_CSS = '& .ewd-btn{transition:transform .25s cubic-bezier(.2,.7,.2,1),box-shadow .25s,background-color .25s,color .25s}& .ewd-btn:hover{transform:translateY(-2px)}& .ewd-eyebrow{letter-spacing:.22em}& .ewd-bento-cell{transition:transform .5s cubic-bezier(.2,.7,.2,1),box-shadow .5s}& .ewd-bento-cell:hover{transform:translateY(-4px);box-shadow:0 30px 60px -32px rgba(0,0,0,.45)}';
const L = (label: string, href: string) => ({ label, href });

// ---------- blocks ----------
export const nav = (o: { variant?: 'standard' | 'centered' | 'floating' | 'minimal' | 'dark'; cta?: [string, string]; bg?: Background } = {}) =>
  B('navbar', { brand: '{{name}}', logo: '', links: 'auto', ctaLabel: o.cta?.[0] ?? '', ctaHref: o.cta?.[1] ?? '', sticky: true, variant: o.variant ?? 'standard' }, { pad: 'sm', bg: o.bg });

export interface HeroO { layout?: 'split' | 'centered' | 'cover' | 'wave' | 'editorial' | 'minimal' | 'collage' | 'framed'; eyebrow?: string; title: string; sub?: string; primary?: [string, string]; secondary?: [string, string]; image?: string; image2?: string; image3?: string; shape?: 'rect' | 'arch' | 'circle' | 'blob' | 'framed' | 'portrait'; side?: 'left' | 'right' }
export const hero = (o: HeroO, s: S = {}) => B('hero', {
  eyebrow: o.eyebrow ?? '', title: o.title, subtitle: o.sub ?? '', primaryLabel: o.primary?.[0] ?? '', primaryHref: o.primary?.[1] ?? '',
  secondaryLabel: o.secondary?.[0] ?? '', secondaryHref: o.secondary?.[1] ?? '', image: o.image ?? '', image2: o.image2 ?? '', image3: o.image3 ?? '',
  layout: o.layout ?? 'split', imageShape: o.shape ?? 'rect', imageSide: o.side ?? 'right',
}, { pad: 'xl', align: o.layout && ['centered', 'minimal', 'cover', 'wave'].includes(o.layout) ? 'center' : 'left', anim: 'fade-up', ...s });

/** Inner-page header. */
export const header = (title: string, sub = '', o: { layout?: HeroO['layout']; image?: string; eyebrow?: string } = {}, s: S = {}) =>
  hero({ layout: o.layout ?? 'minimal', eyebrow: o.eyebrow ?? '', title, sub, image: o.image }, { pad: 'lg', align: (o.layout ?? 'minimal') === 'minimal' ? 'center' : 'left', bg: 'muted', ...s });

type Item3 = [string, string, string];
export const features = (o: { variant?: 'cards' | 'minimal' | 'list' | 'numbered'; eyebrow?: string; title?: string; sub?: string; items: Item3[] }, s: S = {}) =>
  B('features', { variant: o.variant ?? 'cards', eyebrow: o.eyebrow ?? '', title: o.title ?? '', subtitle: o.sub ?? '', items: o.items.map(([icon, title, text]) => ({ icon, title, text })) }, { stagger: true, anim: 'fade-up', ...s });

export const about = (o: { variant?: 'split' | 'overlap' | 'banner'; eyebrow?: string; title: string; text: string; image: string; side?: 'left' | 'right'; shape?: string; cta?: [string, string] }, s: S = {}) =>
  B('about', { variant: o.variant ?? 'split', eyebrow: o.eyebrow ?? '', title: o.title, text: o.text, image: o.image, imageSide: o.side ?? 'left', imageShape: o.shape ?? 'rect', ctaLabel: o.cta?.[0] ?? '', ctaHref: o.cta?.[1] ?? '' }, { anim: 'fade-up', ...s });

export const stats = (items: [string, string][], o: { variant?: 'plain' | 'cards' | 'divided'; title?: string } = {}, s: S = {}) =>
  B('stats', { variant: o.variant ?? 'plain', title: o.title ?? '', items: items.map(([value, label]) => ({ value, label })) }, { pad: 'md', align: 'center', ...s });

export const logos = (names: string[], title = 'Trusted by', s: S = {}) => B('logos', { title, items: names.map((name) => ({ name })) }, { pad: 'md', align: 'center', bg: 'muted', ...s });

export const quotes = (items: [string, string, string][], o: { variant?: 'cards' | 'spotlight' | 'marquee'; title?: string; avatars?: boolean } = {}, s: S = {}) =>
  B('testimonials', { variant: o.variant ?? 'cards', title: o.title ?? '', items: items.map(([quote, name, role], i) => ({ quote, name, role, avatar: o.avatars === false ? '' : `art:portrait:q${i}${name}:400x400` })) }, { anim: 'fade-up', ...s });

export const team = (items: ([string, string] | [string, string, string])[], title = 'Meet the team', s: S = {}) =>
  B('team', { title, items: items.map(([name, role, img]) => ({ name, role, photo: img ?? `art:portrait:t${name}:600x750` })) }, { align: 'center', anim: 'fade-up', stagger: true, ...s });

export const faq = (items: [string, string][], title = 'Frequently asked questions', s: S = {}) => B('faq', { title, items: items.map(([q, a]) => ({ q, a })) }, s);

export const cta = (o: { variant?: 'center' | 'split' | 'boxed' | 'image'; title: string; text?: string; button: [string, string]; image?: string }, s: S = {}) =>
  B('cta', { variant: o.variant ?? 'center', title: o.title, text: o.text ?? '', buttonLabel: o.button[0], buttonHref: o.button[1], image: o.image ?? '' }, { align: o.variant === 'split' ? 'left' : 'center', anim: 'zoom', ...s });

export const gallery = (o: { variant?: 'grid' | 'masonry' | 'carousel'; title?: string; images: [string, string?][] }, s: S = {}) =>
  B('gallery', { variant: o.variant ?? 'grid', title: o.title ?? '', images: o.images.map(([src, caption]) => ({ src, caption: caption ?? '' })) }, { anim: 'fade', ...s });

export const pricing = (o: { title?: string; sub?: string; plans: { name: string; price: string; period?: string; features: string[]; cta?: [string, string]; featured?: boolean }[] }, s: S = {}) =>
  B('pricing', { title: o.title ?? '', subtitle: o.sub ?? '', plans: o.plans.map((p) => ({ name: p.name, price: p.price, period: p.period ?? '', features: p.features.join('\n'), ctaLabel: p.cta?.[0] ?? 'Get started', ctaHref: p.cta?.[1] ?? '#contact', featured: !!p.featured })) }, { align: 'center', anim: 'fade-up', ...s });

export const contact = (o: { title?: string; text?: string; fields?: [string, 'text' | 'email' | 'tel' | 'textarea', boolean][]; submit?: string; form?: string; success?: string; address?: string } = {}, s: S = {}) =>
  B('contact', {
    title: o.title ?? 'Get in touch', text: o.text ?? 'Send us a message and we’ll get back to you within one working day.', email: '{{email}}', phone: '{{phone}}', address: o.address ?? '{{location}}',
    formName: o.form ?? 'Contact', submitLabel: o.submit ?? 'Send message', successMessage: o.success ?? 'Thank you — we’ll be in touch shortly.',
    fields: (o.fields ?? [['Name', 'text', true], ['Email', 'email', true], ['Phone', 'tel', false], ['Message', 'textarea', true]]).map(([label, kind, required]) => ({ label, kind, required })),
  }, s);

export const bento = (o: { eyebrow?: string; title?: string; sub?: string; items: [string, string, string?, ('small' | 'wide' | 'tall' | 'large')?][] }, s: S = {}) =>
  B('bento', { eyebrow: o.eyebrow ?? '', title: o.title ?? '', subtitle: o.sub ?? '', items: o.items.map(([title, text, image, size]) => ({ title, text, image: image ?? '', size: size ?? 'small' })) }, { anim: 'fade-up', stagger: true, ...s });

export const marquee = (words: string[], o: { sep?: string; speed?: number } = {}, s: S = {}) => B('marquee', { items: words.map((text) => ({ text })), separator: o.sep ?? '✦', speed: o.speed ?? 32 }, { pad: 'sm', bg: 'dark', ...s });
export const blog = (title = 'Latest stories', limit = 3, s: S = {}) => B('blog', { title, limit, category: '' }, s);
export const products = (title = 'Shop the collection', limit = 8, o: { filters?: boolean; button?: string; category?: string } = {}, s: S = {}) => B('products', { title, limit, buttonLabel: o.button ?? 'Add to cart', category: o.category ?? '', showFilters: !!o.filters }, s);
export const booking = (title: string, kind: 'all' | 'appointment' | 'class' | 'table' | 'room' = 'all', sub = 'Live availability — confirmed instantly.', s: S = {}) => B('booking', { title, subtitle: sub, kind }, s);
export const events = (title = 'Upcoming events', sub = '', limit = 6, s: S = {}) => B('events', { title, subtitle: sub, limit }, s);
export const collection = (slug: string, title: string, o: { sub?: string; layout?: 'grid' | 'list'; filter?: string; filters?: boolean; enquiry?: boolean } = {}, s: S = {}) =>
  B('collection', { title, subtitle: o.sub ?? '', collection: slug, layout: o.layout ?? 'grid', filterField: o.filter ?? '', showFilters: o.filters ?? false, enquiry: o.enquiry ?? true }, s);
export const newsletter = (title: string, text: string, button = 'Subscribe', s: S = {}) => B('newsletter', { title, text, buttonLabel: button, tag: 'newsletter', successMessage: 'You’re on the list — welcome!' }, { pad: 'md', ...s });
export const countdown = (title: string, text: string, days: number, cta: [string, string], s: S = {}) => B('countdown', { title, text, target: `{{date:+${days}:09:00}}`, doneText: 'It’s happening now!', ctaLabel: cta[0], ctaHref: cta[1] }, { align: 'center', ...s });
export const courses = (title = 'Courses', s: S = {}) => B('courses', { title }, s);
export const members = (title = 'Your account', sub = 'Sign in or create a free account.', s: S = {}) => B('members', { title, subtitle: sub }, s);
export const text = (title: string, body: string, s: S = {}) => B('text', { title, body }, s);
export const image = (src: string, caption = '', width: 'narrow' | 'wide' | 'full' = 'wide', s: S = {}) => B('image', { src, alt: caption, caption, width }, { pad: 'md', ...s });
export const video = (title: string, poster: string, s: S = {}) => B('video', { title, url: '', poster }, s);
export const footer = (o: { variant?: 'columns' | 'wordmark' | 'compact'; tagline?: string; socials?: string[]; bg?: Background } = {}) =>
  B('footer', { brand: '{{name}}', tagline: o.tagline ?? '', links: 'auto', socials: (o.socials ?? ['Instagram', 'Facebook']).map((n) => L(n, `https://${n.toLowerCase().replace(/\s/g, '')}.com`)), copyright: '© {{year}} {{name}}. All rights reserved.', variant: o.variant ?? 'columns' }, { pad: 'lg', bg: o.bg ?? 'dark' });

export const page = (title: string, path: string, blocks: BlockSpec[], seo?: PageSpec['seo']): PageSpec => ({ title, path, blocks, ...(seo ? { seo } : {}) });

export const theme = (t: Partial<SiteTheme>): SiteTheme => ({ primary: '#1E3A5F', accent: '#F7882F', background: '#FFFFFF', surface: '#F5F2EC', text: '#16202C', headingFont: 'Fraunces', bodyFont: 'Inter Tight', radius: 'md', ...t });

type Def = Omit<TemplateDef, 'status' | 'source' | 'version' | 'popularity' | 'addedAt' | 'featured' | 'premium'> & Partial<Pick<TemplateDef, 'popularity' | 'addedAt' | 'featured' | 'premium'>> & { navExclude?: string[] };

/** Finalise a built-in template: fills navigation and footer links from its pages. */
export function defineTemplate(d: Def): TemplateDef {
  const { navExclude = ['/contact'], ...rest } = d;
  const links = d.pages.filter((p) => !navExclude.includes(p.path) && p.access !== 'members' && !p.path.startsWith('/account')).map((p) => L(p.title, p.path));
  const footLinks = d.pages.filter((p) => p.access !== 'members').map((p) => L(p.title, p.path));
  const paths = d.pages.map((p) => p.path);
  const contactPath = ['/contact', '/book', '/booking', '/quote'].find((x) => paths.includes(x)) ?? paths[paths.length - 1];
  const fix = (b: BlockSpec): BlockSpec => {
    if (b.props.links === 'auto') return { ...b, props: { ...b.props, links: b.type === 'navbar' ? links : footLinks } };
    if (b.type === 'pricing') return { ...b, props: { ...b.props, plans: b.props.plans.map((x: any) => (x.ctaHref === '#contact' ? { ...x, ctaHref: contactPath } : x)) } };
    return b;
  };
  const pages = d.pages.map((p) => ({ ...p, blocks: p.blocks.map(fix) }));
  // Every template gets the same premium hover/motion polish (buttons lift, cards and images respond).
  const gs: any = (rest as any).globalStyles ?? {};
  const css: string = gs.customCss ?? '';
  const globalStyles = { ...gs, customCss: css.includes('.ewd-bento-cell:hover') ? css : PREMIUM_CSS + css };
  return { popularity: 50, addedAt: '2026-10-01', featured: false, premium: false, ...rest, globalStyles, pages, status: 'published', source: 'builtin', version: 1 };
}
