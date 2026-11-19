'use client';
import { CalendarDays, Plus, Trash2, UserRound } from 'lucide-react';
import { useState } from 'react';
import { uid } from '@/core/blocks';
import { biz } from '@/core/biz/defaults';
import { DEFAULT_HOURS } from '@/core/biz/defaults';
import { localNow, prettyTime } from '@/core/biz/slots';
import type { BizRecord, Booking, BookingService, StaffMember, WorkingHours } from '@/core/biz/types';
import { repo } from '@/data';
import { Badge, Button, Card, IconButton, Input, Label, Select, Textarea, Toggle, toast } from '@/ui/kit';
import { Drawer, EmptyRow, Row, Stat, StatusBadge, SubTabs, Table, Td, useHub, useRecords } from './ui';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function BookingsTab() {
  const [tab, setTab] = useState<'calendar' | 'services' | 'staff' | 'settings'>('calendar');
  return (
    <>
      <SubTabs value={tab} onChange={setTab} tabs={[['calendar', 'Bookings'], ['services', 'Services, classes & rooms'], ['staff', 'Staff & hours'], ['settings', 'Booking rules']]} />
      {tab === 'calendar' && <Calendar />}
      {tab === 'services' && <Services />}
      {tab === 'staff' && <Staff />}
      {tab === 'settings' && <Rules />}
    </>
  );
}

