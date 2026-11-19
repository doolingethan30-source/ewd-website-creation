import { createBlock, uid } from './blocks';
import { art } from './images';
import type { Preset } from './presets';
import type { Block, BlogPost, Page, Product, Site } from './types';

export function slugify(s: string) {
  return s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 48) || 'site';
}

export interface BuildOptions {
  name: string;
  location?: string;
  description?: string;
  ownerId: string;
  pages?: string[]; // optional subset of page keys
}

const now = () => new Date().toISOString();

export function buildSiteFromPreset(p: Preset, o: BuildOptions): Site {
  const name = o.name.trim() || p.defaultName;
  const loc = (o.location ?? '').trim();
  const seed = slugify(name);

  const pageKeys = ['home', 'about', 'services', ...p.extraPages, 'contact'].filter((k) => !o.pages || o.pages.includes(k) || k === 'home');
  const titles: Record<string, string> = { home: 'Home', about: 'About', services: p.id === 'restaurant' ? 'Menu' : 'Services', gallery: 'Gallery', pricing: p.id === 'guesthouse' ? 'Rooms' : 'Pricing', blog: 'Blog', shop: 'Shop', contact: 'Contact' };
  const pathOf = (k: string) => (k === 'home' ? '/' : `/${titles[k].toLowerCase()}`);
  const navLinks = pageKeys.filter((k) => k !== 'contact').map((k) => ({ id: uid('i'), label: titles[k], href: pathOf(k) }));

  const nav = () => createBlock('navbar', { brand: name, links: navLinks.map((l) => ({ ...l, id: uid('i') })), ctaLabel: p.primaryCta, ctaHref: '/contact' });
  const footer = () => createBlock('footer', {
    brand: name, tagline: p.heroSub(name, loc).split('.')[0] + '.',
    links: [...navLinks, { id: uid('i'), label: 'Contact', href: '/contact' }].map((l) => ({ ...l, id: uid('i') })),
    copyright: `© ${new Date().getFullYear()} ${name}. All rights reserved.`,
  });
  const pageHero = (title: string, subtitle: string, k: string) => {
    const b = createBlock('hero', { eyebrow: name, title, subtitle, primaryLabel: '', secondaryLabel: '', image: art(seed + k, p.heroArt, p.palette), layout: 'centered' });
    b.style = { ...b.style, paddingY: 'lg', background: 'muted', align: 'center' };
    return b;
  };
  const features = () => createBlock('features', { eyebrow: titles.services, title: p.servicesTitle, subtitle: `What you can expect from ${name}.`, items: p.services.map(([icon, title, text]) => ({ id: uid('i'), icon, title, text })) });
  const stats = () => createBlock('stats', { items: p.stats.map(([value, label]) => ({ id: uid('i'), value, label })) });
  const faq = () => createBlock('faq', { items: p.faqs.map(([q, a]) => ({ id: uid('i'), q, a })) });
  const cta = () => createBlock('cta', { title: p.ctaTitle, text: p.ctaText, buttonLabel: p.primaryCta, buttonHref: '/contact' });
  const about = (side: 'left' | 'right' = 'left') => createBlock('about', { eyebrow: 'About us', title: p.aboutTitle, text: p.aboutText(name, loc), image: art(seed + 'about', p.heroArt === 'food' ? 'interior' : p.heroArt, p.palette), imageSide: side });

  const blocksFor: Record<string, () => Block[]> = {
    home: () => {
      const hero = createBlock('hero', { eyebrow: p.eyebrow, title: p.heroTitle(name, loc), subtitle: p.heroSub(name, loc), primaryLabel: p.primaryCta, primaryHref: '/contact', secondaryLabel: 'Learn more', secondaryHref: '/about', image: art(seed + 'hero', p.heroArt, p.palette), layout: p.heroLayout });
      hero.style = { ...hero.style, align: p.heroLayout === 'split' ? 'left' : 'center', fullHeight: p.heroLayout === 'cover' };
      const list: Block[] = [nav(), hero];
      if (['agency', 'saas', 'professional'].includes(p.id)) list.push(createBlock('logos'));
      list.push(features(), about(), stats());
      if (p.id === 'store') list.push(createBlock('products', { title: 'Bestsellers', limit: 3 }));
      list.push(createBlock('testimonials'), cta(), footer());
      return list;
    },
    about: () => [nav(), pageHero(`About ${name}`, p.aboutText(name, loc).split('.')[0] + '.', 'about'), about('right'), stats(), createBlock('team'), cta(), footer()],
    services: () => [nav(), pageHero(p.servicesTitle, `Everything ${name} offers, in one place.`, 'services'), features(), faq(), cta(), footer()],
    gallery: () => [nav(), pageHero('Gallery', `A look inside ${name}.`, 'gallery'), createBlock('gallery', { title: '', images: [0, 1, 2, 3, 4, 5].map((i) => ({ id: uid('i'), src: art(seed + 'g' + i, i % 3 === 0 ? p.heroArt : i % 2 ? 'interior' : 'scene', p.palette), caption: '' })) }), footer()],
    pricing: () => [nav(), pageHero(titles.pricing, 'Transparent pricing with no surprises.', 'pricing'), createBlock('pricing', p.pricing ? { title: titles.pricing, plans: p.pricing.map((x) => ({ id: uid('i'), ctaLabel: 'Book now', ctaHref: '/contact', featured: false, ...x })) } : {}), faq(), footer()],
    blog: () => [nav(), pageHero('Blog', `News, stories and ideas from ${name}.`, 'blog'), createBlock('blog', { title: 'Latest posts', limit: 9 }), footer()],
    shop: () => [nav(), pageHero('Shop', 'Browse the full collection.', 'shop'), createBlock('products', { title: 'All products', limit: 12 }), footer()],
    contact: () => [nav(), createBlock('contact', { title: `Contact ${name}`, address: loc || 'Your address here', email: `hello@${seed.replace(/-/g, '')}.co.za` }), faq(), footer()],
  };

  const pages: Page[] = pageKeys.map((k) => ({
    id: uid('p'),
    title: titles[k],
    path: pathOf(k),
    seo: {
      title: k === 'home' ? `${name}${loc ? ` | ${p.category} in ${loc}` : ` | ${p.category}`}` : `${titles[k]} | ${name}`,
      description: k === 'home' ? p.heroSub(name, loc).slice(0, 158) : `${titles[k]} — ${name}. ${p.heroSub(name, loc)}`.slice(0, 158),
    },
    blocks: blocksFor[k](),
  }));

  const posts: BlogPost[] = pageKeys.includes('blog') ? [
    `Welcome to the new ${name} website`, `Five things we’ve learned this year`, `Behind the scenes at ${name}`,
  ].map((title, i) => ({
    id: uid('post'), title, slug: slugify(title), excerpt: 'A short summary of this post that appears in the blog list.',
    content: `${title}.\n\nThis is a sample post. Edit it from the Blog tab in the editor — write updates, stories and announcements that help your visitors get to know you.`,
    cover: art(seed + 'post' + i, i === 1 ? 'abstract' : p.heroArt, p.palette), author: name, date: new Date(Date.now() - i * 864e5 * 9).toISOString().slice(0, 10), status: 'published',
  })) : [];

  const products: Product[] = (p.products ?? (pageKeys.includes('shop') ? [{ name: 'Gift voucher', price: 500, description: 'The perfect gift.' }] : [])).map((x, i) => ({
    id: uid('prod'), name: x.name, price: x.price, currency: 'ZAR', description: x.description, image: art(seed + x.name + i, 'product', p.palette, 800, 800), inStock: true,
  }));

  return {
    id: uid('site'), ownerId: o.ownerId, name, slug: seed, description: o.description || p.heroSub(name, loc),
    theme: { ...p.theme }, pages, collections: { posts, products },
    settings: { customHead: '', customBodyEnd: '', analyticsEnabled: true, language: 'en' },
    status: 'draft', templateId: p.id, createdAt: now(), updatedAt: now(),
  };
}

export function blankSite(ownerId: string, name = 'Untitled site'): Site {
  const nav = createBlock('navbar', { brand: name, links: [{ id: uid('i'), label: 'Home', href: '/' }] });
  const hero = createBlock('hero', { title: name, layout: 'centered' });
  hero.style.align = 'center';
  return {
    id: uid('site'), ownerId, name, slug: slugify(name), description: '',
    theme: { primary: '#1E3A5F', accent: '#F7882F', background: '#FFFFFF', surface: '#F5F2EC', text: '#16202C', headingFont: 'Fraunces', bodyFont: 'Inter Tight', radius: 'md' },
    pages: [{ id: uid('p'), title: 'Home', path: '/', seo: { title: name, description: '' }, blocks: [nav, hero, createBlock('footer', { brand: name, copyright: `© ${new Date().getFullYear()} ${name}` })] }],
    collections: { posts: [], products: [] },
    settings: { customHead: '', customBodyEnd: '', analyticsEnabled: true, language: 'en' },
    status: 'draft', createdAt: now(), updatedAt: now(),
  };
}
