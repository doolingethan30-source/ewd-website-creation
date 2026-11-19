'use client';
import { FileText, Mail, MessageSquare, Plus, Search, Star, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { uid } from '@/core/blocks';
import { biz } from '@/core/biz/defaults';
import { invoiceTotals } from '@/core/biz/owner';
import type { Activity, BizRecord, Booking, Contact, Deal, Invoice, Order } from '@/core/biz/types';
import { repo } from '@/data';
import { Badge, Button, Card, IconButton, Input, Label, Select, Textarea, Toggle, confirmDialog, toast } from '@/ui/kit';
import { Drawer, EmptyRow, Row, Stat, StatusBadge, SubTabs, Table, Td, ago, useHub, useRecords } from './ui';

export function CrmTab() {
  const [tab, setTab] = useState<'contacts' | 'pipeline' | 'invoices'>('contacts');
  return (
    <>
      <SubTabs value={tab} onChange={setTab} tabs={[['contacts', 'Customers & leads'], ['pipeline', 'Sales pipeline'], ['invoices', 'Invoices & quotes']]} />
      {tab === 'contacts' && <Contacts />}
      {tab === 'pipeline' && <Pipeline />}
      {tab === 'invoices' && <Invoices />}
    </>
  );
}

const blankContact = (): Contact => ({ name: '', email: '', phone: '', tags: [], source: 'manual', notes: '', points: 0, totalSpent: 0, orders: 0, lastSeen: new Date().toISOString(), marketingOptIn: false });

function Contacts() {
  const { fmt } = useHub();
  const { items, save, remove } = useRecords<Contact>('contact');
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const [open, setOpen] = useState<{ id?: string; data: Contact } | null>(null);
  const tags = useMemo(() => Array.from(new Set((items ?? []).flatMap((c) => c.data.tags))).sort(), [items]);
  const list = (items ?? []).filter((c) => (!tag || c.data.tags.includes(tag)) && (!q || `${c.data.name} ${c.data.email} ${c.data.phone} ${c.data.company ?? ''}`.toLowerCase().includes(q.toLowerCase())));
  const exportCsv = () => {
    const rows = [['Name', 'Email', 'Phone', 'Tags', 'Source', 'Orders', 'Total spent', 'Points', 'Marketing'], ...list.map((c) => [c.data.name, c.data.email, c.data.phone, c.data.tags.join(' '), c.data.source, c.data.orders, c.data.totalSpent, c.data.points, c.data.marketingOptIn ? 'yes' : 'no'])];
    navigator.clipboard?.writeText(rows.map((r) => r.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n')).then(() => toast.success(`${list.length} contacts copied as CSV`)).catch(() => {});
  };
  return (
    <>
      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        <Stat label="Contacts" value={items?.length ?? '—'} />
        <Stat label="Customers" value={(items ?? []).filter((c) => c.data.orders > 0).length} />
        <Stat label="Subscribed to marketing" value={(items ?? []).filter((c) => c.data.marketingOptIn).length} />
        <Stat label="Lifetime revenue" value={fmt((items ?? []).reduce((n, c) => n + c.data.totalSpent, 0))} />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative max-w-xs flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-denim-300" /><Input className="pl-9" placeholder="Search contacts" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select className="w-44" value={tag} onChange={(e) => setTag(e.target.value)}><option value="">All tags</option>{tags.map((t) => <option key={t}>{t}</option>)}</Select>
        <Button variant="secondary" onClick={exportCsv}>Copy CSV</Button>
        <Button className="ml-auto" icon={<Plus className="h-4 w-4" />} onClick={() => setOpen({ data: blankContact() })}>Add contact</Button>
      </div>
      <Table head={['Name', 'Tags', 'Source', 'Orders', 'Spent', 'Points', 'Last seen']}>
        {items && list.length === 0 && <EmptyRow cols={7} text="No contacts yet. Form submissions, orders, bookings, RSVPs and newsletter sign-ups add contacts automatically." />}
        {list.map((c) => (
          <Row key={c.id} onClick={() => setOpen({ id: c.id, data: c.data })}>
            <Td><b>{c.data.name || '—'}</b><div className="text-xs text-ink-faint">{c.data.email}</div></Td>
            <Td><div className="flex flex-wrap gap-1">{c.data.tags.slice(0, 3).map((t) => <Badge key={t}>{t}</Badge>)}</div></Td>
            <Td className="text-ink-muted">{c.data.source}</Td><Td>{c.data.orders}</Td><Td>{fmt(c.data.totalSpent)}</Td><Td>{c.data.points}</Td><Td>{ago(c.data.lastSeen)}</Td>
          </Row>
        ))}
      </Table>
      {open && <ContactDrawer state={open} onClose={() => setOpen(null)} onSave={async (d) => { if (!/\S+@\S+\.\S+/.test(d.email)) return toast.error('Enter a valid email'); const r = await save(d, open.id); if (r) { toast.success('Contact saved'); setOpen({ id: r.id, data: r.data }); } }} onDelete={async () => { if (open.id && await confirmDialog({ title: 'Delete contact?', body: 'Their orders and bookings are kept.', confirmLabel: 'Delete', danger: true })) { await remove(open.id); setOpen(null); } }} />}
    </>
  );
}

function ContactDrawer({ state, onClose, onSave, onDelete }: { state: { id?: string; data: Contact }; onClose: () => void; onSave: (d: Contact) => void; onDelete: () => void }) {
  const { site, fmt } = useHub();
  const [d, setD] = useState(state.data);
  const [tag, setTag] = useState('');
  const [msg, setMsg] = useState({ channel: 'email', subject: '', body: '' });
  const [tab, setTab] = useState<'profile' | 'activity' | 'message'>('profile');
  const activity = useRecords<Activity>('activity');
  const orders = useRecords<Order>('order');
  const bookings = useRecords<Booking>('booking');
  const deals = useRecords<Deal>('deal');
  const mine = (activity.items ?? []).filter((a) => a.data.contactId === state.id);
  const myOrders = (orders.items ?? []).filter((o) => o.data.contactId === state.id || o.data.email === d.email);
  const myBookings = (bookings.items ?? []).filter((b) => b.data.email === d.email);
  const tier = d.points >= 500 ? 'Gold' : d.points >= 150 ? 'Silver' : 'Bronze';
  return (
    <Drawer open onClose={onClose} wide title={state.id ? d.name || d.email : 'New contact'} footer={<>{state.id && <Button variant="ghost" className="mr-auto !text-red-600" onClick={onDelete}>Delete</Button>}<Button onClick={() => onSave(d)}>Save contact</Button></>}>
      {state.id && <SubTabs value={tab} onChange={setTab} tabs={[['profile', 'Profile'], ['activity', `Activity (${mine.length})`], ['message', 'Send message']]} />}
      {tab === 'profile' && <>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Name</Label><Input value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} /></div>
          <div><Label>Company</Label><Input value={d.company ?? ''} onChange={(e) => setD({ ...d, company: e.target.value })} /></div>
          <div><Label>Email</Label><Input type="email" value={d.email} onChange={(e) => setD({ ...d, email: e.target.value.toLowerCase() })} /></div>
          <div><Label>Phone</Label><Input value={d.phone} onChange={(e) => setD({ ...d, phone: e.target.value })} /></div>
        </div>
        <div><Label>Tags</Label><div className="mb-2 flex flex-wrap gap-1.5">{d.tags.map((t) => <span key={t} className="inline-flex items-center gap-1 rounded-full bg-salt px-2.5 py-0.5 text-xs dark:bg-denim-800">{t}<button onClick={() => setD({ ...d, tags: d.tags.filter((x) => x !== t) })} aria-label={`Remove ${t}`}>×</button></span>)}</div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (tag.trim() && !d.tags.includes(tag.trim())) setD({ ...d, tags: [...d.tags, tag.trim().toLowerCase()] }); setTag(''); }}><Input className="h-9" placeholder="Add tag (e.g. vip)" value={tag} onChange={(e) => setTag(e.target.value)} /><Button size="sm" variant="secondary" type="submit">Add</Button></form></div>
        <div className="grid grid-cols-3 gap-3">
          <Card className="p-3"><div className="text-xs text-ink-faint">Lifetime spend</div><b>{fmt(d.totalSpent)}</b></Card>
          <Card className="p-3"><div className="text-xs text-ink-faint">Orders</div><b>{d.orders}</b></Card>
          <Card className="p-3"><div className="flex items-center gap-1 text-xs text-ink-faint"><Star className="h-3 w-3 text-ink-faint" />Loyalty · {tier}</div><div className="flex items-center gap-2"><Input type="number" className="h-8 w-24" value={d.points} onChange={(e) => setD({ ...d, points: Number(e.target.value) })} /><span className="text-xs">pts</span></div></Card>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-salt p-3 dark:bg-denim-800"><div><b className="text-sm">Email marketing consent</b><p className="text-xs text-ink-faint">Only opted-in contacts receive campaigns (POPIA).</p></div><Toggle checked={d.marketingOptIn} onChange={(v) => setD({ ...d, marketingOptIn: v })} /></div>
        <div><Label>Notes</Label><Textarea rows={3} value={d.notes} onChange={(e) => setD({ ...d, notes: e.target.value })} /></div>
        {state.id && <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={<Plus className="h-3.5 w-3.5" />} onClick={async () => { const r = await deals.save({ title: `Opportunity — ${d.name || d.email}`, contactId: state.id!, value: 0, stage: 'lead', notes: '' }); if (r) toast.success('Deal added to pipeline'); }}>Create deal</Button>
          <Button size="sm" variant="secondary" icon={<FileText className="h-3.5 w-3.5" />} onClick={async () => { const n = (await repo.listRecords(site.id, 'invoice')).length + 1; await repo.saveRecord<Invoice>(site.id, 'invoice', { type: 'quote', number: `Q-${String(n).padStart(4, '0')}`, contactId: state.id!, clientName: d.name, clientEmail: d.email, items: [{ id: uid('l'), description: '', qty: 1, price: 0 }], taxRate: biz(site).commerce.taxRate, status: 'draft', issueDate: new Date().toISOString().slice(0, 10), dueDate: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), notes: '', payments: [] }); toast.success('Draft quote created in Invoices & quotes'); }}>New quote</Button>
        </div>}
        {(myOrders.length > 0 || myBookings.length > 0) && <div className="space-y-2"><Label>History</Label>
          {myOrders.map((o) => <div key={o.id} className="flex justify-between rounded-lg bg-salt px-3 py-2 text-sm dark:bg-denim-800"><span>Order #{o.data.number} · {ago(o.createdAt)}</span><span className="flex items-center gap-2">{fmt(o.data.total)} <StatusBadge s={o.data.status} /></span></div>)}
          {myBookings.map((b) => <div key={b.id} className="flex justify-between rounded-lg bg-salt px-3 py-2 text-sm dark:bg-denim-800"><span>{b.data.serviceName} · {b.data.start.replace('T', ' ')}</span><StatusBadge s={b.data.status} /></div>)}
        </div>}
      </>}
      {tab === 'activity' && <ol className="relative space-y-3 border-l border-line pl-4 dark:border-line-dark-strong">{mine.length === 0 && <p className="text-sm text-ink-faint">No activity yet.</p>}{mine.map((a) => <li key={a.id} className="text-sm"><span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-denim-600 dark:bg-denim-200" /><div>{a.data.text}</div><div className="text-xs text-ink-faint">{ago(a.createdAt)} · {a.data.type}</div></li>)}</ol>}
      {tab === 'message' && <div className="space-y-3">
        <div className="flex gap-2">{(['email', 'sms'] as const).map((c) => <Button key={c} size="sm" variant={msg.channel === c ? 'navy' : 'secondary'} icon={c === 'email' ? <Mail className="h-3.5 w-3.5" /> : <MessageSquare className="h-3.5 w-3.5" />} onClick={() => setMsg({ ...msg, channel: c })}>{c === 'email' ? 'Email' : 'SMS'}</Button>)}</div>
        {msg.channel === 'email' && <div><Label>Subject</Label><Input value={msg.subject} onChange={(e) => setMsg({ ...msg, subject: e.target.value })} /></div>}
        <div><Label>Message</Label><Textarea rows={6} value={msg.body} onChange={(e) => setMsg({ ...msg, body: e.target.value })} /></div>
        <Button disabled={!msg.body.trim()} onClick={async () => { try { await repo.bizOp(site.id, 'send_message', { contactId: state.id, ...msg }); toast.success(repo.mode === 'demo' ? 'Recorded in the outbox (demo mode does not send real messages)' : 'Message sent'); setMsg({ ...msg, subject: '', body: '' }); activity.reload(); } catch (e: any) { toast.error(e.message); } }}>Send {msg.channel === 'sms' ? 'SMS' : 'email'}</Button>
      </div>}
    </Drawer>
  );
}

const STAGES: Deal['stage'][] = ['lead', 'qualified', 'proposal', 'won', 'lost'];

function Pipeline() {
  const { fmt } = useHub();
  const { items, save, remove } = useRecords<Deal>('deal');
  const contacts = useRecords<Contact>('contact');
  const [drag, setDrag] = useState<string | null>(null);
  const [edit, setEdit] = useState<{ id?: string; data: Deal } | null>(null);
  const name = (id: string) => contacts.items?.find((c) => c.id === id)?.data.name ?? '';
  const open = (items ?? []).filter((d) => !['won', 'lost'].includes(d.data.stage));
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <Stat label="Open pipeline" value={fmt(open.reduce((n, d) => n + d.data.value, 0))} sub={`${open.length} deals`} />
        <Stat label="Won" value={fmt((items ?? []).filter((d) => d.data.stage === 'won').reduce((n, d) => n + d.data.value, 0))} />
        <Button className="ml-auto" icon={<Plus className="h-4 w-4" />} onClick={() => setEdit({ data: { title: '', contactId: '', value: 0, stage: 'lead', notes: '' } })}>New deal</Button>
      </div>
      <div className="grid gap-3 overflow-x-auto pb-2" style={{ gridTemplateColumns: 'repeat(5, minmax(220px, 1fr))' }}>
        {STAGES.map((st) => {
          const deals = (items ?? []).filter((d) => d.data.stage === st);
          return (
            <div key={st} onDragOver={(e) => e.preventDefault()} onDrop={async () => { const d = items?.find((x) => x.id === drag); if (d && d.data.stage !== st) await save({ ...d.data, stage: st }, d.id); setDrag(null); }} className="min-h-[320px] rounded-2xl bg-salt-200/60 p-2 dark:bg-denim-900">
              <div className="mb-2 flex items-center justify-between px-2 pt-1"><span className="text-sm font-semibold capitalize">{st}</span><span className="text-xs text-ink-faint">{fmt(deals.reduce((n, d) => n + d.data.value, 0))}</span></div>
              <div className="space-y-2">
                {deals.map((d) => (
                  <div key={d.id} draggable onDragStart={() => setDrag(d.id)} onClick={() => setEdit({ id: d.id, data: d.data })} className="cursor-grab rounded-xl border border-line bg-white p-3 shadow-sm active:cursor-grabbing dark:border-line-dark-strong dark:bg-denim-800">
                    <div className="text-sm font-medium">{d.data.title}</div>
                    <div className="mt-1 flex justify-between text-xs text-ink-faint"><span>{name(d.data.contactId) || '—'}</span><b className="text-ink-soft dark:text-salt">{fmt(d.data.value)}</b></div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-xs text-ink-faint">Drag deals between stages. Automations can create deals automatically.</p>
      {edit && (
        <Drawer open onClose={() => setEdit(null)} title={edit.id ? 'Edit deal' : 'New deal'} footer={<>{edit.id && <Button variant="ghost" className="mr-auto !text-red-600" onClick={async () => { await remove(edit.id!); setEdit(null); }}>Delete</Button>}<Button onClick={async () => { if (!edit.data.title.trim()) return toast.error('Give the deal a title'); await save(edit.data, edit.id); setEdit(null); }}>Save</Button></>}>
          <div><Label>Title</Label><Input value={edit.data.title} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, title: e.target.value } })} /></div>
          <div className="grid grid-cols-2 gap-2"><div><Label>Value</Label><Input type="number" min={0} value={edit.data.value} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, value: Number(e.target.value) } })} /></div><div><Label>Stage</Label><Select value={edit.data.stage} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, stage: e.target.value as any } })}>{STAGES.map((s) => <option key={s} value={s}>{s}</option>)}</Select></div></div>
          <div><Label>Contact</Label><Select value={edit.data.contactId} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, contactId: e.target.value } })}><option value="">—</option>{contacts.items?.map((c) => <option key={c.id} value={c.id}>{c.data.name || c.data.email}</option>)}</Select></div>
          <div><Label>Notes</Label><Textarea rows={4} value={edit.data.notes} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, notes: e.target.value } })} /></div>
        </Drawer>
      )}
    </>
  );
}

