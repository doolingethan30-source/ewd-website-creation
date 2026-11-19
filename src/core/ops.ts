import { z } from 'zod';
import { BLOCKS, createBlock, uid } from './blocks';
import { art } from './images';
import type { Block, BlockType, Site } from './types';
import { slugify } from './factory';
import { biz } from './biz/defaults';

const blockTypes = Object.keys(BLOCKS) as [BlockType, ...BlockType[]];

const BlockInput = z.object({
  type: z.enum(blockTypes),
  props: z.record(z.string(), z.any()).optional(),
  style: z.record(z.string(), z.any()).optional(),
});

export const OpSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('update_props'), blockId: z.string(), props: z.record(z.string(), z.any()) }),
  z.object({ op: z.literal('update_style'), blockId: z.string(), style: z.record(z.string(), z.any()) }),
  z.object({ op: z.literal('insert_block'), pageId: z.string(), index: z.number().int().optional(), block: BlockInput }),
  z.object({ op: z.literal('remove_block'), blockId: z.string() }),
  z.object({ op: z.literal('move_block'), blockId: z.string(), toIndex: z.number().int() }),
  z.object({ op: z.literal('update_theme'), theme: z.record(z.string(), z.string()) }),
  z.object({ op: z.literal('add_page'), title: z.string(), path: z.string().optional(), blocks: z.array(BlockInput) }),
  z.object({ op: z.literal('update_seo'), pageId: z.string(), seo: z.object({ title: z.string().optional(), description: z.string().optional() }) }),
  z.object({ op: z.literal('rename_site'), name: z.string() }),
  z.object({ op: z.literal('update_globals'), styles: z.record(z.string(), z.any()) }),
  z.object({ op: z.literal('update_responsive'), blockId: z.string(), bp: z.enum(['tablet', 'mobile']), style: z.record(z.string(), z.any()) }),
]);

export type EditOp = z.infer<typeof OpSchema>;

export const EditResultSchema = z.object({
  summary: z.string(),
  ops: z.array(OpSchema).max(60),
});
export type EditResult = z.infer<typeof EditResultSchema>;

/** Replace AI image tokens like "art:scene:coffee" with generated placeholder art. */
export function hydrateImages(v: any, seed = 'x'): any {
  if (typeof v === 'string' && v.startsWith('art:')) {
    const [, kind, s] = v.split(':');
    return art(s || seed, (kind as any) || 'scene');
  }
  if (Array.isArray(v)) return v.map((x, i) => hydrateImages(x, seed + i));
  if (v && typeof v === 'object') {
    const o: any = {};
    for (const k of Object.keys(v)) o[k] = hydrateImages(v[k], seed + k);
    return o;
  }
  return v;
}

/** Ensure every list item has a stable id so the editor can key and edit it. */
export function ensureItemIds(v: any): any {
  if (Array.isArray(v)) return v.map((x) => (x && typeof x === 'object' && !Array.isArray(x) ? { id: uid('i'), ...ensureItemIds(x) } : ensureItemIds(x)));
  if (v && typeof v === 'object') {
    const o: any = {};
    for (const k of Object.keys(v)) o[k] = ensureItemIds(v[k]);
    return o;
  }
  return v;
}

export function materializeBlock(input: z.infer<typeof BlockInput>): Block {
  const b = createBlock(input.type);
  const props = ensureItemIds(hydrateImages(input.props ?? {}, input.type));
  return { ...b, props: { ...b.props, ...props }, style: { ...b.style, ...(input.style as any) } };
}

const findBlock = (site: Site, id: string) => {
  for (const page of site.pages) {
    const i = page.blocks.findIndex((b) => b.id === id);
    if (i >= 0) return { page, i };
  }
  return null;
};

/**
 * Apply AI edit operations immutably. Only blocks referenced by an op are touched,
 * which is what guarantees the AI cannot damage unrelated content.
 */
