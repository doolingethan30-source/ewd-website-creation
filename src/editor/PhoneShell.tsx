'use client';
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, History, LayoutGrid, Monitor, Moon, MoreHorizontal, Pencil, Save, Smartphone, Sparkles, Sun, Tablet, Trash2, X, LayoutTemplate } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { BLOCKS } from '@/core/blocks';
import type { Breakpoint } from '@/core/types';
import { useAppTheme } from '@/ui/brand';
import { cn } from '@/ui/kit';
import { PANELS, type PanelId } from './Sidebar';
import { currentPage, useEditor } from './store';

/** True below the md breakpoint (phones). Desktop and tablet keep the full editor layout. */
export function usePhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(max-width: 767px)');
    const f = () => setPhone(m.matches);
    f(); m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return phone;
}

export type PhoneSheet = { kind: 'panel'; id: PanelId } | { kind: 'inspect' } | { kind: 'ai' } | { kind: 'more' } | null;

/** Bottom sheet: slides up over the canvas, closes on backdrop tap, Escape or the handle. */
export function Sheet({ open, onClose, title, children, tall }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; tall?: boolean }) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => { if (open) setMounted(true); else { const t = setTimeout(() => setMounted(false), 260); return () => clearTimeout(t); } }, [open]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  // Swipe the handle down to close.
  const start = useRef<number | null>(null);
  const [dy, setDy] = useState(0);
  if (!mounted) return null;
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={title}>
      <div className={cn('absolute inset-0 bg-black/40 transition-opacity duration-200 motion-reduce:transition-none', open ? 'opacity-100' : 'opacity-0')} onClick={onClose} />
      <div
        className={cn('absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-[20px] border-t border-line bg-white pb-[env(safe-area-inset-bottom)] dark:border-white/[.08] dark:bg-[#111513]',
          tall ? 'h-[82dvh]' : 'max-h-[78dvh]',
          'transition-transform duration-[260ms] ease-[cubic-bezier(.2,.8,.2,1)] motion-reduce:transition-none', open ? 'translate-y-0' : 'translate-y-full')}
        style={dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : undefined}
      >
        <div
          className="flex shrink-0 touch-none items-center justify-center pb-1 pt-2.5"
          onPointerDown={(e) => { start.current = e.clientY; (e.target as HTMLElement).setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { if (start.current !== null) setDy(Math.max(0, e.clientY - start.current)); }}
          onPointerUp={() => { if (dy > 90) onClose(); setDy(0); start.current = null; }}
        >
          <span className="h-1 w-9 rounded-full bg-stealth-900/15 dark:bg-white/20" />
        </div>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}

const MAIN_TABS: PanelId[] = ['add', 'layers', 'pages', 'theme'];

/** Thumb-zone tab bar: the four most used panels plus everything else under More. */
export function PhoneTabs({ sheet, setSheet }: { sheet: PhoneSheet; setSheet: (s: PhoneSheet) => void }) {
  const active = sheet?.kind === 'panel' ? sheet.id : sheet?.kind === 'more' || sheet?.kind === 'ai' ? 'more' : null;
  const tab = 'flex flex-1 flex-col items-center justify-center gap-1 text-[10.5px] font-medium transition-colors active:scale-[.96]';
  return (
    <nav aria-label="Editor tools" className="relative z-40 flex h-[58px] shrink-0 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] dark:border-white/[.07] dark:bg-[#0B0E0D]" style={{ boxSizing: 'content-box' }}>
      {MAIN_TABS.map((id) => {
        const p = PANELS.find((x) => x.id === id)!; const I = p.icon; const on = active === id;
        return (
          <button key={id} onClick={() => setSheet(on ? null : { kind: 'panel', id })} aria-pressed={on} className={cn(tab, on ? 'text-ink dark:text-white' : 'text-ink-faint dark:text-stealth-400')}>
            <I className={cn('h-[20px] w-[20px]', on && 'text-venom-ink dark:text-venom')} strokeWidth={1.6} />{p.label}
          </button>
        );
      })}
      <button onClick={() => setSheet(active === 'more' ? null : { kind: 'more' })} aria-pressed={active === 'more'} className={cn(tab, active === 'more' ? 'text-ink dark:text-white' : 'text-ink-faint dark:text-stealth-400')}>
        <LayoutGrid className={cn('h-[20px] w-[20px]', active === 'more' && 'text-venom-ink dark:text-venom')} strokeWidth={1.6} />More
      </button>
    </nav>
  );
}

