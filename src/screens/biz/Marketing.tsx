'use client';
import { ArrowDown, ArrowUp, Mail, Megaphone, Plus, Send, Trash2, Workflow, Zap } from 'lucide-react';
import { useMemo, useState } from 'react';
import { uid } from '@/core/blocks';
import type { Automation, AutomationStep, AutomationTrigger, BizRecord, Campaign, Contact, OutboxMessage } from '@/core/biz/types';
import { repo } from '@/data';
import { Badge, Button, Card, IconButton, Input, Label, Select, Textarea, Toggle, confirmDialog, toast } from '@/ui/kit';
import { PopupsPanel } from './Popups';
import { Bars, Drawer, EmptyRow, Row, Stat, StatusBadge, SubTabs, Table, Td, ago, useHub, useRecords } from './ui';

export function MarketingTab() {
  const [tab, setTab] = useState<'campaigns' | 'automations' | 'outbox' | 'social' | 'analytics' | 'popups'>('campaigns');
  return (
    <>
      <SubTabs value={tab} onChange={setTab} tabs={[['campaigns', 'Email campaigns'], ['automations', 'Automations'], ['popups', 'Pop-ups'], ['outbox', 'Message log'], ['social', 'Social'], ['analytics', 'Marketing analytics']]} />
      {tab === 'campaigns' && <Campaigns />}
      {tab === 'automations' && <Automations />}
      {tab === 'popups' && <PopupsPanel />}
      {tab === 'outbox' && <Outbox />}
      {tab === 'social' && <Social />}
      {tab === 'analytics' && <MarketingAnalytics />}
    </>
  );
}

function Campaigns() {
  const { site } = useHub();
  const { items, save, remove, reload } = useRecords<Campaign>('campaign');
  const contacts = useRecords<Contact>('contact');
  const [edit, setEdit] = useState<{ id?: string; data: Campaign } | null>(null);
  const tags = Array.from(new Set((contacts.items ?? []).flatMap((c) => c.data.tags)));
  const audience = (tag: string) => (contacts.items ?? []).filter((c) => c.data.marketingOptIn && (!tag || c.data.tags.includes(tag))).length;
  return (
    <>
      <div className="mb-4 flex justify-end"><Button icon={<Megaphone className="h-4 w-4" />} onClick={() => setEdit({ data: { name: '', subject: '', body: 'Hi {{name}},\n\n', audienceTag: '', status: 'draft', recipients: 0 } })}>New campaign</Button></div>
      <Table head={['Campaign', 'Audience', 'Status', 'Recipients', 'Sent']}>
        {items?.length === 0 && <EmptyRow cols={5} text="No campaigns yet." />}
        {items?.map((c) => <Row key={c.id} onClick={() => setEdit({ id: c.id, data: c.data })}><Td><b>{c.data.name}</b><div className="text-xs text-ink-faint">{c.data.subject}</div></Td><Td>{c.data.audienceTag ? <Badge>{c.data.audienceTag}</Badge> : 'All subscribers'}</Td><Td><StatusBadge s={c.data.status} /></Td><Td>{c.data.status === 'sent' ? c.data.recipients : `~${audience(c.data.audienceTag)}`}</Td><Td>{c.data.sentAt ? ago(c.data.sentAt) : '—'}</Td></Row>)}
      </Table>
      {edit && (
        <Drawer open wide onClose={() => setEdit(null)} title={edit.data.name || 'New campaign'} footer={edit.data.status === 'sent' ? <Button variant="secondary" onClick={() => setEdit(null)}>Close</Button> : <>
          {edit.id && <Button variant="ghost" className="mr-auto !text-red-600" onClick={async () => { await remove(edit.id!); setEdit(null); }}>Delete</Button>}
          <Button variant="secondary" onClick={async () => { const r = await save(edit.data, edit.id); if (r) { setEdit({ id: r.id, data: r.data }); toast.success('Draft saved'); } }}>Save draft</Button>
          <Button icon={<Send className="h-4 w-4" />} onClick={async () => {
            if (!edit.data.subject.trim() || !edit.data.body.trim()) return toast.error('Add a subject and message');
            const n = audience(edit.data.audienceTag);
            if (!n) return toast.error('No opted-in contacts match this audience.');
            if (!(await confirmDialog({ title: `Send to ${n} contact${n > 1 ? 's' : ''}?`, body: 'Only contacts who opted in to marketing receive it. This cannot be undone.', confirmLabel: 'Send now' }))) return;
            const r = await save(edit.data, edit.id); if (!r) return;
            try { const res = await repo.bizOp(site.id, 'send_campaign', { campaignId: r.id }); toast.success(`Sent to ${res.recipients} contact${res.recipients === 1 ? '' : 's'}${repo.mode === 'demo' ? ' (recorded in the message log — demo does not send real email)' : ''}`); reload(); setEdit(null); } catch (e: any) { toast.error(e.message); }
          }}>Send campaign</Button>
        </>}>
          <div className="grid grid-cols-2 gap-3"><div><Label>Internal name</Label><Input value={edit.data.name} disabled={edit.data.status === 'sent'} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, name: e.target.value } })} /></div><div><Label hint={`${audience(edit.data.audienceTag)} opted-in`}>Audience</Label><Select value={edit.data.audienceTag} disabled={edit.data.status === 'sent'} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, audienceTag: e.target.value } })}><option value="">All subscribers</option>{tags.map((t) => <option key={t} value={t}>Tag: {t}</option>)}</Select></div></div>
          <div><Label>Subject line</Label><Input value={edit.data.subject} disabled={edit.data.status === 'sent'} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, subject: e.target.value } })} /></div>
          <div><Label hint="{{name}} {{site}} personalise">Message</Label><Textarea rows={12} value={edit.data.body} disabled={edit.data.status === 'sent'} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, body: e.target.value } })} /></div>
          <Card className="bg-salt p-4 text-sm dark:bg-denim-800"><div className="mb-1 text-xs uppercase text-ink-faint">Preview</div><b>{edit.data.subject.replace('{{name}}', 'Thandi').replace('{{site}}', site.name) || 'Subject'}</b><p className="mt-2 whitespace-pre-line">{edit.data.body.replace(/\{\{name\}\}/g, 'Thandi').replace(/\{\{site\}\}/g, site.name)}</p><p className="mt-3 text-xs text-ink-faint">An unsubscribe line is added automatically.</p></Card>
        </Drawer>
      )}
    </>
  );
}