function Calendar() {
  const { site, fmt } = useHub();
  const { items, save, reload } = useRecords<Booking>('booking');
  const [view, setView] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [open, setOpen] = useState<BizRecord<Booking> | null>(null);
  const now = localNow();
  const list = (items ?? []).filter((b) => view === 'all' || (view === 'upcoming' ? b.data.end >= now : b.data.end < now)).sort((a, b) => (view === 'past' ? b.data.start.localeCompare(a.data.start) : a.data.start.localeCompare(b.data.start)));
  const groups: Record<string, BizRecord<Booking>[]> = {};
  list.forEach((b) => { (groups[b.data.start.slice(0, 10)] ??= []).push(b); });
  const upcoming = (items ?? []).filter((b) => b.data.start >= now && b.data.status !== 'cancelled');
  const setStatus = async (b: BizRecord<Booking>, status: Booking['status']) => {
    if (status === 'confirmed') { try { await repo.bizOp(site.id, 'confirm_booking', { bookingId: b.id }); await reload(); toast.success('Confirmed — customer notified'); setOpen(null); } catch (e: any) { toast.error(e.message); } return; }
    const r = await save({ ...b.data, status }, b.id); if (r) setOpen(r);
  };
  return (
    <>
      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        <Stat label="Upcoming" value={upcoming.length} icon={<CalendarDays className="h-4 w-4 text-ink-faint" />} />
        <Stat label="Awaiting confirmation" value={upcoming.filter((b) => b.data.status === 'pending').length} />
        <Stat label="Today" value={upcoming.filter((b) => b.data.start.startsWith(now.slice(0, 10))).length} />
        <Stat label="Deposits collected" value={fmt((items ?? []).reduce((n, b) => n + b.data.paid, 0))} />
      </div>
      <div className="mb-4 flex gap-2">{(['upcoming', 'past', 'all'] as const).map((v) => <Button key={v} size="sm" variant={view === v ? 'navy' : 'secondary'} onClick={() => setView(v)} className="capitalize">{v}</Button>)}</div>
      {items && !list.length && <Card className="p-12 text-center text-sm text-ink-faint">No {view} bookings. Add a Booking widget to your site to start taking bookings.</Card>}
      <div className="space-y-5">
        {Object.entries(groups).map(([day, bs]) => (
          <div key={day}>
            <div className="mb-2 text-sm font-semibold text-ink-muted">{new Date(day + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
            <Card className="divide-y divide-line dark:divide-line-dark">
              {bs.map((b) => (
                <button key={b.id} onClick={() => setOpen(b)} className="flex w-full items-center gap-4 p-4 text-left hover:bg-salt-50 dark:hover:bg-denim-800/50">
                  <div className="w-16 text-center"><div className="t-num text-lg font-semibold">{b.data.serviceName.includes('Room') || b.data.end.slice(0, 10) > b.data.start.slice(0, 10) ? 'Stay' : b.data.start.slice(11)}</div></div>
                  <div className="min-w-0 flex-1"><b>{b.data.serviceName}</b>{b.data.staffName && <span className="text-ink-faint"> · {b.data.staffName}</span>}{b.data.seats > 1 && <span className="text-ink-faint"> · {b.data.seats} {b.data.serviceName.toLowerCase().includes('room') ? 'rooms' : 'people'}</span>}<div className="truncate text-sm text-ink-muted">{b.data.name} · {b.data.email}{b.data.end.slice(0, 10) > b.data.start.slice(0, 10) ? ` · until ${b.data.end.slice(0, 10)}` : ''}</div></div>
                  {b.data.deposit > 0 && <span className="text-sm">{b.data.paid >= b.data.deposit ? <Badge tone="success">Deposit paid</Badge> : <Badge tone="warning">Deposit due</Badge>}</span>}
                  <StatusBadge s={b.data.status} />
                </button>
              ))}
            </Card>
          </div>
        ))}
      </div>
      {open && (
        <Drawer open onClose={() => setOpen(null)} title={open.data.serviceName} footer={<>
          {open.data.status === 'pending' && <Button onClick={() => setStatus(open, 'confirmed')}>Confirm & notify</Button>}
          {open.data.status === 'confirmed' && <><Button onClick={() => setStatus(open, 'completed')}>Mark completed</Button><Button variant="secondary" onClick={() => setStatus(open, 'no_show')}>No-show</Button></>}
          {!['cancelled', 'completed'].includes(open.data.status) && <Button variant="secondary" onClick={() => setStatus(open, 'cancelled')}>Cancel</Button>}
        </>}>
          <StatusBadge s={open.data.status} />
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div><Label>When</Label><p>{prettyTime(open.data.start)}<br /><span className="text-ink-faint">to {prettyTime(open.data.end)}</span></p></div>
            <div><Label>Customer</Label><p>{open.data.name}<br />{open.data.email}<br />{open.data.phone}</p></div>
            <div><Label>Price</Label><p>{open.data.price ? fmt(open.data.price) : 'Free'}{open.data.deposit ? ` · deposit ${fmt(open.data.deposit)} (${open.data.paid >= open.data.deposit ? 'paid' : 'due'})` : ''}</p></div>
            {open.data.staffName && <div><Label>Staff</Label><p>{open.data.staffName}</p></div>}
          </div>
          {open.data.notes && <div><Label>Customer notes</Label><p className="text-sm">{open.data.notes}</p></div>}
          <p className="text-xs text-ink-faint">Customers can reschedule or cancel themselves from the link in their confirmation email, within your booking rules.</p>
        </Drawer>
      )}
    </>
  );
}

function Services() {
  const { site, saveBiz, fmt } = useHub();
  const cfg = biz(site).bookings;
  const [edit, setEdit] = useState<BookingService | null>(null);
  const save = async (s: BookingService) => { const list = cfg.services.some((x) => x.id === s.id) ? cfg.services.map((x) => (x.id === s.id ? s : x)) : [...cfg.services, s]; await saveBiz({ bookings: { ...cfg, services: list } }, 'Service saved'); setEdit(null); };
  return (
    <>
      <div className="mb-4 flex justify-end"><Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit({ id: uid('svc'), name: '', description: '', kind: 'appointment', duration: 60, price: 0, deposit: 0, capacity: 1, staffIds: [], schedule: [], bufferMinutes: 0, active: true })}>Add service</Button></div>
      <Table head={['Service', 'Type', 'Duration', 'Price', 'Deposit', 'Capacity', 'Status']}>
        {cfg.services.length === 0 && <EmptyRow cols={7} text="No services yet — add appointments, classes, table reservations or rooms." />}
        {cfg.services.map((s) => <Row key={s.id} onClick={() => setEdit(structuredClone(s))}><Td><b>{s.name}</b></Td><Td className="capitalize">{s.kind}</Td><Td>{s.kind === 'room' ? 'per night' : `${s.duration} min`}</Td><Td>{s.price ? fmt(s.price) : 'Free'}</Td><Td>{s.deposit ? fmt(s.deposit) : '—'}</Td><Td>{s.kind === 'appointment' ? '1' : s.capacity}</Td><Td><StatusBadge s={s.active ? 'active' : 'draft'} /></Td></Row>)}
      </Table>
      {edit && (
        <Drawer open onClose={() => setEdit(null)} title={edit.name || 'New service'} footer={<>{cfg.services.some((x) => x.id === edit.id) && <Button variant="ghost" className="mr-auto !text-red-600" onClick={async () => { await saveBiz({ bookings: { ...cfg, services: cfg.services.filter((x) => x.id !== edit.id) } }, 'Service removed'); setEdit(null); }}>Delete</Button>}<Button onClick={() => edit.name.trim() ? save(edit) : toast.error('Name the service')}>Save</Button></>}>
          <div><Label>Name</Label><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
          <div><Label>Description</Label><Textarea rows={2} value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
          <div><Label>Type</Label><Select value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value as any, capacity: e.target.value === 'appointment' ? 1 : Math.max(edit.capacity, 4) })}><option value="appointment">Appointment (1-on-1 with staff)</option><option value="class">Class / course session (fixed schedule)</option><option value="table">Table reservation (restaurant)</option><option value="room">Room / accommodation (per night)</option></Select></div>
          <div className="grid grid-cols-3 gap-2">
            {edit.kind !== 'room' && <div><Label>Minutes</Label><Input type="number" min={5} step={5} value={edit.duration} onChange={(e) => setEdit({ ...edit, duration: Number(e.target.value) })} /></div>}
            <div><Label>{edit.kind === 'room' ? 'Price / night' : 'Price'}</Label><Input type="number" min={0} value={edit.price} onChange={(e) => setEdit({ ...edit, price: Number(e.target.value) })} /></div>
            <div><Label>Deposit online</Label><Input type="number" min={0} value={edit.deposit} onChange={(e) => setEdit({ ...edit, deposit: Number(e.target.value) })} /></div>
          </div>
          {edit.kind !== 'appointment' && <div><Label>{edit.kind === 'room' ? 'Number of rooms of this type' : edit.kind === 'table' ? 'Seats per time slot' : 'Spots per class'}</Label><Input type="number" min={1} value={edit.capacity} onChange={(e) => setEdit({ ...edit, capacity: Number(e.target.value) })} /></div>}
          {edit.kind === 'appointment' && (
            <div><Label>Who can perform it</Label>{cfg.staff.length ? <div className="flex flex-wrap gap-2">{cfg.staff.map((st) => <label key={st.id} className="flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm dark:border-line-dark-strong"><input type="checkbox" checked={edit.staffIds.includes(st.id)} onChange={(e) => setEdit({ ...edit, staffIds: e.target.checked ? [...edit.staffIds, st.id] : edit.staffIds.filter((x) => x !== st.id) })} />{st.name}</label>)}</div> : <p className="text-xs text-ink-faint">No staff yet — bookings use your business hours.</p>}<div className="mt-2"><Label hint="minutes">Buffer between bookings</Label><Input type="number" min={0} step={5} value={edit.bufferMinutes} onChange={(e) => setEdit({ ...edit, bufferMinutes: Number(e.target.value) })} /></div></div>
          )}
          {edit.kind === 'class' && (
            <div className="space-y-2"><Label>Weekly schedule</Label>
              {edit.schedule.map((sch, i) => <div key={i} className="flex gap-2"><Select value={sch.day} onChange={(e) => setEdit({ ...edit, schedule: edit.schedule.map((x, j) => (j === i ? { ...x, day: Number(e.target.value) } : x)) })}>{DAYS.map((d, n) => <option key={d} value={n}>{d}</option>)}</Select><Input type="time" value={sch.time} onChange={(e) => setEdit({ ...edit, schedule: edit.schedule.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)) })} /><IconButton label="Remove" onClick={() => setEdit({ ...edit, schedule: edit.schedule.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></IconButton></div>)}
              <Button size="xs" variant="secondary" onClick={() => setEdit({ ...edit, schedule: [...edit.schedule, { day: 1, time: '18:00' }] })}>Add session</Button>
            </div>
          )}
          <div className="flex items-center justify-between"><Label>Bookable online</Label><Toggle checked={edit.active} onChange={(v) => setEdit({ ...edit, active: v })} /></div>
        </Drawer>
      )}
    </>
  );
}