function Invoices() {
  const { site, fmt } = useHub();
  const { items, save, remove, reload } = useRecords<Invoice>('invoice');
  const contacts = useRecords<Contact>('contact');
  const [edit, setEdit] = useState<{ id?: string; data: Invoice } | null>(null);
  const [preview, setPreview] = useState(false);
  const newDoc = (type: Invoice['type']) => {
    const n = (items ?? []).filter((i) => i.data.type === type).length + 1;
    setEdit({ data: { type, number: `${type === 'invoice' ? 'INV' : 'Q'}-${String(n).padStart(4, '0')}`, contactId: '', clientName: '', clientEmail: '', items: [{ id: uid('l'), description: '', qty: 1, price: 0 }], taxRate: biz(site).commerce.taxRate, status: 'draft', issueDate: new Date().toISOString().slice(0, 10), dueDate: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10), notes: '', payments: [] } });
    setPreview(false);
  };
  const all = (items ?? []).map((i) => ({ ...i, t: invoiceTotals(i.data), overdue: i.data.type === 'invoice' && i.data.status === 'sent' && i.data.dueDate < new Date().toISOString().slice(0, 10) }));
  const outstanding = all.filter((i) => i.data.type === 'invoice' && !['paid', 'draft'].includes(i.data.status)).reduce((n, i) => n + i.t.due, 0);
  const d = edit?.data;
  const t = d ? invoiceTotals(d) : null;
  const up = (patch: Partial<Invoice>) => edit && setEdit({ ...edit, data: { ...edit.data, ...patch } });
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-4">
        <Stat label="Outstanding" value={fmt(outstanding)} sub={`${all.filter((i) => i.overdue).length} overdue`} />
        <Stat label="Paid (all time)" value={fmt(all.reduce((n, i) => n + i.t.paid, 0))} />
        <div className="ml-auto flex gap-2"><Button variant="secondary" onClick={() => newDoc('quote')}>New quote</Button><Button icon={<Plus className="h-4 w-4" />} onClick={() => newDoc('invoice')}>New invoice</Button></div>
      </div>
      <Table head={['Number', 'Client', 'Issued', 'Due', 'Total', 'Balance', 'Status']}>
        {items?.length === 0 && <EmptyRow cols={7} text="No invoices or quotes yet." />}
        {all.map((i) => <Row key={i.id} onClick={() => { setEdit({ id: i.id, data: i.data }); setPreview(false); }}><Td><b>{i.data.number}</b><div className="text-xs capitalize text-ink-faint">{i.data.type}</div></Td><Td>{i.data.clientName}</Td><Td>{i.data.issueDate}</Td><Td>{i.data.type === 'invoice' ? i.data.dueDate : '—'}</Td><Td>{fmt(i.t.total)}</Td><Td><b>{i.data.type === 'invoice' ? fmt(i.t.due) : '—'}</b></Td><Td><StatusBadge s={i.overdue ? 'overdue' : i.data.status} /></Td></Row>)}
      </Table>
      {edit && d && t && (
        <Drawer open wide onClose={() => setEdit(null)} title={`${d.type === 'invoice' ? 'Invoice' : 'Quote'} ${d.number}`} footer={<>
          {edit.id && <Button variant="ghost" className="mr-auto !text-red-600" onClick={async () => { if (await confirmDialog({ title: `Delete ${d.number}?`, confirmLabel: 'Delete', danger: true })) { await remove(edit.id!); setEdit(null); } }}>Delete</Button>}
          <Button variant="secondary" onClick={() => setPreview(!preview)}>{preview ? 'Edit' : 'Preview'}</Button>
          {d.type === 'quote' && edit.id && <Button variant="secondary" onClick={async () => { const n = all.filter((i) => i.data.type === 'invoice').length + 1; const r = await save({ ...d, type: 'invoice', number: `INV-${String(n).padStart(4, '0')}`, status: 'draft' }); await save({ ...d, status: 'accepted' }, edit.id); if (r) { setEdit({ id: r.id, data: r.data }); toast.success('Converted to invoice'); } }}>Convert to invoice</Button>}
          <Button variant="secondary" onClick={async () => { const r = await save(d, edit.id); if (r) { setEdit({ id: r.id, data: r.data }); toast.success('Saved'); } }}>Save</Button>
          <Button onClick={async () => { const r = await save(d, edit.id); if (!r) return; try { await repo.bizOp(site.id, 'send_invoice', { invoiceId: r.id }); await reload(); setEdit(null); toast.success(repo.mode === 'demo' ? 'Recorded in the outbox (demo does not send email)' : `Sent to ${d.clientEmail}`); } catch (e: any) { toast.error(e.message); } }}>Save & send</Button>
        </>}>
          {preview ? (
            <div className="rounded-xl border border-line bg-white p-8 text-sm text-ink dark:border-line-dark-strong">
              <div className="flex justify-between"><div><div className="text-xl font-semibold tracking-[-.02em]">{site.name}</div><div className="text-ink-faint">{d.type === 'invoice' ? 'Tax invoice' : 'Quotation'} {d.number}</div></div><div className="text-right text-ink-muted">Issued {d.issueDate}{d.type === 'invoice' && <><br />Due {d.dueDate}</>}</div></div>
              <div className="mt-6"><div className="text-xs uppercase text-ink-faint">Bill to</div>{d.clientName}<br />{d.clientEmail}</div>
              <table className="mt-6 w-full"><thead className="border-b text-left text-xs uppercase text-ink-faint"><tr><th className="py-2">Description</th><th>Qty</th><th>Price</th><th className="text-right">Amount</th></tr></thead><tbody>{d.items.map((l) => <tr key={l.id} className="border-b border-denim-50"><td className="py-2">{l.description}</td><td>{l.qty}</td><td>{fmt(l.price)}</td><td className="text-right">{fmt(l.qty * l.price)}</td></tr>)}</tbody></table>
              <div className="ml-auto mt-4 w-60 space-y-1"><div className="flex justify-between"><span>Subtotal</span><span>{fmt(t.subtotal)}</span></div><div className="flex justify-between"><span>VAT {d.taxRate}%</span><span>{fmt(t.tax)}</span></div><div className="flex justify-between border-t pt-1 font-bold"><span>Total</span><span>{fmt(t.total)}</span></div>{t.paid > 0 && <div className="flex justify-between text-emerald-700"><span>Paid</span><span>−{fmt(t.paid)}</span></div>}</div>
              {d.notes && <p className="mt-6 whitespace-pre-line text-ink-muted">{d.notes}</p>}
            </div>
          ) : <>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Client</Label><Select value={d.contactId} onChange={(e) => { const c = contacts.items?.find((x) => x.id === e.target.value); up({ contactId: e.target.value, clientName: c?.data.name ?? d.clientName, clientEmail: c?.data.email ?? d.clientEmail }); }}><option value="">— choose contact —</option>{contacts.items?.map((c) => <option key={c.id} value={c.id}>{c.data.name || c.data.email}</option>)}</Select></div>
              <div><Label>Status</Label><Select value={d.status} onChange={(e) => up({ status: e.target.value as any })}>{(d.type === 'invoice' ? ['draft', 'sent', 'paid'] : ['draft', 'sent', 'accepted', 'declined']).map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
              <div><Label>Client name</Label><Input value={d.clientName} onChange={(e) => up({ clientName: e.target.value })} /></div>
              <div><Label>Client email</Label><Input value={d.clientEmail} onChange={(e) => up({ clientEmail: e.target.value })} /></div>
              <div><Label>Issue date</Label><Input type="date" value={d.issueDate} onChange={(e) => up({ issueDate: e.target.value })} /></div>
              {d.type === 'invoice' && <div><Label>Due date</Label><Input type="date" value={d.dueDate} onChange={(e) => up({ dueDate: e.target.value })} /></div>}
            </div>
            <div className="space-y-2"><Label>Line items</Label>
              {d.items.map((l) => (
                <div key={l.id} className="grid grid-cols-[1fr_70px_110px_32px] gap-2">
                  <Input placeholder="Description" value={l.description} onChange={(e) => up({ items: d.items.map((x) => (x.id === l.id ? { ...x, description: e.target.value } : x)) })} />
                  <Input type="number" min={0} value={l.qty} onChange={(e) => up({ items: d.items.map((x) => (x.id === l.id ? { ...x, qty: Number(e.target.value) } : x)) })} />
                  <Input type="number" min={0} value={l.price} onChange={(e) => up({ items: d.items.map((x) => (x.id === l.id ? { ...x, price: Number(e.target.value) } : x)) })} />
                  <IconButton label="Remove line" onClick={() => up({ items: d.items.filter((x) => x.id !== l.id) })}><Trash2 className="h-4 w-4" /></IconButton>
                </div>
              ))}
              <Button size="xs" variant="secondary" onClick={() => up({ items: [...d.items, { id: uid('l'), description: '', qty: 1, price: 0 }] })}>Add line</Button>
            </div>
            <div className="ml-auto w-64 space-y-1 text-sm"><div className="flex justify-between"><span>Subtotal</span><span>{fmt(t.subtotal)}</span></div><div className="flex items-center justify-between gap-2"><span>VAT %</span><Input type="number" className="h-8 w-20" value={d.taxRate} onChange={(e) => up({ taxRate: Number(e.target.value) })} /><span>{fmt(t.tax)}</span></div><div className="flex justify-between font-semibold"><span>Total</span><span>{fmt(t.total)}</span></div>{d.type === 'invoice' && <div className="flex justify-between"><span>Balance due</span><b>{fmt(t.due)}</b></div>}</div>
            {d.type === 'invoice' && <div className="space-y-2 rounded-xl bg-salt p-3 dark:bg-denim-800"><Label>Payments received</Label>
              {d.payments.map((p, i) => <div key={i} className="flex justify-between text-sm"><span>{p.date} · {p.method}</span><b>{fmt(p.amount)}</b></div>)}
              {t.due > 0 && <Button size="xs" variant="secondary" onClick={() => { const payments = [...d.payments, { amount: t.due, date: new Date().toISOString().slice(0, 10), method: 'EFT' }]; up({ payments, status: 'paid' }); }}>Record full payment ({fmt(t.due)})</Button>}
            </div>}
            <div><Label>Notes / banking details</Label><Textarea rows={3} value={d.notes} onChange={(e) => up({ notes: e.target.value })} placeholder="Bank: FNB · Account 62000000000 · Ref INV-0001" /></div>
          </>}
        </Drawer>
      )}
    </>
  );
}
