import type { Site } from '../types';

/** Minimal template shape needed here (pages of blocks). */
interface WithPages { pages: { blocks: { type: string; props?: any }[] }[] }

const fingerprints = (b: { type: string; props?: any }): string[] => {
  const items: any[] = Array.isArray(b.props?.items) ? b.props.items : [];
  if (b.type === 'testimonials') return items.map((x) => String(x?.quote ?? '').trim()).filter((q) => q.length > 12 && !q.includes('{{'));
  if (b.type === 'stats') return items.map((x) => `${String(x?.value ?? '').trim()}|${String(x?.label ?? '').trim()}`).filter((v) => v.length > 2);
  if (b.type === 'logos') return items.map((x) => String(x?.name ?? '').trim()).filter(Boolean);
  return [];
};

export interface SampleContent { testimonials: number; stats: number; logos: number; total: number }

/**
 * Sample reviews, figures and client logos that came with a template and haven't been changed yet.
 * Publishing them as-is would show visitors invented claims, so the publish dialog warns about them.
 */
export function sampleContentLeft(site: Site, template: WithPages | null | undefined): SampleContent {
  const out: SampleContent = { testimonials: 0, stats: 0, logos: 0, total: 0 };
  if (!template?.pages?.length) return out;
  const known = new Set<string>();
  for (const p of template.pages) for (const b of p.blocks ?? []) for (const f of fingerprints(b)) known.add(`${b.type}:${f}`);
  if (!known.size) return out;
  for (const p of site.pages) for (const b of p.blocks) {
    if (b.style?.hidden) continue;
    const fps = fingerprints(b as any);
    if (fps.some((f) => known.has(`${b.type}:${f}`))) { (out as any)[b.type] += 1; out.total += 1; }
  }
  return out;
}