/** Grid of the remaining tools (and the AI assistant) shown from the More tab. */
export function MoreGrid({ onPick }: { onPick: (s: PhoneSheet) => void }) {
  const rest = PANELS.filter((p) => !MAIN_TABS.includes(p.id));
  const cell = 'flex flex-col items-center justify-center gap-2 rounded-2xl border border-line py-4 text-[12.5px] font-medium text-ink-soft transition-colors active:bg-stealth-900/[.04] dark:border-white/[.08] dark:text-stealth-100 dark:active:bg-white/[.05]';
  return (
    <div className="overflow-y-auto px-4 pb-5 pt-1">
      <h3 className="px-1 pb-3 text-[15px] font-semibold text-ink dark:text-white">More tools</h3>
      <button onClick={() => onPick({ kind: 'ai' })} className="mb-3 flex w-full items-center gap-3 rounded-2xl bg-stealth-900/[.04] px-4 py-3.5 text-left dark:bg-white/[.05]">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-venom/15"><Sparkles className="h-[18px] w-[18px] text-venom-ink dark:text-venom" strokeWidth={1.7} /></span>
        <span className="min-w-0"><span className="block text-[14px] font-medium text-ink dark:text-white">Ask AI</span><span className="block truncate text-[12px] text-ink-faint">Rewrite, restyle or add sections in plain words</span></span>
      </button>
      <div className="grid grid-cols-3 gap-2.5">
        {rest.map(({ id, label, icon: I }) => (
          <button key={id} onClick={() => onPick({ kind: 'panel', id })} className={cell}><I className="h-5 w-5 text-ink-faint dark:text-stealth-300" strokeWidth={1.6} />{label}</button>
        ))}
      </div>
    </div>
  );
}

/** Floating bar for the selected section: the actions that are too small to tap on the canvas itself. */
export function SectionBar({ onEdit }: { onEdit: () => void }) {
  const page = useEditor(currentPage);
  const { selectedId, select, moveBlock, duplicateBlock, removeBlock } = useEditor(useShallow((s) => ({ selectedId: s.selectedId, select: s.select, moveBlock: s.moveBlock, duplicateBlock: s.duplicateBlock, removeBlock: s.removeBlock })));
  const idx = page?.blocks.findIndex((b) => b.id === selectedId) ?? -1;
  if (!page || idx < 0 || !selectedId) return null;
  const b = page.blocks[idx];
  const btn = 'grid h-10 w-10 place-items-center rounded-full text-white/80 transition-colors active:bg-white/15 disabled:opacity-30';
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-30 flex justify-center px-3 animate-fade-up motion-reduce:animate-none" style={{ animationDuration: '.18s' }}>
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-full bg-[#141917]/95 p-1 pl-1 shadow-[0_12px_32px_-12px_rgba(0,0,0,.6)] ring-1 ring-white/10 backdrop-blur">
        <button onClick={onEdit} className="flex h-10 items-center gap-2 rounded-full bg-venom px-4 text-[13.5px] font-semibold text-stealth active:scale-[.97]"><Pencil className="h-4 w-4" strokeWidth={2} />Edit {BLOCKS[b.type].label.toLowerCase()}</button>
        <button className={btn} aria-label="Move up" disabled={idx === 0} onClick={() => moveBlock(idx, idx - 1)}><ArrowUp className="h-[18px] w-[18px]" strokeWidth={1.7} /></button>
        <button className={btn} aria-label="Move down" disabled={idx === page.blocks.length - 1} onClick={() => moveBlock(idx, idx + 1)}><ArrowDown className="h-[18px] w-[18px]" strokeWidth={1.7} /></button>
        <button className={btn} aria-label="Duplicate" onClick={() => duplicateBlock(b.id)}><Copy className="h-[17px] w-[17px]" strokeWidth={1.7} /></button>
        <button className={cn(btn, 'active:bg-red-500/25')} aria-label="Delete" onClick={() => removeBlock(b.id)}><Trash2 className="h-[17px] w-[17px]" strokeWidth={1.7} /></button>
        <button className={btn} aria-label="Deselect" onClick={() => select(null)}><X className="h-[18px] w-[18px]" strokeWidth={1.7} /></button>
      </div>
    </div>
  );
}