function HoursEditor({ hours, onChange }: { hours: WorkingHours; onChange: (h: WorkingHours) => void }) {
  return (
    <div className="space-y-1.5">
      {DAYS.map((d, i) => (
        <div key={d} className="flex items-center gap-2 text-sm">
          <span className="w-10">{d}</span>
          <Toggle checked={!!hours[i]} onChange={(v) => onChange({ ...hours, [i]: v ? ['09:00', '17:00'] : null })} label={`${d} open`} />
          {hours[i] ? <><Input type="time" className="h-8 w-28" value={hours[i]![0]} onChange={(e) => onChange({ ...hours, [i]: [e.target.value, hours[i]![1]] })} /><span>–</span><Input type="time" className="h-8 w-28" value={hours[i]![1]} onChange={(e) => onChange({ ...hours, [i]: [hours[i]![0], e.target.value] })} /></> : <span className="text-ink-faint">Closed</span>}
        </div>
      ))}
    </div>
  );
}

function Staff() {
  const { site, saveBiz } = useHub();
  const cfg = biz(site).bookings;
  const [edit, setEdit] = useState<StaffMember | null>(null);
  return (
    <>
      <div className="mb-4 flex justify-end"><Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit({ id: uid('st'), name: '', role: '', photo: '', bio: '', hours: { ...DEFAULT_HOURS } })}>Add staff member</Button></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cfg.staff.map((s) => (
          <Card key={s.id} className="cursor-pointer p-5 hover:shadow-lift" onClick={() => setEdit(structuredClone(s))}>
            <div className="flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-denim text-white"><UserRound className="h-5 w-5" /></div><div><b>{s.name}</b><div className="text-sm text-ink-faint">{s.role}</div></div></div>
            <div className="mt-3 text-xs text-ink-muted">{DAYS.filter((_, i) => s.hours[i]).join(' · ') || 'No working days'}</div>
          </Card>
        ))}
        {!cfg.staff.length && <Card className="p-8 text-sm text-ink-faint sm:col-span-2 lg:col-span-3">No staff. Add team members with their own working hours so customers can book them.</Card>}
      </div>
      <Card className="mt-6 p-5"><h3 className="mb-3 font-semibold">Default business hours</h3><p className="mb-3 text-xs text-ink-faint">Used for services without assigned staff (e.g. tables).</p><HoursEditor hours={cfg.hours} onChange={(h) => saveBiz({ bookings: { ...cfg, hours: h } })} /></Card>
      {edit && (
        <Drawer open onClose={() => setEdit(null)} title={edit.name || 'New staff member'} footer={<>{cfg.staff.some((x) => x.id === edit.id) && <Button variant="ghost" className="mr-auto !text-red-600" onClick={async () => { await saveBiz({ bookings: { ...cfg, staff: cfg.staff.filter((x) => x.id !== edit.id), services: cfg.services.map((s) => ({ ...s, staffIds: s.staffIds.filter((x) => x !== edit.id) })) } }, 'Removed'); setEdit(null); }}>Remove</Button>}<Button onClick={async () => { if (!edit.name.trim()) return toast.error('Enter a name'); const list = cfg.staff.some((x) => x.id === edit.id) ? cfg.staff.map((x) => (x.id === edit.id ? edit : x)) : [...cfg.staff, edit]; await saveBiz({ bookings: { ...cfg, staff: list } }, 'Staff saved'); setEdit(null); }}>Save</Button></>}>
          <div className="grid grid-cols-2 gap-2"><div><Label>Name</Label><Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div><div><Label>Role</Label><Input value={edit.role} onChange={(e) => setEdit({ ...edit, role: e.target.value })} /></div></div>
          <div><Label>Bio</Label><Textarea rows={2} value={edit.bio} onChange={(e) => setEdit({ ...edit, bio: e.target.value })} /></div>
          <div><Label>Working hours</Label><HoursEditor hours={edit.hours} onChange={(h) => setEdit({ ...edit, hours: h })} /></div>
        </Drawer>
      )}
    </>
  );
}

