'use client';
import { useShallow } from 'zustand/react/shallow';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, Bookmark, Copy, GripVertical, Plus, Trash2 } from 'lucide-react';
import { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

const ScaleCtx = createContext(1);
import { BLOCKS } from '@/core/blocks';
import type { Block } from '@/core/types';
import { repo } from '@/data';
import { SiteRenderer, findPage } from '@/render/SiteRenderer';
import { cn, promptDialog, toast } from '@/ui/kit';
import { usePicker } from './Inspector';
import { currentPage, useEditor } from './store';

export const DEVICE_WIDTH = { desktop: 1280, tablet: 820, mobile: 390 } as const;

// Each section only re-renders when its own selection or content changes (not when another section is clicked or edited).
const SortableBlock = memo(function SortableBlock({ block, index, total, children }: { block: Block; index: number; total: number; children: ReactNode }) {
  const selected = useEditor((s) => s.selectedId === block.id);
  const { select, moveBlock, duplicateBlock, removeBlock } = useEditor(useShallow((s) => ({ select: s.select, moveBlock: s.moveBlock, duplicateBlock: s.duplicateBlock, removeBlock: s.removeBlock })));
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const scale = useContext(ScaleCtx);
  const t = transform ? { ...transform, x: transform.x / scale, y: transform.y / scale } : null;
  const saveComponent = async () => {
    const name = await promptDialog({ title: 'Save as reusable component', label: 'Component name', initial: BLOCKS[block.type].label, confirmLabel: 'Save component' });
    if (!name) return;
    try { await repo.saveComponent(name, block); toast.success(`“${name}” saved to Components`); window.dispatchEvent(new Event('ewd:components')); } catch (e: any) { toast.error(e.message); }
  };
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(t), transition, opacity: isDragging ? 0.4 : 1 }}
      data-block-id={block.id}
      className={cn('group/b relative', block.style.hidden && 'opacity-50')}
      onMouseDownCapture={() => { if (!selected) select(block.id); }}
    >
      <div className={cn('pointer-events-none absolute inset-0 z-[30] transition', selected ? 'ring-2 ring-inset ring-kumquat' : 'ring-0 ring-inset ring-denim-400/70 group-hover/b:ring-1')} />
      <div className={cn('absolute left-2 top-2 z-[31] flex items-center gap-0.5 rounded-md bg-denim-950 p-0.5 text-white shadow-pop transition', selected ? 'opacity-100' : 'pointer-events-none opacity-0 group-hover/b:opacity-100')}>
        <button {...attributes} {...listeners} className="flex cursor-grab items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold active:cursor-grabbing" aria-label="Drag to reorder"><GripVertical className="h-3.5 w-3.5 text-denim-300" />{BLOCKS[block.type].label}</button>
        {selected && <>
          <TB label="Move up" disabled={index === 0} onClick={() => moveBlock(index, index - 1)}><ArrowUp className="h-3.5 w-3.5" /></TB>
          <TB label="Move down" disabled={index === total - 1} onClick={() => moveBlock(index, index + 1)}><ArrowDown className="h-3.5 w-3.5" /></TB>
          <TB label="Duplicate" onClick={() => duplicateBlock(block.id)}><Copy className="h-3.5 w-3.5" /></TB>
          <TB label="Save as component" onClick={saveComponent}><Bookmark className="h-3.5 w-3.5" /></TB>
          <TB label="Delete" onClick={() => removeBlock(block.id)} className="hover:!bg-red-600"><Trash2 className="h-3.5 w-3.5" /></TB>
        </>}
      </div>
      {block.style.hidden && <div className="absolute right-2 top-2 z-[31] rounded bg-denim-900 px-2 py-0.5 text-[10px] text-white">Hidden on desktop</div>}
      {children}
    </div>
  );
}, (a, b) => a.block === b.block && a.index === b.index && a.total === b.total);

