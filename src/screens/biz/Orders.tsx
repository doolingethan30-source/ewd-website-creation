'use client';
import { Mail, Search } from 'lucide-react';
import { useState } from 'react';
import type { Cart, Order } from '@/core/biz/types';
import type { BizRecord } from '@/core/biz/types';
import { repo } from '@/data';
import { Button, Card, Input, Label, Select, Textarea, toast } from '@/ui/kit';
import { Bars, Drawer, EmptyRow, Row, Stat, StatusBadge, SubTabs, Table, Td, ago, useHub, useRecords } from './ui';

export function OrdersTab() {
  const [tab, setTab] = useState<'orders' | 'carts' | 'reports'>('orders');
  return (
    <>
      <SubTabs value={tab} onChange={setTab} tabs={[['orders', 'Orders'], ['carts', 'Abandoned carts'], ['reports', 'Sales reports']]} />
      {tab === 'orders' && <OrderList />}
      {tab === 'carts' && <Carts />}
      {tab === 'reports' && <Reports />}
    </>
  );
}

function OrderList() {
  const { site, fmt } = useHub();
  const { items, save, reload } = useRecords<Order>('order');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [open, setOpen] = useState<BizRecord<Order> | null>(null);
  const [busy, setBusy] = useState(false);
  const list = (items ?? []).filter((o) => (!status || o.data.status === status) && (!q || `${o.data.number} ${o.data.name} ${o.data.email}`.toLowerCase().includes(q.toLowerCase())));
  const setStatusTo = async (o: BizRecord<Order>, s: Order['status']) => { const r = await save({ ...o.data, status: s }, o.id); if (r) { setOpen(r); toast.success(`Order #${o.data.number} marked ${s}`); } };
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative max-w-xs flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-denim-300" /><Input className="pl-9" placeholder="Search orders" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select className="w-44" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{['pending', 'paid', 'fulfilled', 'cancelled', 'refunded'].map((s) => <option key={s} value={s}>{s}</option>)}</Select>
      </div>
      <Table head={['Order', 'Customer', 'Date', 'Items', 'Total', 'Status']}>
        {items && list.length === 0 && <EmptyRow cols={6} text="No orders yet. Orders from your live store appear here." />}
        {list.map((o) => (
          <Row key={o.id} onClick={() => setOpen(o)}>
            <Td><b>#{o.data.number}</b></Td><Td>{o.data.name}<div className="text-xs text-ink-faint">{o.data.email}</div></Td>
            <Td>{ago(o.createdAt)}</Td><Td>{o.data.items.reduce((n, i) => n + i.qty, 0)}</Td><Td><b>{fmt(o.data.total)}</b></Td><Td><StatusBadge s={o.data.status} /></Td>
          </Row>
        ))}
      </Table>
      {open && (
        <Drawer open onClose={() => setOpen(null)} title={`Order #${open.data.number}`} footer={<>
          {open.data.status === 'pending' && <Button loading={busy} onClick={async () => { setBusy(true); try { await repo.bizOp(site.id, 'mark_order_paid', { orderId: open.id, ref: 'EFT / manual' }); await reload(); const fresh = (await repo.listRecords<Order>(site.id, 'order')).find((x) => x.id === open.id); if (fresh) setOpen(fresh); toast.success('Marked paid — stock, loyalty points and receipt handled'); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); } }}>Mark as paid</Button>}
          {open.data.status === 'paid' && <Button onClick={() => setStatusTo(open, 'fulfilled')}>Mark fulfilled</Button>}
          {['pending', 'paid'].includes(open.data.status) && <Button variant="secondary" onClick={() => setStatusTo(open, 'cancelled')}>Cancel order</Button>}
          {['paid', 'fulfilled'].includes(open.data.status) && <Button variant="secondary" onClick={() => setStatusTo(open, 'refunded')}>Mark refunded</Button>}
        </>}>
          <div className="flex items-center gap-2"><StatusBadge s={open.data.status} /><span className="text-sm text-ink-faint">{new Date(open.createdAt).toLocaleString()} · {open.data.payment.provider}{open.data.payment.ref ? ` · ${open.data.payment.ref}` : ''}</span></div>
          <Card className="divide-y divide-line dark:divide-line-dark">
            {open.data.items.map((i, n) => <div key={n} className="flex justify-between p-3 text-sm"><span>{i.qty} × {i.name}</span><b>{fmt(i.price * i.qty)}</b></div>)}
            <div className="space-y-1 p-3 text-sm">
              <div className="flex justify-between"><span>Subtotal</span><span>{fmt(open.data.subtotal)}</span></div>
              {open.data.discount > 0 && <div className="flex justify-between"><span>Discount {open.data.couponCode && `(${open.data.couponCode})`}</span><span>−{fmt(open.data.discount)}</span></div>}
              <div className="flex justify-between"><span>Shipping {open.data.shippingMethod && `· ${open.data.shippingMethod}`}</span><span>{fmt(open.data.shipping)}</span></div>
              {open.data.giftCard > 0 && <div className="flex justify-between"><span>Gift card</span><span>−{fmt(open.data.giftCard)}</span></div>}
              <div className="flex justify-between text-ink-faint"><span>VAT included</span><span>{fmt(open.data.tax)}</span></div>
              <div className="flex justify-between pt-1 text-base font-semibold"><span>Total</span><span>{fmt(open.data.total)}</span></div>
            </div>
          </Card>
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div><Label>Customer</Label><p>{open.data.name}<br />{open.data.email}<br />{open.data.phone}</p></div>
            {open.data.address && <div><Label>Deliver to</Label><p className="whitespace-pre-line">{open.data.address}</p></div>}
          </div>
          {open.data.downloads.length > 0 && <div><Label>Delivered downloads</Label>{open.data.downloads.map((d) => <p key={d.url} className="text-sm">{d.name}</p>)}</div>}
          <div><Label>Internal notes</Label><Textarea rows={3} defaultValue={open.data.notes} onBlur={(e) => e.target.value !== open.data.notes && save({ ...open.data, notes: e.target.value }, open.id)} /></div>
        </Drawer>
      )}
    </>
  );
}

