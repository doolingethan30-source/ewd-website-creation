/** Checks a template before it is published (used by the template manager and the test suite). */
import { BLOCKS } from '../blocks';
import { fontInfo } from '../fonts';
import { TEMPLATE_CATEGORIES, type TemplateDef } from './types';

export interface TemplateIssue { level: 'error' | 'warning'; message: string }

export function validateTemplate(t: TemplateDef): TemplateIssue[] {
  const out: TemplateIssue[] = [];
  const err = (message: string) => out.push({ level: 'error', message });
  const warn = (message: string) => out.push({ level: 'warning', message });
  if (!/^[a-z0-9-]{2,48}$/.test(t.id)) err('ID must be 2–48 lowercase letters, numbers or hyphens.');
  if (!t.name?.trim()) err('Name is required.');
  if (!TEMPLATE_CATEGORIES.includes(t.category)) err(`Unknown category “${t.category}”.`);
  if (!t.pages?.length) err('A template needs at least one page.');
  if (t.pages && t.pages[0]?.path !== '/') err('The first page must be the home page (/).');
  const paths = new Set(t.pages.map((p) => p.path));
  if (paths.size !== t.pages.length) err('Page paths must be unique.');
  for (const f of [t.theme?.headingFont, t.theme?.bodyFont]) if (f && !fontInfo(f)) warn(`Font “${f}” is not in the font catalogue (it may not load).`);
  if (!t.palette || t.palette.length !== 5) err('Palette needs exactly 5 colours.');
  const b = t.business ?? {};
  const slugs = new Set((b.collections ?? []).map((c) => c.slug));
  t.pages.forEach((p) => {
    if (!p.blocks.some((x) => x.type === 'navbar')) warn(`Page “${p.title}” has no navigation.`);
    p.blocks.forEach((x) => {
      if (!BLOCKS[x.type]) err(`Page “${p.title}”: unknown block type “${x.type}”.`);
      const pr = x.props;
      const hrefs = [pr.primaryLabel && pr.primaryHref, pr.secondaryLabel && pr.secondaryHref, pr.ctaLabel && pr.ctaHref, pr.buttonLabel && pr.buttonHref, ...(Array.isArray(pr.links) ? pr.links.map((l: any) => l.href) : []), ...(Array.isArray(pr.plans) ? pr.plans.map((l: any) => l.ctaLabel && l.ctaHref) : [])];
      hrefs.filter((h) => typeof h === 'string' && h.startsWith('/')).forEach((h: string) => { const base = h.split('#')[0]; if (base && !paths.has(base) && !base.startsWith('/blog/')) err(`Page “${p.title}”: link to missing page ${h}.`); });
      if (x.type === 'collection' && !slugs.has(x.props.collection)) err(`Page “${p.title}”: collection “${x.props.collection}” doesn’t exist.`);
      if (x.type === 'booking' && !(b.services ?? []).length) err(`Page “${p.title}”: booking widget but no bookable services.`);
      if (x.type === 'events' && !(b.events ?? []).length) err(`Page “${p.title}”: events block but no events.`);
      if (x.type === 'products' && !(t.products ?? []).length) err(`Page “${p.title}”: products block but no products.`);
      if (x.type === 'courses' && !(b.courses ?? []).length) err(`Page “${p.title}”: courses block but no courses.`);
      if (x.type === 'blog' && !(t.posts ?? []).length) warn(`Page “${p.title}”: blog block but no sample posts.`);
    });
  });
  return out;
}