const TB = ({ label, children, className, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) => (
  <button aria-label={label} title={label} className={cn('rounded-md p-1.5 transition hover:bg-white/15 disabled:opacity-30', className)} {...rest}>{children}</button>
);

function EndDrop({ empty }: { empty: boolean }) {
  const { setNodeRef, isOver } = useDroppable({ id: 'canvas-end' });
  return (
    <div ref={setNodeRef} className={cn('mx-auto my-4 flex items-center justify-center rounded-lg border border-dashed text-[13px] transition', empty ? 'h-64 w-[90%]' : 'h-16 w-[90%]', isOver ? 'border-denim-500 bg-denim-900/[.04] text-ink' : 'border-line-strong text-ink-faint dark:border-line-dark-strong')}>
      <Plus className="mr-1.5 h-4 w-4" />{empty ? 'Drag a section here or pick one from the Add panel' : 'Drop here to add at the end'}
    </div>
  );
}

export const Canvas = memo(function Canvas({ previewing, compact }: { previewing: boolean; compact?: boolean }) {
  const site = useEditor((s) => s.site)!;
  const page = useEditor(currentPage)!;
  const { bp, setProp, select, setPage } = useEditor(useShallow((s) => ({ bp: s.bp, setProp: s.setProp, select: s.select, setPage: s.setPage })));
  const openPicker = usePicker((s) => s.open);
  const [previewPath, setPreviewPath] = useState(page.path);
  useEffect(() => { setPreviewPath(page.path); }, [page.path, previewing]);
  const width = DEVICE_WIDTH[bp];
  // Stable callbacks and item list, so unchanged sections can skip re-rendering.
  const onEditText = useCallback((id: string, path: string, v: string) => setProp(id, path, v), [setProp]);
  const onPickImage = useCallback((id: string, path: string) => openPicker((url) => setProp(id, path, url)), [openPicker, setProp]);
  const total = page.blocks.length;
  const wrapBlock = useCallback((b: Block, node: ReactNode, i: number) => <SortableBlock key={b.id} block={b} index={i} total={total}>{node}</SortableBlock>, [total]);
  const idsKey = page.blocks.map((b) => b.id).join('|');
  const items = useMemo(() => idsKey ? idsKey.split('|') : [], [idsKey]);
  const onBackground = useCallback(() => select(null), [select]);

  if (previewing) {
    const pPage = findPage(site, previewPath);
    return (
      <Frame width={width} bp={bp} compact={compact}>
        <SiteRenderer
          site={site} page={pPage} editable={false} currentPath={previewPath}
          onNavigate={(p) => { if (/^\/(?!\/)/.test(p)) { setPreviewPath(p.replace(/#.*/, '') || '/'); const np = findPage(site, p); if (np.id !== page.id && !p.startsWith('/blog/')) setPage(np.id); } }}
          onSubmitForm={async () => { toast.success('Preview: form submission simulated. Live sites save submissions to your dashboard.'); }}
          onCheckout={async () => 'Preview: on your live site, checkout opens your PayFast payment page (connect it in Store → Settings).'}
        />
      </Frame>
    );
  }

  return (
    <Frame width={width} bp={bp} compact={compact} onBackgroundClick={onBackground}>
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <SiteRenderer
          site={site} page={page} editable currentPath={page.path}
          onEditText={onEditText}
          onPickImage={onPickImage}
          wrapBlock={wrapBlock}
        />
      </SortableContext>
      <EndDrop empty={page.blocks.length === 0} />
    </Frame>
  );
});

function Frame({ width, bp, children, onBackgroundClick, compact }: { width: number; bp: string; children: ReactNode; onBackgroundClick?: () => void; compact?: boolean }) {
  // Render at the real device width and scale to fit, so "desktop" always shows the desktop layout.
  // Touch devices (phones, tablets) shrink with CSS zoom instead of a scale transform: it looks the same, but the
  // browser draws the page at the size it is shown. With a transform, iPhones kept a full-size, full-resolution copy
  // of the whole page in memory (hundreds of MB for a long page) and closed the tab.
  const [touch] = useState(() => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches);
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [h, setH] = useState<number | undefined>(undefined);
  useEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const update = () => {
      // Phone layout: slimmer margins, and the phone view also shrinks to fit when the screen is narrower than 390px.
      const avail = o.clientWidth - (compact ? 24 : 48);
      // Never 0 or negative (a very narrow canvas used to produce a negative scale).
      const s = bp === 'mobile' && !compact ? 1 : Math.max(0.05, Math.min(1, avail / width));
      setScale(s);
      if (!touch) setH(i.offsetHeight * s);
    };
    const ro = new ResizeObserver(update);
    ro.observe(o); ro.observe(i);
    update();
    return () => ro.disconnect();
  }, [width, bp, touch, compact]);
  const frameCls = cn('overflow-hidden bg-white shadow-lift ring-1 ring-line', bp === 'desktop' ? 'rounded-lg' : 'rounded-[28px] ring-[10px] ring-denim-900 dark:ring-denim-700');
  const content = (
    <>
      {bp === 'desktop' && (
        <div className="flex h-8 items-center gap-1.5 border-b border-line bg-salt-50 px-3">
          <span className="h-2 w-2 rounded-full bg-line-strong" /><span className="h-2 w-2 rounded-full bg-line-strong" /><span className="h-2 w-2 rounded-full bg-line-strong" />
        </div>
      )}
      <ScaleCtx.Provider value={scale}>{children}</ScaleCtx.Provider>
    </>
  );
  return (
    <div ref={outer} className={cn('flex min-h-full justify-center', compact ? 'px-3 pb-24 pt-4' : 'px-6 py-8')} onMouseDown={(e) => { if (e.target === e.currentTarget) onBackgroundClick?.(); }}>
      {touch ? (
        <div style={{ width: width * scale }} className="relative shrink-0">
          <div ref={inner} className={frameCls} style={{ width, zoom: scale !== 1 ? scale : undefined }}>{content}</div>
        </div>
      ) : (
        <div style={{ width: width * scale, height: h }} className="relative shrink-0">
          <div ref={inner} className={cn('absolute left-0 top-0', frameCls)} style={{ width, transform: scale !== 1 ? `scale(${scale})` : undefined, transformOrigin: 'top left' }}>{content}</div>
        </div>
      )}
    </div>
  );
}
