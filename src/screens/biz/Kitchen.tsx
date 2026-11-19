'use client';
import { ChefHat, Clock, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { biz } from '@/core/biz/defaults';
import { orderingHoursText, orderingOpen } from '@/core/biz/engine';
import type { BizRecord, Order } from '@/core/biz/types';
import { repo } from '@/data';
import { Badge, Button, cn, toast } from '@/ui/kit';
import { useHub, useRecords } from './ui';

const COLUMNS: { id: NonNullable<Order['kitchen']>; label: string; next?: NonNullable<Order['kitchen']>; action?: string }[] = [
  { id: 'new', label: 'New', next: 'preparing', action: 'Start preparing' },
  { id: 'preparing', label: 'Preparing', next: 'ready', action: 'Mark ready' },
  { id: 'ready', label: 'Ready', next: 'completed', action: 'Complete' },
];

const mins = (iso: string) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));

/** Live kitchen display: paid orders flow New → Preparing → Ready → Completed. */
export function KitchenTab() {
  const { site, fmt, saveBiz } = useHub();
  const c = biz(site).commerce;
  const orders = useRecords<Order>('order');
  const [sound, setSound] = useState(false);
  const [, tick] = useState(0);
  const seen = useRef<Set<string> | null>(null);
  // Poll for new orders every 15 s and chime when one arrives.
  useEffect(() => { const t = setInterval(() => { orders.reload(); tick((n) => n + 1); }, 15000); return () => clearInterval(t); }, [orders.reload]); // eslint-disable-line react-hooks/exhaustive-deps
  const live = (orders.items ?? []).filter((o) => o.data.kitchen && o.data.kitchen !== 'completed' && o.data.status !== 'cancelled' && o.data.status !== 'refunded');
  useEffect(() => {
    const ids = new Set(live.filter((o) => o.data.kitchen === 'new').map((o) => o.id));
    if (seen.current && sound && [...ids].some((id) => !seen.current!.has(id))) {
      try { const a = new AudioContext(); const o = a.createOscillator(); const g = a.createGain(); o.frequency.value = 880; o.connect(g); g.connect(a.destination); g.gain.setValueAtTime(0.15, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + 0.6); o.start(); o.stop(a.currentTime + 0.6); } catch { /* no audio */ }
    }
    seen.current = ids;
  }, [live, sound]);

  const move = async (o: BizRecord<Order>, status: NonNullable<Order['kitchen']>) => {
    try { await repo.bizOp(site.id, 'kitchen_status', { orderId: o.id, status }); await orders.reload(); if (status === 'ready') toast.success(`#${o.data.number} ready — customer notified`); } catch (e: any) { toast.error(e.message); }
  };

  if (!c.kitchen) return (
    <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-line-strong p-10 text-center dark:border-line-dark-strong">
      <ChefHat className="mx-auto h-6 w-6 text-ink-faint" />
      <h3 className="t-heading mt-3">Turn on the kitchen board</h3>
      <p className="mt-1 text-sm text-ink-muted">Paid orders appear here as tickets your team moves from New to Ready. Customers get a message when their order is ready.</p>
      <Button className="mt-5" onClick={() => saveBiz({ commerce: { ...c, kitchen: true } }, 'Kitchen board on')}>Turn on</Button>
    </div>
  );

  const open = c.orderingHours ? orderingOpen(c.orderingHours) : true;
  const completedToday = (orders.items ?? []).filter((o) => o.data.kitchen === 'completed' && o.updatedAt.slice(0, 10) === new Date().toISOString().slice(0, 10));
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3 text-[13px]">
        <Badge tone={open ? 'success' : 'neutral'} dot>{open ? 'Taking orders' : 'Closed for orders'}</Badge>
        {!open && c.orderingHours && <span className="text-ink-muted">{orderingHoursText(c.orderingHours)}</span>}
        <span className="text-ink-muted">{completedToday.length} completed today · {fmt(completedToday.reduce((n, o) => n + o.data.total, 0))}</span>
        <Button size="sm" variant="secondary" className="ml-auto" icon={sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />} onClick={() => setSound(!sound)}>{sound ? 'Sound on' : 'Sound off'}</Button>
      </div>
      <div className="grid gap-4 lg:grid-cols-3" data-testid="kitchen-board">
        {COLUMNS.map((col) => {
          const items = live.filter((o) => o.data.kitchen === col.id).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          return (
            <section key={col.id} className="rounded-2xl border border-line bg-salt-50/60 p-3 dark:border-line-dark dark:bg-denim-900/60">
              <h3 className="mb-3 flex items-center justify-between px-1 text-[13px] font-semibold">{col.label}<span className="t-num rounded-md bg-white px-1.5 text-ink-muted ring-1 ring-line dark:bg-denim-800 dark:ring-line-dark">{items.length}</span></h3>
              <div className="space-y-3">
                {items.length === 0 && <p className="px-1 py-6 text-center text-xs text-ink-faint">Nothing here</p>}
                {items.map((o) => {
                  const m = mins(o.createdAt);
                  return (
                    <article key={o.id} className={cn('rounded-xl border bg-white p-3.5 shadow-soft dark:bg-denim-800', m >= 20 && col.id !== 'ready' ? 'border-amber-400' : 'border-line dark:border-line-dark')}>
                      <div className="flex items-center justify-between"><b className="t-num text-[15px]">#{o.data.number}</b><span className={cn('flex items-center gap-1 text-xs', m >= 20 && col.id !== 'ready' ? 'font-semibold text-amber-700' : 'text-ink-faint')}><Clock className="h-3 w-3" />{m} min</span></div>
                      <div className="mt-0.5 text-xs text-ink-muted">{o.data.name} · {o.data.shippingMethod ?? 'Order'}</div>
                      <ul className="mt-2.5 space-y-1 border-t border-line pt-2.5 text-[13.5px] dark:border-line-dark">
                        {o.data.items.map((i, k) => <li key={k}><b>{i.qty}×</b> {i.name.replace(/\s\(.*\)$/, '')}{i.modifiers?.length ? <div className="pl-5 text-xs text-ink-muted">{i.modifiers.map((x) => x.option).join(' · ')}</div> : null}</li>)}
                      </ul>
                      {o.data.notes && <p className="mt-2 rounded-md bg-amber-50 px-2 py-1 text-xs text-amber-900 dark:bg-amber-400/10 dark:text-amber-100">Note: {o.data.notes}</p>}
                      {col.next && <Button size="sm" className="mt-3 w-full" variant={col.id === 'new' ? 'primary' : 'secondary'} onClick={() => move(o, col.next!)}>{col.action}</Button>}
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