/** The top bar's overflow menu: view size, preview, history, theme and the rarer actions. */
export function PhoneMenu({ previewing, onPreview, onHistory, extra }: { previewing: boolean; onPreview: () => void; onHistory: () => void; extra?: { label: string; icon: 'template' | 'save'; onClick: () => void }[] }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { bp, setBp } = useEditor(useShallow((s) => ({ bp: s.bp, setBp: s.setBp })));
  const { dark, toggle } = useAppTheme();
  useEffect(() => {
    if (!open) return;
    const f = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', f); return () => document.removeEventListener('pointerdown', f);
  }, [open]);
  const row = 'flex h-11 w-full items-center gap-3 rounded-lg px-3 text-[14px] text-ink-soft active:bg-stealth-900/[.05] dark:text-stealth-100 dark:active:bg-white/[.06]';
  const icon = 'h-[18px] w-[18px] text-ink-faint';
  const sizes: [Breakpoint, typeof Monitor, string][] = [['desktop', Monitor, 'Desktop'], ['tablet', Tablet, 'Tablet'], ['mobile', Smartphone, 'Phone']];
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} aria-label="More options" aria-expanded={open} className="grid h-10 w-10 place-items-center rounded-full text-ink-muted active:bg-stealth-900/[.06] dark:text-stealth-200 dark:active:bg-white/[.08]"><MoreHorizontal className="h-5 w-5" strokeWidth={1.7} /></button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 z-50 w-[248px] rounded-xl border border-line bg-white p-1.5 shadow-[0_16px_40px_-16px_rgba(10,13,12,.45)] animate-scale-in dark:border-white/10 dark:bg-[#151A18]">
          <p className="px-3 pb-1.5 pt-1 text-[11.5px] text-ink-faint">View as</p>
          <div className="mx-1 mb-1.5 grid grid-cols-3 gap-1 rounded-lg bg-stealth-900/[.05] p-1 dark:bg-white/[.05]">
            {sizes.map(([k, I, l]) => (
              <button key={k} onClick={() => setBp(k)} aria-pressed={bp === k} className={cn('flex flex-col items-center gap-1 rounded-md py-2 text-[11px] font-medium', bp === k ? 'bg-white text-ink shadow-sm dark:bg-white/[.12] dark:text-white' : 'text-ink-faint')}><I className="h-4 w-4" strokeWidth={1.6} />{l}</button>
            ))}
          </div>
          <button role="menuitem" className={row} onClick={() => { setOpen(false); onPreview(); }}>{previewing ? <EyeOff className={icon} strokeWidth={1.6} /> : <Eye className={icon} strokeWidth={1.6} />}{previewing ? 'Back to editing' : 'Preview site'}</button>
          <button role="menuitem" className={row} onClick={() => { setOpen(false); onHistory(); }}><History className={icon} strokeWidth={1.6} />Version history</button>
          <button role="menuitem" className={row} onClick={toggle}>{dark ? <Sun className={icon} strokeWidth={1.6} /> : <Moon className={icon} strokeWidth={1.6} />}{dark ? 'Light mode' : 'Dark mode'}</button>
          {extra?.map((x) => <button key={x.label} role="menuitem" className={row} onClick={() => { setOpen(false); x.onClick(); }}>{x.icon === 'template' ? <LayoutTemplate className={icon} strokeWidth={1.6} /> : <Save className={icon} strokeWidth={1.6} />}{x.label}</button>)}
        </div>
      )}
    </div>
  );
}