const TRIGGERS: [AutomationTrigger, string][] = [['contact_created', 'A new contact is created'], ['review_submitted', 'A product review is submitted'], ['form_submitted', 'A form is submitted'], ['tag_added', 'A tag is added to a contact'], ['order_paid', 'An order is paid'], ['cart_abandoned', 'A cart is abandoned'], ['booking_created', 'A booking is made'], ['rsvp_created', 'Someone RSVPs to an event'], ['member_joined', 'A member signs up']];
const STEP_TYPES: [AutomationStep['type'], string][] = [['email', 'Send email'], ['sms', 'Send SMS'], ['wait', 'Wait'], ['tag', 'Add tag'], ['deal', 'Create deal'], ['points', 'Award loyalty points'], ['notify', 'Notify me']];
const newStep = (t: AutomationStep['type']): AutomationStep => (t === 'email' ? { type: 'email', subject: 'Hi {{name}}', body: 'Hi {{name}},\n\n' } : t === 'sms' ? { type: 'sms', body: 'Hi {{name}} — ' } : t === 'wait' ? { type: 'wait', hours: 24 } : t === 'tag' ? { type: 'tag', tag: 'engaged' } : t === 'deal' ? { type: 'deal', title: 'Follow up {{name}}', value: 0 } : t === 'points' ? { type: 'points', amount: 50 } : { type: 'notify', text: '{{name}} triggered an automation' });

