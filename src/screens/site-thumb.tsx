'use client';
import type { Site } from '@/core/types';
import { SiteRenderer } from '@/render/SiteRenderer';
import { cn } from '@/ui/kit';

/** A live, scaled-down render of a site. Lives in its own module so the dashboard doesn't pull in the marketing pages. */
export function SiteThumb({ site, scale = 0.32, height = 300, className, pageIndex = 0 }: { site: Site; scale?: number; height?: number; className?: string; pageIndex?: number }) {
  return (
    <div className={cn('relative overflow-hidden bg-white', className)} style={{ height, contain: 'layout paint' }}>
      <div className="pointer-events-none absolute left-0 top-0 origin-top-left overflow-hidden" style={{ width: 1280, height: Math.ceil(height / scale) + 2, transform: `scale(${scale})`, contain: 'strict' }} aria-hidden>
        <SiteRenderer site={site} page={{ ...site.pages[pageIndex], blocks: site.pages[pageIndex].blocks.slice(0, Math.ceil(height / scale / 500) + 1) }} editable={false} thumbnail currentPath={site.pages[pageIndex].path} />
      </div>
    </div>
  );
}
