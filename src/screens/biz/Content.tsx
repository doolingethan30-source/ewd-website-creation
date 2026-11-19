'use client';
import { BellRing, CheckCircle2, Download, Plus, Ticket, Trash2, Users } from 'lucide-react';
import { useState } from 'react';
import { uid } from '@/core/blocks';
import { biz } from '@/core/biz/defaults';
import { slugify } from '@/core/factory';
import type { BizRecord, CollectionField, ContentCollection, Course, Member, Rsvp, SiteEvent, WaitlistEntry } from '@/core/biz/types';
import { art } from '@/core/images';
import { usePicker } from '@/editor/Inspector';
import { Badge, Button, Card, IconButton, Input, Label, Select, Textarea, Toggle, confirmDialog, toast } from '@/ui/kit';
import { Drawer, EmptyRow, Row, Stat, StatusBadge, SubTabs, Table, Td, ago, downloadCsv, useHub, useRecords } from './ui';
import { repo } from '@/data';

// ================= CONTENT / CMS =================
export function ContentTab() {
  const [tab, setTab] = useState<'collections' | 'authors'>('collections');
  return (
    <>
      <SubTabs value={tab} onChange={setTab} tabs={[['collections', 'Collections (dynamic content)'], ['authors', 'Blog authors']]} />
      {tab === 'collections' ? <Collections /> : <Authors />}
      <Card className="mt-6 p-4 text-sm text-ink-muted dark:text-denim-300">Blog posts — with categories, tags, authors, scheduled publishing and members-only posts — are written in the editor’s <b>Blog</b> panel.</Card>
    </>
  );
}

const TEMPLATES: { name: string; fields: CollectionField[] }[] = [
  { name: 'Properties', fields: [{ key: 'title', label: 'Title', type: 'text' }, { key: 'image', label: 'Photo', type: 'image' }, { key: 'price', label: 'Price', type: 'number' }, { key: 'type', label: 'Type', type: 'select', options: ['House', 'Apartment', 'Townhouse'] }, { key: 'beds', label: 'Bedrooms', type: 'number' }, { key: 'description', label: 'Description', type: 'longtext' }] },
  { name: 'Menu', fields: [{ key: 'dish', label: 'Dish', type: 'text' }, { key: 'section', label: 'Section', type: 'select', options: ['Starters', 'Mains', 'Desserts', 'Drinks'] }, { key: 'price', label: 'Price', type: 'number' }, { key: 'description', label: 'Description', type: 'text' }, { key: 'vegetarian', label: 'Vegetarian', type: 'boolean' }] },
  { name: 'Projects', fields: [{ key: 'name', label: 'Project', type: 'text' }, { key: 'image', label: 'Cover', type: 'image' }, { key: 'client', label: 'Client', type: 'text' }, { key: 'service', label: 'Service', type: 'select', options: ['Brand', 'Web', 'Content'] }, { key: 'year', label: 'Year', type: 'number' }, { key: 'summary', label: 'Summary', type: 'longtext' }] },
  { name: 'Team', fields: [{ key: 'name', label: 'Name', type: 'text' }, { key: 'photo', label: 'Photo', type: 'image' }, { key: 'role', label: 'Role', type: 'text' }, { key: 'bio', label: 'Bio', type: 'longtext' }] },
  { name: 'Blank', fields: [{ key: 'title', label: 'Title', type: 'text' }] },
];