function Automations() {
  const { site } = useHub();
  const { items, save, remove } = useRecords<Automation>('automation');
  const [edit, setEdit] = useState<{ id?: string; data: Automation } | null>(null);
  const [running, setRunning] = useState(false);
  const templates: { name: string; a: Automation }[] = [
    { name: 'Welcome series', a: { name: 'Welcome series', trigger: 'tag_added', tagFilter: 'newsletter', active: true, runs: 0, steps: [{ type: 'email', subject: 'Welcome to {{site}}!', body: 'Hi {{name}},\n\nThanks for joining us.' }, { type: 'wait', hours: 72 }, { type: 'email', subject: 'Here’s what people love', body: 'Hi {{name}}, here are our favourites…' }] } },
    { name: 'Abandoned cart recovery', a: { name: 'Abandoned cart recovery', trigger: 'cart_abandoned', tagFilter: '', active: true, runs: 0, steps: [{ type: 'wait', hours: 20 }, { type: 'email', subject: 'Still thinking about it?', body: 'Hi {{name}}, your cart ({{cart_total}}) is waiting.' }] } },
    { name: 'Post-purchase follow-up', a: { name: 'Post-purchase follow-up', trigger: 'order_paid', tagFilter: '', active: true, runs: 0, steps: [{ type: 'wait', hours: 120 }, { type: 'email', subject: 'How is your order?', body: 'Hi {{name}}, we’d love a review of order #{{order_number}}.' }, { type: 'points', amount: 25 }] } },
    { name: 'New lead to pipeline', a: { name: 'New lead to pipeline', trigger: 'form_submitted', tagFilter: '', active: true, runs: 0, steps: [{ type: 'deal', title: 'Enquiry from {{name}}', value: 0 }, { type: 'notify', text: 'New enquiry from {{name}} ({{email}}) via {{form}}' }, { type: 'email', subject: 'Thanks for getting in touch', body: 'Hi {{name}}, we received your message and will reply within one business day.' }] } },
    { name: 'Booking reminder by SMS', a: { name: 'Booking thank-you', trigger: 'booking_created', tagFilter: '', active: true, runs: 0, steps: [{ type: 'sms', body: 'Thanks {{name}}! Your {{service}} on {{when}} is booked.' }] } },
  ];
  const step = (i: number, patch: Partial<AutomationStep>) => edit && setEdit({ ...edit, data: { ...edit.data, steps: edit.data.steps.map((s, j) => (j === i ? ({ ...s, ...patch } as AutomationStep) : s)) } });
  const move = (i: number, d: number) => { if (!edit) return; const s = [...edit.data.steps]; const [x] = s.splice(i, 1); s.splice(i + d, 0, x); setEdit({ ...edit, data: { ...edit.data, steps: s } }); };
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit({ data: { name: '', trigger: 'contact_created', tagFilter: '', steps: [newStep('email')], active: true, runs: 0 } })}>New automation</Button>
        <Button variant="secondary" loading={running} icon={<Zap className="h-4 w-4" />} onClick={async () => { setRunning(true); try { const r = await repo.bizOp(site.id, 'process_due'); toast.success(`Processed ${r.processed} scheduled step${r.processed === 1 ? '' : 's'}`); } finally { setRunning(false); } }}>Run scheduled steps now</Button>
        <span className="text-xs text-ink-faint">Waits, cart recovery and reminders also run automatically every 15 minutes in production.</span>
      </div>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{templates.map((t) => <button key={t.name} onClick={() => setEdit({ data: structuredClone(t.a) })} className="rounded-xl border border-dashed border-line p-3 text-left text-sm transition hover:border-line-strong dark:border-line-dark-strong"><Workflow className="mb-1 h-4 w-4 text-ink-faint" /><b>{t.name}</b><div className="text-xs text-ink-faint">{t.a.steps.length} steps · template</div></button>)}</div>
      <Table head={['Automation', 'Trigger', 'Steps', 'Runs', 'Status']}>
        {items?.length === 0 && <EmptyRow cols={5} text="No automations yet — start from a template above." />}
        {items?.map((a) => <Row key={a.id} onClick={() => setEdit({ id: a.id, data: a.data })}><Td><b>{a.data.name}</b></Td><Td>{TRIGGERS.find(([k]) => k === a.data.trigger)?.[1]}{a.data.tagFilter ? ` (${a.data.tagFilter})` : ''}</Td><Td>{a.data.steps.length}</Td><Td>{a.data.runs}</Td><Td><StatusBadge s={a.data.active ? 'active' : 'draft'} /></Td></Row>)}
      </Table>
      {edit && (
        <Drawer open wide onClose={() => setEdit(null)} title={edit.data.name || 'New automation'} footer={<>{edit.id && <Button variant="ghost" className="mr-auto !text-red-600" onClick={async () => { await remove(edit.id!); setEdit(null); }}>Delete</Button>}<Button onClick={async () => { if (!edit.data.name.trim()) return toast.error('Name the automation'); await save(edit.data, edit.id); setEdit(null); toast.success('Automation saved'); }}>Save automation</Button></>}>
          <div className="grid grid-cols-[1fr_auto] items-end gap-3"><div><Label>Name</Label><Input value={edit.data.name} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, name: e.target.value } })} /></div><div className="flex items-center gap-2 pb-2"><span className="text-sm">Active</span><Toggle checked={edit.data.active} onChange={(v) => setEdit({ ...edit, data: { ...edit.data, active: v } })} /></div></div>
          <Card className="space-y-3 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold"><Zap className="h-4 w-4 text-ink-faint" />When…</div>
            <Select value={edit.data.trigger} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, trigger: e.target.value as AutomationTrigger } })}>{TRIGGERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
            {edit.data.trigger === 'tag_added' && <div><Label>Only for tag</Label><Input value={edit.data.tagFilter} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, tagFilter: e.target.value } })} placeholder="e.g. newsletter" /></div>}
          </Card>
          {edit.data.steps.map((s, i) => (
            <div key={i} className="relative">
              <div className="mx-auto h-4 w-px bg-denim-200" />
              <Card className="space-y-2 p-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-denim text-xs text-white">{i + 1}</span>
                  <Select className="h-9 flex-1" value={s.type} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, steps: edit.data.steps.map((x, j) => (j === i ? newStep(e.target.value as any) : x)) } })}>{STEP_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
                  <IconButton label="Up" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></IconButton>
                  <IconButton label="Down" disabled={i === edit.data.steps.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></IconButton>
                  <IconButton label="Remove step" onClick={() => setEdit({ ...edit, data: { ...edit.data, steps: edit.data.steps.filter((_, j) => j !== i) } })}><Trash2 className="h-4 w-4" /></IconButton>
                </div>
                {s.type === 'email' && <><Input placeholder="Subject" value={s.subject} onChange={(e) => step(i, { subject: e.target.value })} /><Textarea rows={4} value={s.body} onChange={(e) => step(i, { body: e.target.value })} /></>}
                {s.type === 'sms' && <Textarea rows={2} value={s.body} onChange={(e) => step(i, { body: e.target.value })} />}
                {s.type === 'wait' && <div className="flex items-center gap-2 text-sm"><Input type="number" min={1} className="w-24" value={s.hours} onChange={(e) => step(i, { hours: Number(e.target.value) })} />hours</div>}
                {s.type === 'tag' && <Input value={s.tag} onChange={(e) => step(i, { tag: e.target.value })} />}
                {s.type === 'deal' && <div className="grid grid-cols-[1fr_120px] gap-2"><Input value={s.title} onChange={(e) => step(i, { title: e.target.value })} /><Input type="number" value={s.value} onChange={(e) => step(i, { value: Number(e.target.value) })} /></div>}
                {s.type === 'points' && <div className="flex items-center gap-2 text-sm"><Input type="number" className="w-24" value={s.amount} onChange={(e) => step(i, { amount: Number(e.target.value) })} />points</div>}
                {s.type === 'notify' && <Input value={s.text} onChange={(e) => step(i, { text: e.target.value })} />}
              </Card>
            </div>
          ))}
          <div className="flex flex-wrap gap-1.5 pt-2">{STEP_TYPES.map(([k, l]) => <Button key={k} size="xs" variant="secondary" onClick={() => setEdit({ ...edit, data: { ...edit.data, steps: [...edit.data.steps, newStep(k)] } })}>+ {l}</Button>)}</div>
          <p className="text-xs text-ink-faint">Personalise with {'{{name}}'}, {'{{email}}'}, {'{{site}}'} — plus {'{{order_number}}'}, {'{{order_total}}'}, {'{{cart_total}}'}, {'{{service}}'}, {'{{when}}'}, {'{{event}}'}, {'{{form}}'} for matching triggers.</p>
        </Drawer>
      )}
    </>
  );
}

