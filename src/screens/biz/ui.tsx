'use client';
import { X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { biz, money } from '@/core/biz/defaults';
import type { BizRecord, RecordKind, SiteBusiness } from '@/core/biz/types';
import type { Site } from '@/core/types';
import { repo } from '@/data';
import { saveFile } from '@/lib/download';
import { Badge, Card, cn, toast } from '@/ui/kit';

// ---------- Hub context ----------
interface HubCtx { site: Site; setSite: (s: Site) => void; saveBiz: (patch: Partial<SiteBusiness>, msg?: string) => Promise<void>; saveSite: (s: Site, msg?: string) => Promise<void>; dirtyLive: boolean; fmt: (n: number) => string }
export const Hub = createContext<HubCtx | null>(null);
export const useHub = () => useContext(Hub)!;

export function useHubState(initial: Site) {
  const [site, setSite] = useState(initial);
  const [dirtyLive, setDirty] = useState(false);
  const saveSite = useCallback(async (s: Site, msg?: string) => {
    try { const saved = await repo.saveSite(s); setSite(saved); if (saved.status === 'published') setDirty(true); if (msg) toast.success(msg); } catch (e: any) { toast.error(e.message); }
  }, []);
  const ctx: HubCtx = {
    site, setSite: (s) => { setSite(s); setDirty(false); },
    saveSite,
    saveBiz: (patch, msg) => saveSite({ ...site, business: { ...biz(site), ...patch } }, msg),
    dirtyLive,
    fmt: (n) => money(n, biz(site).commerce.currency),
  };
  return ctx;
}

// ---------- Records ----------
export function useRecords<T = any>(kind: RecordKind) {
  const { site } = useHub();
  const [items, setItems] = useState<BizRecord<T>[] | null>(null);
  const reload = useCallback(() => repo.listRecords<T>(site.id, kind).then(setItems).catch((e) => { toast.error(e.message); setItems([]); }), [site.id, kind]);
  useEffect(() => { reload(); }, [reload]);
  const save = async (data: T, id?: string) => { try { const r = await repo.saveRecord<T>(site.id, kind, data, id); await reload(); return r; } catch (e: any) { toast.error(e.message); return null; } };
  const remove = async (id: string) => { try { await repo.deleteRecord(site.id, id); await reload(); } catch (e: any) { toast.error(e.message); } };
  return { items, reload, save, remove };
}

// ---------- Layout bits ----------
export function SubTabs<T extends string>({ tabs, value, onChange }: { tabs: [T, string][]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="mb-6 inline-flex flex-wrap gap-0.5 rounded-lg bg-denim-900/[.05] p-0.5 dark:bg-white/[.06]">
      {tabs.map(([k, l]) => <button key={k} onClick={() => onChange(k)} aria-pressed={value === k} className={cn('h-8 rounded-md px-3 text-[13px] font-medium transition-colors', value === k ? 'bg-white text-ink shadow-[0_1px_2px_rgba(11,23,38,.1),0_0_0_1px_rgba(11,23,38,.04)] dark:bg-white/[.12] dark:text-white' : 'text-ink-muted hover:text-ink dark:text-denim-300 dark:hover:text-white')}>{l}</button>)}
    </div>
  );
}

export function Stat({ label, value, sub, icon }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-xs font-medium text-ink-muted dark:text-denim-300 [&_svg]:h-3.5 [&_svg]:w-3.5 [&_svg]:text-ink-faint">{icon}{label}</div>
      <div className="t-num mt-2.5 text-[26px] font-semibold leading-none tracking-[-.02em] text-ink dark:text-white">{value}</div>
      {sub && <div className="mt-1.5 text-xs text-ink-faint">{sub}</div>}
    </Card>
  );
}

