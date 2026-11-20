/** Built-in template library. Admin-created templates are merged in by the data layer (see repo.listTemplates). */
import { BUSINESS_TEMPLATES } from './catalog/business';
import { COMMUNITY_TEMPLATES } from './catalog/community';
import { CREATIVE_TEMPLATES } from './catalog/creative';
import { HOSPITALITY_TEMPLATES } from './catalog/hospitality';
import { INDUSTRY_TEMPLATES } from './catalog/industry';
import { WELLNESS_TEMPLATES } from './catalog/wellness';
import type { TemplateDef } from './types';

export const BUILTIN_TEMPLATES: TemplateDef[] = [...BUSINESS_TEMPLATES, ...HOSPITALITY_TEMPLATES, ...CREATIVE_TEMPLATES, ...WELLNESS_TEMPLATES, ...COMMUNITY_TEMPLATES, ...INDUSTRY_TEMPLATES];

/** Older links used preset ids (e.g. /new/guesthouse) — map them to their library equivalents. */
export const LEGACY_TEMPLATE_IDS: Record<string, string> = {
  restaurant: 'smoke-salt', guesthouse: 'karoo-house', church: 'grace-city', agency: 'fable-co', fitness: 'iron-district', salon: 'maison-belle',
  saas: 'orbit', store: 'loom-thread', professional: 'meridian', photography: 'lumen', realestate: 'keystone', events: 'soundwave', education: 'bright-minds',
};
export const resolveTemplateId = (id?: string) => (id ? LEGACY_TEMPLATE_IDS[id] ?? id : id);

/** Signature collection: rebuilt to agency standard with real photography (Unsplash License). */
export const FLAGSHIP_IDS = ['smoke-salt', 'fable-co', 'loom-thread', 'keystone', 'grace-city', 'iron-district', 'lumen', 'karoo-house'] as const;
export const isFlagship = (id: string) => (FLAGSHIP_IDS as readonly string[]).includes(id);

export const builtinTemplate = (id: string) => BUILTIN_TEMPLATES.find((t) => t.id === id);
export * from './types';
export { instantiateTemplate, siteToTemplate } from './instantiate';
