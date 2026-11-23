/**
 * Builds the snapshot that goes live. One implementation for the server and demo mode, so the
 * plan rules (branding, custom code, paid modules, paid apps) are identical everywhere.
 */
import { appDef } from './apps';
import { biz } from './biz/defaults';
import type { InstalledApp } from './biz/types';
import { MODULES, moduleActive, planIncludes } from './modules';
import { PLANS } from './plans';
import type { PlanId, Site } from './types';

export function publishSnapshot(site: Site, planId: PlanId, now = new Date().toISOString()): Site {
  const plan = PLANS[planId];
  const b = biz(site);
  const apps: Record<string, InstalledApp> = {};
  for (const [id, a] of Object.entries(b.apps)) {
    const def = appDef(id);
    if (!def || !a.enabled || !planIncludes(planId, def.minPlan) || !moduleActive(site, 'apps', planId)) continue;
    // Webhook apps keep their endpoint in a private record; nothing about them ships publicly.
    if (def.kind === 'webhook' || def.kind === 'builtin') continue;
    apps[id] = { enabled: true, installedAt: a.installedAt, config: a.config };
  }
  return {
    ...site,
    status: 'published',
    publishedAt: now,
    settings: {
      ...site.settings,
      branding: !plan.removeBranding,
      // Custom code is only shipped for plans that include it.
      customHead: plan.customCode ? site.settings.customHead : '',
      customBodyEnd: plan.customCode ? site.settings.customBodyEnd : '',
    },
    pages: site.pages.map((p) => ({ ...p, blocks: plan.customCode ? p.blocks : p.blocks.filter((x) => x.type !== 'custom') })),
    business: {
      ...b,
      globalStyles: { ...b.globalStyles, customJs: plan.customCode ? b.globalStyles.customJs : '', customCss: plan.customCode ? b.globalStyles.customCss : '' },
      apps,
      // Resolved for the live site: true only when switched on AND included in the plan.
      modules: Object.fromEntries(MODULES.map((m) => [m.id, moduleActive(site, m.id, planId)])),
      popups: moduleActive(site, 'popups', planId) ? b.popups.filter((p) => p.active) : [],
      i18n: moduleActive(site, 'multilingual', planId) ? b.i18n : { ...b.i18n, languages: [], translations: {} },
      reviews: moduleActive(site, 'reviews', planId) ? b.reviews : [],
      chat: b.chat,
      commerce: moduleActive(site, 'restaurant', planId) ? b.commerce : { ...b.commerce, orderingHours: null, kitchen: false },
    },
  };
}
