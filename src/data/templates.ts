/** Template library storage shared by both repos: built-ins merged with admin-managed records. */
import { PLANS } from '@/core/plans';
import { BUILTIN_TEMPLATES, builtinTemplate, summarize, type TemplateDef, type TemplateSummary } from '@/core/templates';
import type { PlanId } from '@/core/types';

/** A stored record: a custom template, an edited built-in, or a hidden built-in. */
export interface TemplateRecord { id: string; data: TemplateDef | null; hidden: boolean; uses: number; updatedAt: string }

export function mergeTemplates(records: TemplateRecord[], includeDrafts = false): TemplateDef[] {
  const byId = new Map(records.map((r) => [r.id, r]));
  const out: TemplateDef[] = [];
  for (const b of BUILTIN_TEMPLATES) {
    const r = byId.get(b.id);
    if (r?.hidden && !includeDrafts) continue;
    const t = r?.data ? { ...r.data, source: 'builtin' as const } : b;
    out.push({ ...t, popularity: Math.min(100, (b.popularity ?? 0) + Math.round((r?.uses ?? 0) / 5)), status: r?.hidden ? 'draft' : t.status });
  }
  for (const r of records) {
    if (builtinTemplate(r.id) || !r.data) continue;
    if (r.hidden && !includeDrafts) continue;
    out.push({ ...r.data, source: 'custom', popularity: Math.min(100, (r.data.popularity ?? 0) + Math.round(r.uses / 5)) });
  }
  return includeDrafts ? out : out.filter((t) => t.status === 'published');
}

export const listSummaries = (records: TemplateRecord[], includeDrafts = false): TemplateSummary[] => mergeTemplates(records, includeDrafts).map(summarize);

export function findTemplate(records: TemplateRecord[], id: string, includeDrafts = false): TemplateDef | null {
  return mergeTemplates(records, includeDrafts).find((t) => t.id === id) ?? null;
}

/** Premium templates can be used and edited by everyone; publishing them needs a paid plan. */
export function premiumPublishBlock(plan: PlanId, t: Pick<TemplateDef, 'premium' | 'name'> | null | undefined): string | null {
  if (!t?.premium || plan !== 'free') return null;
  return `“${t.name}” is a Premium template. Publishing it needs the ${PLANS.starter.name} plan or higher (R${PLANS.starter.priceZAR}/month) — or switch to any free template. You can keep editing for free.`;
}
