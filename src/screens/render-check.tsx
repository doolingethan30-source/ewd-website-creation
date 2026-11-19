'use client';
/**
 * Rendered responsive check: actually renders every page of a generated site off-screen at phone,
 * tablet and desktop widths (the site CSS uses container queries, so widths are faithful), measures
 * horizontal overflow per section, applies a fix and re-measures. Only what was measured is reported.
 */
import { createRoot } from 'react-dom/client';
import type { QualityCheck } from '@/core/gen/quality';
import type { Block, Site } from '@/core/types';
import { SiteRenderer } from '@/render/SiteRenderer';

const WIDTHS = [{ w: 390, label: 'phone' }, { w: 768, label: 'tablet' }, { w: 1280, label: 'desktop' }];
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

async function measure(site: Site, width: number): Promise<Map<string, number>> {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = `position:fixed;left:-20000px;top:0;width:${width}px;pointer-events:none;visibility:hidden;contain:layout`;
  document.body.appendChild(host);
  const root = createRoot(host);
  const offenders = new Map<string, number>();
  try {
    for (const page of site.pages) {
      root.render(<SiteRenderer site={site} page={page} editable={false} thumbnail currentPath={page.path} wrapBlock={(b: Block, node) => <div key={b.id} data-bid={b.id} style={{ maxWidth: '100%' }}>{node}</div>} />);
      await frame(); await frame();
      const limit = host.getBoundingClientRect().right + 1;
      host.querySelectorAll<HTMLElement>('[data-bid]').forEach((el) => {
        let over = 0;
        const nodes = el.querySelectorAll<HTMLElement>('*');
        for (let i = 0; i < nodes.length && i < 600; i++) {
          const n = nodes[i];
          if (n.closest('.ewd-mq, .ewd-tmarquee, .ewd-carousel, .ewd-tabs, .ewd-mobile-menu, [data-scroll-x]')) continue; // intentional horizontal scrollers
          const r = n.getBoundingClientRect();
          if (r.width > 0 && r.right > limit) over = Math.max(over, Math.round(r.right - limit));
        }
        if (over > 2) offenders.set(el.dataset.bid!, over);
      });
    }
  } finally { root.unmount(); host.remove(); }
  return offenders;
}

/** Render, measure, fix and verify. Returns the (possibly fixed) site and an honest check result. */
export async function renderCheck(input: Site): Promise<{ site: Site; check: QualityCheck }> {
  const site: Site = structuredClone(input);
  const found: string[] = [];
  let fixedBlocks = 0;
  try {
    for (const { w, label } of WIDTHS) {
      const off = await measure(site, w);
      if (!off.size) continue;
      found.push(`${off.size} section${off.size > 1 ? 's' : ''} at ${label} width`);
      for (const page of site.pages) for (const b of page.blocks) if (off.has(b.id)) {
        fixedBlocks++;
        b.style = { ...b.style, cssClass: `${b.style.cssClass ?? ''} ewd-safe`.trim() };
        if (w < 900) b.responsive = { ...(b.responsive ?? {}), [w < 600 ? 'mobile' : 'tablet']: { ...((w < 600 ? b.responsive?.mobile : b.responsive?.tablet) ?? {}), columns: w < 600 ? 1 : 2 } };
      }
    }
    if (!found.length) return { site, check: { id: 'rendered', group: 'Responsive', label: 'Rendered at phone, tablet & desktop', status: 'pass', detail: `Rendered all ${site.pages.length} pages at 390, 768 and 1280 px — no horizontal overflow.` } };
    // Verify the fix.
    let remaining = 0;
    for (const { w } of WIDTHS) remaining += (await measure(site, w)).size;
    return { site, check: { id: 'rendered', group: 'Responsive', label: 'Rendered at phone, tablet & desktop', status: remaining ? 'warn' : 'fixed', detail: remaining ? `Found overflow in ${found.join(', ')}; ${remaining} section${remaining > 1 ? 's' : ''} still need attention in the mobile preview.` : `Found and fixed overflow in ${found.join(', ')} — re-rendered and verified.` } };
  } catch (e: any) {
    return { site: input, check: { id: 'rendered', group: 'Responsive', label: 'Rendered at phone, tablet & desktop', status: 'warn', detail: 'The rendered check couldn’t run in this browser — preview the mobile view in the editor.' } };
  }
}