export function Drawer({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[90] flex justify-end" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-denim-950/40" onClick={onClose} />
      <div className={cn('relative flex h-full w-full flex-col bg-white shadow-pop dark:ring-1 dark:ring-white/10 animate-fade-up dark:bg-denim-900', wide ? 'max-w-3xl' : 'max-w-xl')} style={{ animationDuration: '.2s' }}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4 dark:border-line-dark"><h2 className="text-[17px] font-semibold tracking-[-.015em]">{title}</h2><button onClick={onClose} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-faint hover:bg-denim-900/[.06] hover:text-ink dark:hover:bg-white/[.07]" aria-label="Close"><X className="h-4 w-4" /></button></div>
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-salt-50 px-6 py-3 dark:border-line-dark dark:bg-denim-950/40">{footer}</div>}
      </div>
    </div>
  );
}

export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: ReactNode }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[13.5px]">
          <thead className="border-b border-line bg-salt-50 text-[11px] uppercase tracking-[.06em] text-ink-faint dark:border-line-dark dark:bg-white/[.02]"><tr>{head.map((h, i) => <th key={i} className="whitespace-nowrap px-4 py-2.5 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-line dark:divide-line-dark">{children}</tbody>
        </table>
      </div>
      {empty}
    </Card>
  );
}
export const Td = ({ children, className, ...rest }: React.TdHTMLAttributes<HTMLTableCellElement>) => <td className={cn('px-4 py-3 align-middle', className)} {...rest}>{children}</td>;
export const Row = ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => <tr onClick={onClick} className={cn(onClick && 'cursor-pointer hover:bg-salt-50 dark:hover:bg-denim-800/50')}>{children}</tr>;

const TONES: Record<string, 'success' | 'warning' | 'neutral' | 'danger' | 'accent' | 'navy'> = {
  paid: 'success', fulfilled: 'navy', pending: 'warning', cancelled: 'danger', refunded: 'neutral', confirmed: 'success', completed: 'navy', no_show: 'danger',
  sent: 'success', draft: 'neutral', overdue: 'danger', accepted: 'success', declined: 'danger', reserved: 'warning', checked_in: 'navy', demo: 'accent', not_configured: 'warning', failed: 'danger',
  lead: 'neutral', qualified: 'accent', proposal: 'warning', won: 'success', lost: 'danger', published: 'success', active: 'success', invited: 'warning',
};
export const StatusBadge = ({ s }: { s: string }) => <Badge tone={TONES[s] ?? 'neutral'} className="capitalize">{s.replace('_', ' ')}</Badge>;

export function EmptyRow({ cols, text }: { cols: number; text: string }) {
  return <tr><td colSpan={cols} className="px-4 py-12 text-center text-sm text-ink-faint">{text}</td></tr>;
}

export const ago = (iso: string) => {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'just now'; if (s < 3600) return `${Math.floor(s / 60)}m ago`; if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
};

/** Simple bar chart (accessible table fallback via title attributes). */
export function Bars({ data, format = (n: number) => String(n), height = 160 }: { data: { label: string; value: number }[]; format?: (n: number) => string; height?: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="flex items-end gap-1" style={{ height }} role="img" aria-label={data.map((d) => `${d.label}: ${format(d.value)}`).join(', ')}>
      {data.map((d, i) => (
        <div key={i} className="group relative flex flex-1 flex-col items-center justify-end" style={{ height: '100%' }}>
          <div className="w-full rounded-t-[3px] bg-denim-600/80 transition group-hover:bg-denim-700 dark:bg-denim-200/70 dark:group-hover:bg-denim-100" style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }} />
          <span className="pointer-events-none absolute -top-6 whitespace-nowrap rounded bg-denim-900 px-1.5 py-0.5 text-[10px] text-white opacity-0 group-hover:opacity-100">{d.label}: {format(d.value)}</span>
        </div>
      ))}
    </div>
  );
}

// ---------- CSV export ----------
const cell = (v: unknown) => { const t = v === null || v === undefined ? '' : String(v); return /[",\n\r]/.test(t) || /^[=+\-@]/.test(t) ? `"${(/^[=+\-@]/.test(t) ? "'" : '') + t.replace(/"/g, '""')}"` : t; };
/** Download rows as a CSV file (formula-injection safe for Excel/Sheets). */
export function downloadCsv(filename: string, header: string[], rows: unknown[][]) {
  const csv = [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n');
  void saveFile(filename.replace(/[^\w.-]+/g, '-'), '\ufeff' + csv, 'text/csv;charset=utf-8');
}