function Carts() {
  const { site, fmt } = useHub();
  const { items, reload } = useRecords<Cart>('cart');
  const open = (items ?? []).filter((c) => !c.data.recoveredOrderId);
  const recovered = (items ?? []).filter((c) => c.data.recoveredOrderId);
  return (
    <>
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Stat label="Abandoned" value={open.length} sub={fmt(open.reduce((n, c) => n + c.data.total, 0)) + ' at stake'} />
        <Stat label="Recovered" value={recovered.length} sub={fmt(recovered.reduce((n, c) => n + c.data.total, 0)) + ' won back'} />
        <Stat label="Recovery rate" value={`${items?.length ? Math.round((recovered.length / items.length) * 100) : 0}%`} sub="Automatic reminders run on schedule" />
      </div>
      <Table head={['Customer', 'Items', 'Value', 'Last active', 'Reminder', '']}>
        {items && open.length === 0 && <EmptyRow cols={6} text="No abandoned carts. Carts are captured when a shopper enters their email at checkout." />}
        {open.map((c) => (
          <Row key={c.id}>
            <Td>{c.data.name || '—'}<div className="text-xs text-ink-faint">{c.data.email}</div></Td>
            <Td className="max-w-[240px] truncate">{c.data.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</Td>
            <Td><b>{fmt(c.data.total)}</b></Td><Td>{ago(c.updatedAt)}</Td>
            <Td>{c.data.remindedAt ? `Sent ${ago(c.data.remindedAt)}` : 'Not yet'}</Td>
            <Td><Button size="xs" variant="secondary" icon={<Mail className="h-3 w-3" />} onClick={async () => { try { await repo.bizOp(site.id, 'remind_cart', { cartId: c.id }); toast.success('Recovery email sent'); reload(); } catch (e: any) { toast.error(e.message); } }}>Send reminder</Button></Td>
          </Row>
        ))}
      </Table>
    </>
  );
}

function Reports() {
  const { fmt } = useHub();
  const { items } = useRecords<Order>('order');
  const paid = (items ?? []).filter((o) => ['paid', 'fulfilled'].includes(o.data.status));
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10); return { label: d.slice(5), value: paid.filter((o) => o.createdAt.startsWith(d)).reduce((n, o) => n + o.data.total, 0) }; });
  const byProduct: Record<string, { qty: number; revenue: number }> = {};
  paid.forEach((o) => o.data.items.forEach((i) => { const k = i.name; byProduct[k] = { qty: (byProduct[k]?.qty ?? 0) + i.qty, revenue: (byProduct[k]?.revenue ?? 0) + i.qty * i.price }; }));
  const top = Object.entries(byProduct).sort((a, b) => b[1].revenue - a[1].revenue);
  const revenue = paid.reduce((n, o) => n + o.data.total, 0);
  const exportCsv = () => {
    const rows = [['Order', 'Date', 'Customer', 'Email', 'Status', 'Subtotal', 'Discount', 'Shipping', 'VAT', 'Total'], ...(items ?? []).map((o) => [o.data.number, o.createdAt.slice(0, 10), o.data.name, o.data.email, o.data.status, o.data.subtotal, o.data.discount, o.data.shipping, o.data.tax, o.data.total])];
    navigator.clipboard?.writeText(rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')).then(() => toast.success('Orders CSV copied — paste into Excel or Sheets')).catch(() => toast.error('Copy failed'));
  };
  return (
    <>
      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        <Stat label="Revenue" value={fmt(revenue)} sub="All paid orders" />
        <Stat label="Orders" value={paid.length} />
        <Stat label="Average order" value={fmt(paid.length ? revenue / paid.length : 0)} />
        <Stat label="VAT collected" value={fmt(paid.reduce((n, o) => n + o.data.tax, 0))} />
      </div>
      <Card className="mb-5 p-6"><div className="mb-4 flex justify-between"><h3 className="font-semibold">Revenue · last 30 days</h3><Button size="xs" variant="secondary" onClick={exportCsv}>Copy CSV</Button></div><Bars data={days} format={fmt} /></Card>
      <Table head={['Product', 'Units sold', 'Revenue']}>
        {top.length === 0 && <EmptyRow cols={3} text="No sales yet." />}
        {top.map(([name, v]) => <Row key={name}><Td>{name}</Td><Td>{v.qty}</Td><Td><b>{fmt(v.revenue)}</b></Td></Row>)}
      </Table>
    </>
  );
}