function Rules() {
  const { site, saveBiz } = useHub();
  const [c, setC] = useState(biz(site).bookings);
  const num = (k: 'slotStep' | 'leadTimeHours' | 'cancelHours' | 'daysAhead', label: string, hint: string) => <div><Label hint={hint}>{label}</Label><Input type="number" min={0} value={c[k]} onChange={(e) => setC({ ...c, [k]: Number(e.target.value) })} /></div>;
  return (
    <Card className="max-w-xl space-y-4 p-6">
      <div className="grid grid-cols-2 gap-3">{num('slotStep', 'Time slot step', 'minutes')}{num('leadTimeHours', 'Minimum notice', 'hours')}{num('cancelHours', 'Cancel / reschedule until', 'hours before')}{num('daysAhead', 'Book up to', 'days ahead')}</div>
      <div className="flex items-center justify-between"><div><Label>Require manual confirmation</Label><p className="-mt-1 text-xs text-ink-faint">Bookings arrive as “pending” until you confirm.</p></div><Toggle checked={c.requireConfirmation} onChange={(v) => setC({ ...c, requireConfirmation: v })} /></div>
      <div className="flex items-center justify-between"><div><Label>SMS reminders</Label><p className="-mt-1 text-xs text-ink-faint">Sent 24 hours before (email reminders are always on). Needs an SMS provider.</p></div><Toggle checked={c.smsReminders} onChange={(v) => setC({ ...c, smsReminders: v })} /></div>
      <Button onClick={() => saveBiz({ bookings: c }, 'Booking rules saved')}>Save rules</Button>
    </Card>
  );
}