export function applyOps(site: Site, ops: EditOp[]): { site: Site; applied: number; skipped: string[] } {
  const next: Site = structuredClone(site);
  let applied = 0;
  const skipped: string[] = [];
  for (const op of ops) {
    switch (op.op) {
      case 'update_props': {
        const f = findBlock(next, op.blockId);
        if (!f) { skipped.push(`block ${op.blockId} not found`); break; }
        const b = f.page.blocks[f.i];
        b.props = { ...b.props, ...ensureItemIds(hydrateImages(restoreImages(op.props, b.props), b.id)) };
        applied++; break;
      }
      case 'update_style': {
        const f = findBlock(next, op.blockId);
        if (!f) { skipped.push(`block ${op.blockId} not found`); break; }
        f.page.blocks[f.i].style = { ...f.page.blocks[f.i].style, ...(op.style as any) };
        applied++; break;
      }
      case 'insert_block': {
        const page = next.pages.find((p) => p.id === op.pageId);
        if (!page) { skipped.push(`page ${op.pageId} not found`); break; }
        const footerIdx = page.blocks.findIndex((b) => b.type === 'footer');
        const idx = op.index ?? (footerIdx >= 0 ? footerIdx : page.blocks.length);
        page.blocks.splice(Math.max(0, Math.min(idx, page.blocks.length)), 0, materializeBlock(op.block));
        applied++; break;
      }
      case 'remove_block': {
        const f = findBlock(next, op.blockId);
        if (!f) { skipped.push(`block ${op.blockId} not found`); break; }
        f.page.blocks.splice(f.i, 1);
        applied++; break;
      }
      case 'move_block': {
        const f = findBlock(next, op.blockId);
        if (!f) { skipped.push(`block ${op.blockId} not found`); break; }
        const [b] = f.page.blocks.splice(f.i, 1);
        f.page.blocks.splice(Math.max(0, Math.min(op.toIndex, f.page.blocks.length)), 0, b);
        applied++; break;
      }
      case 'update_theme': {
        next.theme = { ...next.theme, ...(op.theme as any) };
        applied++; break;
      }
      case 'add_page': {
        const path = op.path || '/' + slugify(op.title);
        if (next.pages.some((p) => p.path === path)) { skipped.push(`page ${path} exists`); break; }
        next.pages.push({ id: uid('p'), title: op.title, path, seo: { title: `${op.title} | ${next.name}`, description: '' }, blocks: op.blocks.map(materializeBlock) });
        applied++; break;
      }
      case 'update_seo': {
        const page = next.pages.find((p) => p.id === op.pageId);
        if (!page) { skipped.push(`page ${op.pageId} not found`); break; }
        page.seo = { ...page.seo, ...op.seo };
        applied++; break;
      }
      case 'rename_site': {
        next.name = op.name;
        applied++; break;
      }
      case 'update_globals': {
        const allowed = ['headingScale', 'bodyScale', 'sectionSpacing', 'buttonStyle', 'animations'];
        const styles = Object.fromEntries(Object.entries(op.styles).filter(([k]) => allowed.includes(k)));
        next.business = { ...biz(next), globalStyles: { ...biz(next).globalStyles, ...styles } };
        applied++; break;
      }
      case 'update_responsive': {
        const f = findBlock(next, op.blockId);
        if (!f) { skipped.push(`block ${op.blockId} not found`); break; }
        const b = f.page.blocks[f.i];
        b.responsive = { ...b.responsive, [op.bp]: { ...b.responsive?.[op.bp], ...(op.style as any) } };
        applied++; break;
      }
    }
  }
  next.updatedAt = new Date().toISOString();
  return { site: next, applied, skipped };
}

/** Compact site outline sent to the model for edits (keeps tokens low, ids intact). */
export function siteOutline(site: Site, focusPageId?: string) {
  return {
    name: site.name,
    theme: site.theme,
    pages: site.pages.map((p) => ({
      id: p.id, title: p.title, path: p.path, seo: p.seo,
      blocks: p.id === focusPageId || !focusPageId
        ? p.blocks.map((b) => ({ id: b.id, type: b.type, props: stripArt(b.props), style: b.style }))
        : p.blocks.map((b) => ({ id: b.id, type: b.type })),
    })),
  };
}

/** The outline replaces data-URI images with "[image]"; put the originals back. */
function restoreImages(n: any, o: any): any {
  if (n === '[image]') return typeof o === 'string' ? o : '';
  if (Array.isArray(n)) return n.map((x, i) => restoreImages(x, Array.isArray(o) ? (o.find((y: any) => y?.id && y.id === x?.id) ?? o[i]) : undefined));
  if (n && typeof n === 'object') { const r: any = {}; for (const k of Object.keys(n)) r[k] = restoreImages(n[k], o?.[k]); return r; }
  return n;
}

function stripArt(v: any): any {
  if (typeof v === 'string' && v.startsWith('data:')) return '[image]';
  if (Array.isArray(v)) return v.map(stripArt);
  if (v && typeof v === 'object') { const o: any = {}; for (const k of Object.keys(v)) o[k] = stripArt(v[k]); return o; }
  return v;
}