function Outbox() {
  const { items } = useRecords<OutboxMessage>('outbox');
  const [open, setOpen] = useState<BizRecord<OutboxMessage> | null>(null);
  const counts = useMemo(() => ({ sent: (items ?? []).filter((m) => m.data.status === 'sent').length, nc: (items ?? []).filter((m) => m.data.status === 'not_configured').length }), [items]);
  return (
    <>
      {repo.mode === 'demo' ? <Card className="mb-4 bg-kumquat-50 p-4 text-sm text-kumquat-700 dark:bg-kumquat/10">Demo mode records every email and SMS here instead of sending it. Add RESEND_API_KEY (email) and Twilio or BulkSMS keys (SMS) to send for real.</Card>
        : counts.nc > 0 && <Card className="mb-4 bg-amber-50 p-4 text-sm text-amber-800">{counts.nc} message{counts.nc > 1 ? 's were' : ' was'} not sent because a provider isn’t configured. See the setup guide.</Card>}
      <Table head={['', 'To', 'Subject / message', 'Source', 'Status', 'When']}>
        {items?.length === 0 && <EmptyRow cols={6} text="No messages yet." />}
        {items?.slice(0, 300).map((m) => <Row key={m.id} onClick={() => setOpen(m)}><Td>{m.data.channel === 'email' ? <Mail className="h-4 w-4 text-ink-faint" /> : <span className="text-xs font-bold text-ink-faint">SMS</span>}</Td><Td>{m.data.to}</Td><Td className="max-w-[320px] truncate">{m.data.subject || m.data.body}</Td><Td className="text-xs text-ink-muted">{m.data.source}</Td><Td><StatusBadge s={m.data.status} /></Td><Td>{ago(m.createdAt)}</Td></Row>)}
      </Table>
      {open && <Drawer open onClose={() => setOpen(null)} title={open.data.subject || 'SMS'}><div className="text-sm text-ink-muted">To {open.data.to} · {new Date(open.createdAt).toLocaleString()} · <StatusBadge s={open.data.status} /></div>{open.data.error && <p className="text-sm text-red-600">{open.data.error}</p>}<pre className="whitespace-pre-wrap rounded-xl bg-salt p-4 font-sans text-sm dark:bg-denim-800">{open.data.body}</pre></Drawer>}
    </>
  );
}