function Collections() {
  const { site, saveBiz } = useHub();
  const cms = biz(site).cms;
  const [openId, setOpenId] = useState<string | null>(null);
  const [schema, setSchema] = useState<ContentCollection | null>(null);
  const [item, setItem] = useState<{ col: ContentCollection; idx: number } | null>(null);
  const open = usePicker((s) => s.open);
  const col = cms.collections.find((c) => c.id === openId);
  const saveCol = (c: ContentCollection, msg?: string) => saveBiz({ cms: { ...cms, collections: cms.collections.some((x) => x.id === c.id) ? cms.collections.map((x) => (x.id === c.id ? c : x)) : [...cms.collections, c] } }, msg);
  if (col) {
    const titleKey = col.fields.find((f) => f.type === 'text')?.key ?? col.fields[0]?.key;
    return (
      <>
        <div className="mb-4 flex flex-wrap items-center gap-2"><button className="text-sm text-ink-muted hover:underline" onClick={() => setOpenId(null)}>← Collections</button><h3 className="font-semibold">{col.name}</h3><span className="text-sm text-ink-faint">{col.items.length} items</span><Button className="ml-auto" variant="secondary" onClick={() => setSchema(structuredClone(col))}>Edit fields</Button><Button icon={<Plus className="h-4 w-4" />} onClick={() => { const c = { ...col, items: [...col.items, { id: uid('it'), slug: `item-${col.items.length + 1}`, status: 'published' as const, data: {} }] }; saveCol(c); setItem({ col: c, idx: c.items.length - 1 }); }}>Add item</Button></div>
        <Table head={[...col.fields.slice(0, 4).map((f) => f.label), 'Status']}>
          {col.items.length === 0 && <EmptyRow cols={5} text="No items yet." />}
          {col.items.map((it, i) => <Row key={it.id} onClick={() => setItem({ col, idx: i })}>{col.fields.slice(0, 4).map((f) => <Td key={f.key}>{f.type === 'image' ? (it.data[f.key] ? <img src={it.data[f.key]} alt="" className="h-9 w-12 rounded object-cover" /> : '—') : f.type === 'boolean' ? (it.data[f.key] ? 'Yes' : 'No') : <span className={f.key === titleKey ? 'font-semibold' : ''}>{String(it.data[f.key] ?? '—')}</span>}</Td>)}<Td><StatusBadge s={it.status} /></Td></Row>)}
        </Table>
        <p className="mt-3 text-xs text-ink-faint">Show this collection on any page with a <b>Collection list</b> section. Changes appear on your live site after you publish.</p>
        {item && (() => {
          const it = item.col.items[item.idx];
          if (!it) return null;
          const set = (k: string, v: any) => setItem({ col: { ...item.col, items: item.col.items.map((x, j) => (j === item.idx ? { ...x, data: { ...x.data, [k]: v } } : x)) }, idx: item.idx });
          return (
            <Drawer open onClose={() => setItem(null)} title={String(it.data[titleKey] ?? 'Item')} footer={<><Button variant="ghost" className="mr-auto !text-red-600" onClick={async () => { await saveCol({ ...item.col, items: item.col.items.filter((_, j) => j !== item.idx) }, 'Item deleted'); setItem(null); }}>Delete</Button><Button onClick={async () => { const c = { ...item.col, items: item.col.items.map((x, j) => (j === item.idx ? { ...x, slug: slugify(String(x.data[titleKey] ?? x.slug)) } : x)) }; await saveCol(c, 'Item saved'); setItem(null); }}>Save item</Button></>}>
              {item.col.fields.map((f) => (
                <div key={f.key}>
                  <Label>{f.label}</Label>
                  {f.type === 'longtext' ? <Textarea rows={4} value={it.data[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} />
                    : f.type === 'number' ? <Input type="number" value={it.data[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value === '' ? '' : Number(e.target.value))} />
                    : f.type === 'boolean' ? <Toggle checked={!!it.data[f.key]} onChange={(v) => set(f.key, v)} />
                    : f.type === 'select' ? <Select value={it.data[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)}><option value="">—</option>{f.options?.map((o) => <option key={o}>{o}</option>)}</Select>
                    : f.type === 'date' ? <Input type="date" value={it.data[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} />
                    : f.type === 'image' ? <div className="flex items-center gap-3">{it.data[f.key] && <img src={it.data[f.key]} alt="" className="h-14 w-20 rounded object-cover" />}<Button size="sm" variant="secondary" onClick={() => open((url) => set(f.key, url))}>{it.data[f.key] ? 'Replace' : 'Choose image'}</Button></div>
                    : <Input value={it.data[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} />}
                </div>
              ))}
              <div className="flex items-center justify-between"><Label>Published</Label><Toggle checked={it.status === 'published'} onChange={(v) => setItem({ col: { ...item.col, items: item.col.items.map((x, j) => (j === item.idx ? { ...x, status: v ? 'published' : 'draft' } : x)) }, idx: item.idx })} /></div>
            </Drawer>
          );
        })()}
        {schema && <SchemaDrawer col={schema} onClose={() => setSchema(null)} onSave={async (c) => { await saveCol(c, 'Fields saved'); setSchema(null); }} />}
      </>
    );
  }
  return (
    <>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{TEMPLATES.map((t) => <button key={t.name} onClick={() => setSchema({ id: uid('col'), name: t.name === 'Blank' ? 'New collection' : t.name, slug: slugify(t.name), fields: structuredClone(t.fields), items: [] })} className="rounded-xl border border-dashed border-line p-3 text-left text-sm hover:border-line-strong dark:border-line-dark-strong"><Plus className="mb-1 h-4 w-4 text-ink-faint" /><b>{t.name}</b><div className="text-xs text-ink-faint">{t.fields.length} fields</div></button>)}</div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cms.collections.map((c) => <Card key={c.id} className="cursor-pointer p-5 hover:shadow-lift" onClick={() => setOpenId(c.id)}><b>{c.name}</b><div className="text-sm text-ink-faint">{c.items.length} items · {c.fields.length} fields</div></Card>)}
        {!cms.collections.length && <Card className="p-8 text-sm text-ink-faint sm:col-span-3">Collections power listings, menus, portfolios, team pages and more. Start from a template above.</Card>}
      </div>
      {schema && <SchemaDrawer col={schema} onClose={() => setSchema(null)} onSave={async (c) => { await saveCol(c, 'Collection created'); setSchema(null); setOpenId(c.id); }} />}
    </>
  );
}

function SchemaDrawer({ col, onClose, onSave }: { col: ContentCollection; onClose: () => void; onSave: (c: ContentCollection) => void }) {
  const [c, setC] = useState(col);
  const { site, saveBiz } = useHub();
  const exists = biz(site).cms.collections.some((x) => x.id === c.id);
  return (
    <Drawer open onClose={onClose} title={exists ? `Fields · ${c.name}` : 'New collection'} footer={<>{exists && <Button variant="ghost" className="mr-auto !text-red-600" onClick={async () => { if (await confirmDialog({ title: `Delete ${c.name}?`, body: 'All items are deleted.', confirmLabel: 'Delete', danger: true })) { await saveBiz({ cms: { ...biz(site).cms, collections: biz(site).cms.collections.filter((x) => x.id !== c.id) } }, 'Collection deleted'); onClose(); } }}>Delete collection</Button>}<Button onClick={() => c.name.trim() && c.fields.length ? onSave({ ...c, slug: slugify(c.name) }) : toast.error('Add a name and at least one field')}>Save</Button></>}>
      <div><Label>Collection name</Label><Input value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></div>
      <Label>Fields</Label>
      {c.fields.map((f, i) => (
        <div key={i} className="space-y-2 rounded-xl bg-salt p-3 dark:bg-denim-800">
          <div className="grid grid-cols-[1fr_140px_32px] gap-2">
            <Input value={f.label} onChange={(e) => setC({ ...c, fields: c.fields.map((x, j) => (j === i ? { ...x, label: e.target.value, key: exists ? x.key : slugify(e.target.value).replace(/-/g, '_') || x.key } : x)) })} />
            <Select value={f.type} onChange={(e) => setC({ ...c, fields: c.fields.map((x, j) => (j === i ? { ...x, type: e.target.value as any } : x)) })}>{['text', 'longtext', 'number', 'image', 'select', 'boolean', 'date', 'url'].map((t) => <option key={t}>{t}</option>)}</Select>
            <IconButton label="Remove field" onClick={() => setC({ ...c, fields: c.fields.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></IconButton>
          </div>
          {f.type === 'select' && <Input placeholder="Options, comma separated" value={(f.options ?? []).join(', ')} onChange={(e) => setC({ ...c, fields: c.fields.map((x, j) => (j === i ? { ...x, options: e.target.value.split(',').map((o) => o.trim()).filter(Boolean) } : x)) })} />}
          <div className="text-[11px] text-ink-faint">key: {f.key}</div>
        </div>
      ))}
      <Button size="sm" variant="secondary" onClick={() => setC({ ...c, fields: [...c.fields, { key: `field_${c.fields.length + 1}`, label: 'New field', type: 'text' }] })}>Add field</Button>
    </Drawer>
  );
}

function Authors() {
  const { site, saveBiz } = useHub();
  const cms = biz(site).cms;
  const [name, setName] = useState('');
  return (
    <Card className="max-w-xl space-y-3 p-5">
      {cms.authors.map((a) => <div key={a.id} className="flex items-center justify-between rounded-lg bg-salt px-3 py-2 text-sm dark:bg-denim-800"><b>{a.name}</b><button className="text-ink-faint hover:text-red-600" onClick={() => saveBiz({ cms: { ...cms, authors: cms.authors.filter((x) => x.id !== a.id) } })}>Remove</button></div>)}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) saveBiz({ cms: { ...cms, authors: [...cms.authors, { id: uid('au'), name: name.trim(), bio: '', avatar: art(name, 'avatar') }] } }, 'Author added'); setName(''); }}><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Author or contributor name" /><Button type="submit">Add</Button></form>
      <p className="text-xs text-ink-faint">Assign authors to posts in the editor’s Blog panel.</p>
    </Card>
  );
}

// ================= EVENTS =================
export function EventsTab() {
  const { site, saveBiz, fmt } = useHub();
  const events = biz(site).events;
  const rsvps = useRecords<Rsvp>('rsvp');
  const waitlist = useRecords<WaitlistEntry>('waitlist');
  const [edit, setEdit] = useState<SiteEvent | null>(null);
  const [att, setAtt] = useState<SiteEvent | null>(null);
  const open = usePicker((s) => s.open);
  const sold = (id: string) => (rsvps.items ?? []).filter((r) => r.data.eventId === id && r.data.status !== 'cancelled');
  return (
    <>
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Stat label="Upcoming events" value={events.filter((e) => e.start >= new Date().toISOString().slice(0, 16)).length} />
        <Stat label="Tickets / RSVPs" value={(rsvps.items ?? []).filter((r) => r.data.status !== 'cancelled').reduce((n, r) => n + r.data.qty, 0)} icon={<Ticket className="h-4 w-4 text-ink-faint" />} />
        <Stat label="Ticket revenue" value={fmt((rsvps.items ?? []).filter((r) => ['paid', 'checked_in'].includes(r.data.status)).reduce((n, r) => n + r.data.amount, 0))} />
      </div>
      <div className="mb-4 flex justify-end"><Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit({ id: uid('ev'), title: '', description: '', start: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10) + 'T18:00', end: new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10) + 'T21:00', venue: '', image: '', tickets: [{ id: uid('tk'), name: 'General admission', price: 0, quantity: 100 }], rsvpOnly: true, status: 'draft' })}>New event</Button></div>
      <Table head={['Event', 'Date', 'Tickets sold', 'Status', '']}>
        {events.length === 0 && <EmptyRow cols={5} text="No events yet." />}
        {events.map((e) => { const s = sold(e.id).reduce((n, r) => n + r.data.qty, 0); const cap = e.tickets.reduce((n, t) => n + t.quantity, 0); return <Row key={e.id} onClick={() => setEdit(structuredClone(e))}><Td><b>{e.title}</b><div className="text-xs text-ink-faint">{e.venue}</div></Td><Td>{new Date(e.start).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</Td><Td>{s} / {cap}</Td><Td><StatusBadge s={e.status} /></Td><Td><Button size="xs" variant="secondary" icon={<Users className="h-3 w-3" />} onClick={(ev) => { ev.stopPropagation(); setAtt(e); }}>Attendees</Button></Td></Row>; })}
      </Table>
      {edit && (
        <Drawer open wide onClose={() => setEdit(null)} title={edit.title || 'New event'} footer={<>{events.some((x) => x.id === edit.id) && <Button variant="ghost" className="mr-auto !text-red-600" onClick={async () => { await saveBiz({ events: events.filter((x) => x.id !== edit.id) }, 'Event deleted'); setEdit(null); }}>Delete</Button>}<Button onClick={async () => { if (!edit.title.trim()) return toast.error('Give the event a title'); await saveBiz({ events: events.some((x) => x.id === edit.id) ? events.map((x) => (x.id === edit.id ? edit : x)) : [...events, edit] }, 'Event saved — publish your site to update it live'); setEdit(null); }}>Save event</Button></>}>
          <div><Label>Title</Label><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></div>
          <div><Label>Description</Label><Textarea rows={3} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-2"><div><Label>Starts</Label><Input type="datetime-local" value={edit.start} onChange={(e) => setEdit({ ...edit, start: e.target.value })} /></div><div><Label>Ends</Label><Input type="datetime-local" value={edit.end} onChange={(e) => setEdit({ ...edit, end: e.target.value })} /></div></div>
          <div className="flex items-center justify-between rounded-lg border border-line px-3 py-2.5 dark:border-line-dark"><div><Label>Online event</Label><p className="text-xs text-ink-faint">Attendees get the joining link in their confirmation email.</p></div><Toggle checked={!!edit.online} onChange={(v) => setEdit({ ...edit, online: v })} /></div>
          {edit.online ? <div><Label hint="Zoom, Google Meet, Teams, YouTube Live…">Joining link</Label><Input type="url" placeholder="https://meet.google.com/…" value={edit.onlineUrl ?? ''} onChange={(e) => setEdit({ ...edit, onlineUrl: e.target.value })} /></div>
            : <div><Label>Venue</Label><Input value={edit.venue} onChange={(e) => setEdit({ ...edit, venue: e.target.value })} /></div>}
          <div className="flex items-center gap-3">{edit.image && <img src={edit.image} alt="" className="h-14 w-20 rounded object-cover" />}<Button size="sm" variant="secondary" onClick={() => open((url) => setEdit({ ...edit, image: url }))}>{edit.image ? 'Replace image' : 'Add image'}</Button></div>
          <div className="space-y-2"><Label>Ticket types</Label>
            {edit.tickets.map((t, i) => <div key={t.id} className="grid grid-cols-[1fr_100px_100px_32px] gap-2"><Input value={t.name} onChange={(e) => setEdit({ ...edit, tickets: edit.tickets.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} /><Input type="number" min={0} placeholder="Price" value={t.price} onChange={(e) => setEdit({ ...edit, tickets: edit.tickets.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) } : x)), rsvpOnly: false })} /><Input type="number" min={1} placeholder="Qty" value={t.quantity} onChange={(e) => setEdit({ ...edit, tickets: edit.tickets.map((x, j) => (j === i ? { ...x, quantity: Number(e.target.value) } : x)) })} /><IconButton label="Remove" onClick={() => setEdit({ ...edit, tickets: edit.tickets.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></IconButton></div>)}
            <Button size="xs" variant="secondary" onClick={() => setEdit({ ...edit, tickets: [...edit.tickets, { id: uid('tk'), name: 'VIP', price: 0, quantity: 20 }] })}>Add ticket type</Button>
            <p className="text-xs text-ink-faint">Set a price of 0 for free RSVPs. Paid tickets use your configured payment provider.</p>
          </div>
          <div className="flex items-center justify-between"><div><Label>Waitlist when sold out</Label><p className="text-xs text-ink-faint">Visitors can join; you notify them when tickets free up.</p></div><Toggle checked={!!edit.waitlist} onChange={(v) => setEdit({ ...edit, waitlist: v })} /></div>
          <div className="flex items-center justify-between"><Label>Published</Label><Toggle checked={edit.status === 'published'} onChange={(v) => setEdit({ ...edit, status: v ? 'published' : 'draft' })} /></div>
        </Drawer>
      )}
      {att && (
        <Drawer open wide onClose={() => setAtt(null)} title={`Attendees · ${att.title}`}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-[13px] text-ink-muted">{sold(att.id).reduce((n, r) => n + r.data.qty, 0)} attending · {sold(att.id).filter((r) => r.data.status === 'checked_in').length} checked in</span>
            <Button size="xs" variant="secondary" className="ml-auto" icon={<Download className="h-3 w-3" />} data-testid="guest-list-csv" onClick={() => downloadCsv(`${att.title}-guest-list.csv`, ['Name', 'Email', 'Ticket', 'Qty', 'Code', 'Status', 'Amount'], (rsvps.items ?? []).filter((r) => r.data.eventId === att.id).map((r) => [r.data.name, r.data.email, r.data.ticketName, r.data.qty, r.data.code, r.data.status, r.data.amount]))}>Export guest list</Button>
          </div>
          <Table head={['Name', 'Ticket', 'Qty', 'Code', 'Status', '']}>
            {sold(att.id).length === 0 && <EmptyRow cols={6} text="No attendees yet." />}
            {(rsvps.items ?? []).filter((r) => r.data.eventId === att.id).map((r: BizRecord<Rsvp>) => <Row key={r.id}><Td>{r.data.name}<div className="text-xs text-ink-faint">{r.data.email}</div></Td><Td>{r.data.ticketName}</Td><Td>{r.data.qty}</Td><Td><code className="font-mono text-xs">{r.data.code}</code></Td><Td><StatusBadge s={r.data.status} /></Td><Td>{r.data.status === 'paid' && <Button size="xs" variant="secondary" icon={<CheckCircle2 className="h-3 w-3" />} onClick={() => rsvps.save({ ...r.data, status: 'checked_in' }, r.id)}>Check in</Button>}</Td></Row>)}
          </Table>
          {(waitlist.items ?? []).some((w) => w.data.eventId === att.id) && <>
            <h4 className="t-heading mb-2 mt-6">Waitlist</h4>
            <Table head={['Name', 'Qty', 'Joined', 'Status', '']}>
              {(waitlist.items ?? []).filter((w) => w.data.eventId === att.id).map((w) => <Row key={w.id}><Td>{w.data.name}<div className="text-xs text-ink-faint">{w.data.email}</div></Td><Td>{w.data.qty}</Td><Td>{ago(w.createdAt)}</Td><Td><StatusBadge s={w.data.status} /></Td><Td>{w.data.status === 'waiting' && <Button size="xs" variant="secondary" icon={<BellRing className="h-3 w-3" />} onClick={async () => { try { await repo.bizOp(site.id, 'notify_waitlist', { entryId: w.id }); toast.success(`Emailed ${w.data.name || w.data.email}`); waitlist.reload(); } catch (e: any) { toast.error(e.message); } }}>Notify</Button>}</Td></Row>)}
            </Table>
          </>}
        </Drawer>
      )}
    </>
  );
}

// ================= COURSES & MEMBERS =================
export function LearningTab() {
  const [tab, setTab] = useState<'courses' | 'members' | 'settings'>('courses');
  return (
    <>
      <SubTabs value={tab} onChange={setTab} tabs={[['courses', 'Courses'], ['members', 'Members & progress'], ['settings', 'Membership settings']]} />
      {tab === 'courses' && <Courses />}
      {tab === 'members' && <Members />}
      {tab === 'settings' && <MemberSettings />}
    </>
  );
}

function Courses() {
  const { site, saveBiz } = useHub();
  const courses = biz(site).courses;
  const [edit, setEdit] = useState<Course | null>(null);
  return (
    <>
      <div className="mb-4 flex justify-end"><Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit({ id: uid('crs'), title: '', description: '', image: art(uid(), 'abstract'), price: 0, status: 'draft', lessons: [{ id: uid('ls'), title: 'Introduction', content: '', videoUrl: '', minutes: 10 }] })}>New course</Button></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map((c) => <Card key={c.id} className="cursor-pointer overflow-hidden hover:shadow-lift" onClick={() => setEdit(structuredClone(c))}>{c.image && <img src={c.image} alt="" className="aspect-[16/8] w-full object-cover" />}<div className="p-4"><div className="flex items-center justify-between"><b>{c.title}</b><StatusBadge s={c.status} /></div><div className="text-sm text-ink-faint">{c.lessons.length} lessons · {c.lessons.reduce((n, l) => n + l.minutes, 0)} min</div></div></Card>)}
        {!courses.length && <Card className="p-8 text-sm text-ink-faint sm:col-span-3">No courses yet. Lesson content is only delivered to signed-in members.</Card>}
      </div>
      {edit && (
        <Drawer open wide onClose={() => setEdit(null)} title={edit.title || 'New course'} footer={<>{courses.some((x) => x.id === edit.id) && <Button variant="ghost" className="mr-auto !text-red-600" onClick={async () => { await saveBiz({ courses: courses.filter((x) => x.id !== edit.id) }, 'Course deleted'); setEdit(null); }}>Delete</Button>}<Button onClick={async () => { if (!edit.title.trim()) return toast.error('Name the course'); await saveBiz({ courses: courses.some((x) => x.id === edit.id) ? courses.map((x) => (x.id === edit.id ? edit : x)) : [...courses, edit] }, 'Course saved — publish to update your site'); setEdit(null); }}>Save course</Button></>}>
          <div><Label>Title</Label><Input value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></div>
          <div><Label>Description</Label><Textarea rows={2} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
          <div className="flex items-center justify-between"><Label>Published</Label><Toggle checked={edit.status === 'published'} onChange={(v) => setEdit({ ...edit, status: v ? 'published' : 'draft' })} /></div>
          <Label>Lessons</Label>
          {edit.lessons.map((l, i) => (
            <Card key={l.id} className="space-y-2 p-3">
              <div className="grid grid-cols-[28px_1fr_80px_32px] items-center gap-2"><span className="text-sm text-ink-faint">{i + 1}</span><Input value={l.title} onChange={(e) => setEdit({ ...edit, lessons: edit.lessons.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} /><Input type="number" min={1} value={l.minutes} onChange={(e) => setEdit({ ...edit, lessons: edit.lessons.map((x, j) => (j === i ? { ...x, minutes: Number(e.target.value) } : x)) })} /><IconButton label="Remove lesson" onClick={() => setEdit({ ...edit, lessons: edit.lessons.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></IconButton></div>
              <Input placeholder="Video URL (YouTube, Vimeo or MP4) — optional" value={l.videoUrl} onChange={(e) => setEdit({ ...edit, lessons: edit.lessons.map((x, j) => (j === i ? { ...x, videoUrl: e.target.value } : x)) })} />
              <Textarea rows={3} placeholder="Lesson content" value={l.content} onChange={(e) => setEdit({ ...edit, lessons: edit.lessons.map((x, j) => (j === i ? { ...x, content: e.target.value } : x)) })} />
            </Card>
          ))}
          <Button size="sm" variant="secondary" onClick={() => setEdit({ ...edit, lessons: [...edit.lessons, { id: uid('ls'), title: `Lesson ${edit.lessons.length + 1}`, content: '', videoUrl: '', minutes: 10 }] })}>Add lesson</Button>
        </Drawer>
      )}
    </>
  );
}

function Members() {
  const { site } = useHub();
  const { items } = useRecords<Member>('member');
  const lessons = biz(site).courses.flatMap((c) => c.lessons);
  return (
    <Table head={['Member', 'Joined', 'Lessons completed', 'Progress']}>
      {items?.length === 0 && <EmptyRow cols={4} text="No members yet. Add a Member login section or a members-only page to your site." />}
      {items?.map((m) => { const done = Object.keys(m.data.progress ?? {}).filter((id) => lessons.some((l) => l.id === id)).length; return <Row key={m.id}><Td><b>{m.data.name || '—'}</b><div className="text-xs text-ink-faint">{m.data.email}</div></Td><Td>{ago(m.createdAt)}</Td><Td>{done} / {lessons.length}</Td><Td><div className="h-1.5 w-40 rounded-full bg-salt dark:bg-denim-800"><div className="h-full rounded-full bg-denim-600 dark:bg-denim-200" style={{ width: `${lessons.length ? (done / lessons.length) * 100 : 0}%` }} /></div></Td></Row>; })}
    </Table>
  );
}

function MemberSettings() {
  const { site, saveBiz } = useHub();
  const [m, setM] = useState(biz(site).members);
  return (
    <Card className="max-w-xl space-y-4 p-6">
      <div className="flex items-center justify-between"><div><Label>Member accounts</Label><p className="-mt-1 text-xs text-ink-faint">Lets visitors create accounts to access members-only pages, posts and courses.</p></div><Toggle checked={m.enabled} onChange={(v) => setM({ ...m, enabled: v })} /></div>
      <div className="flex items-center justify-between"><Label>Allow public sign-up</Label><Toggle checked={m.allowSignup} onChange={(v) => setM({ ...m, allowSignup: v })} /></div>
      <div><Label>Welcome message on locked pages</Label><Textarea rows={2} value={m.welcome} onChange={(e) => setM({ ...m, welcome: e.target.value })} /></div>
      <p className="text-xs text-ink-faint">Members-only content is removed from the public site snapshot and only delivered to signed-in members by the server. Mark pages as members-only in the editor’s Pages panel.</p>
      <Button onClick={() => saveBiz({ members: m }, 'Membership settings saved')}>Save</Button>
      <Badge tone="neutral">Members: separate from your EWD team accounts</Badge>
    </Card>
  );
}