function Social() {
  const { site, saveSite } = useHub();
  const footer = site.pages[0]?.blocks.find((b) => b.type === 'footer');
  const [links, setLinks] = useState<{ id: string; label: string; href: string }[]>(footer?.props.socials ?? []);
  const NETWORKS = ['Instagram', 'Facebook', 'TikTok', 'YouTube', 'LinkedIn', 'X', 'WhatsApp'];
  const home = site.pages[0];
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card className="space-y-3 p-5">
        <h3 className="font-semibold">Social profiles</h3>
        <p className="text-xs text-ink-faint">Shown in the footer of every page.</p>
        {links.map((l, i) => <div key={l.id} className="grid grid-cols-[140px_1fr_32px] gap-2"><Select value={l.label} onChange={(e) => setLinks(links.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}>{Array.from(new Set([...NETWORKS, l.label])).map((n) => <option key={n}>{n}</option>)}</Select><Input value={l.href} placeholder="https://" onChange={(e) => setLinks(links.map((x, j) => (j === i ? { ...x, href: e.target.value } : x)))} /><IconButton label="Remove" onClick={() => setLinks(links.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></IconButton></div>)}
        <div className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setLinks([...links, { id: uid('i'), label: 'Instagram', href: 'https://instagram.com/' }])}>Add profile</Button><Button size="sm" onClick={() => saveSite({ ...site, pages: site.pages.map((p) => ({ ...p, blocks: p.blocks.map((b) => (b.type === 'footer' ? { ...b, props: { ...b.props, socials: links } } : b)) })) }, 'Social links updated on every page')}>Save</Button></div>
      </Card>
      <Card className="space-y-3 p-5">
        <h3 className="font-semibold">Share preview</h3>
        <p className="text-xs text-ink-faint">How your homepage looks when shared on WhatsApp, Facebook or LinkedIn (from your SEO settings).</p>
        <div className="overflow-hidden rounded-xl border border-line dark:border-line-dark-strong"><img src={home.seo.ogImage || home.blocks.find((b) => b.type === 'hero')?.props.image || ''} alt="" className="aspect-[1.91/1] w-full bg-salt object-cover" /><div className="p-3"><div className="text-xs uppercase text-ink-faint">{site.slug}.ewdmarketing.co.za</div><b className="text-sm">{home.seo.title}</b><p className="line-clamp-2 text-xs text-ink-muted">{home.seo.description}</p></div></div>
        <div className="flex flex-wrap gap-2">{[['WhatsApp', `https://wa.me/?text=${encodeURIComponent(`${site.name} https://${site.slug}.ewdmarketing.co.za`)}`], ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`https://${site.slug}.ewdmarketing.co.za`)}`], ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`https://${site.slug}.ewdmarketing.co.za`)}`], ['X', `https://twitter.com/intent/tweet?url=${encodeURIComponent(`https://${site.slug}.ewdmarketing.co.za`)}&text=${encodeURIComponent(site.name)}`]].map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener noreferrer"><Button size="sm" variant="secondary">Share on {n}</Button></a>)}</div>
      </Card>
    </div>
  );
}

function MarketingAnalytics() {
  const contacts = useRecords<Contact>('contact');
  const campaigns = useRecords<Campaign>('campaign');
  const autos = useRecords<Automation>('automation');
  const out = useRecords<OutboxMessage>('outbox');
  const sources: Record<string, number> = {};
  (contacts.items ?? []).forEach((c) => { const k = c.data.source.split(':')[0]; sources[k] = (sources[k] ?? 0) + 1; });
  const growth = Array.from({ length: 30 }, (_, i) => { const d = new Date(Date.now() - (29 - i) * 864e5).toISOString().slice(0, 10); return { label: d.slice(5), value: (contacts.items ?? []).filter((c) => c.createdAt.startsWith(d)).length }; });
  return (
    <>
      <div className="mb-5 grid gap-4 sm:grid-cols-4">
        <Stat label="New contacts (30d)" value={growth.reduce((n, g) => n + g.value, 0)} />
        <Stat label="Opted in" value={(contacts.items ?? []).filter((c) => c.data.marketingOptIn).length} />
        <Stat label="Campaign emails sent" value={(campaigns.items ?? []).reduce((n, c) => n + c.data.recipients, 0)} />
        <Stat label="Automation runs" value={(autos.items ?? []).reduce((n, a) => n + a.data.runs, 0)} sub={`${(out.items ?? []).length} messages logged`} />
      </div>
      <div className="grid gap-5 lg:grid-cols-[2fr_1fr]">
        <Card className="p-6"><h3 className="mb-4 font-semibold">Contact growth · 30 days</h3><Bars data={growth} /></Card>
        <Card className="p-6"><h3 className="mb-4 font-semibold">Lead sources</h3><ul className="space-y-3">{Object.entries(sources).sort((a, b) => b[1] - a[1]).map(([k, v]) => <li key={k}><div className="flex justify-between text-sm capitalize"><span>{k}</span><b>{v}</b></div><div className="mt-1 h-1.5 rounded-full bg-salt dark:bg-denim-800"><div className="h-full rounded-full bg-denim-600 dark:bg-denim-200" style={{ width: `${(v / Math.max(1, contacts.items?.length ?? 1)) * 100}%` }} /></div></li>)}{!Object.keys(sources).length && <p className="text-sm text-ink-faint">No contacts yet.</p>}</ul></Card>
      </div>
    </>
  );
}
