'use client';
import { Copy, Eye, MousePointerClick, Plus } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { uid } from '@/core/blocks';
import { biz } from '@/core/biz/defaults';
import type { Popup } from '@/core/biz/types';
import { moduleOn } from '@/core/modules';
import { usePicker } from '@/editor/Inspector';
import { Ctx } from '@/render/core';
import { PopupView } from '@/render/growth';
import { themeVars, SiteStyles } from '@/render/SiteRenderer';
import { Badge, Button, Input, Label, Select, Textarea, Toggle, confirmDialog } from '@/ui/kit';
import { Drawer, EmptyRow, Row, Table, Td, useHub } from './ui';

const TRIGGERS: Record<Popup['trigger'], string> = { load: 'As soon as the page opens', delay: 'After a delay', scroll: 'After scrolling', exit: 'When leaving (exit intent)' };
const FREQ: Record<Popup['frequency'], string> = { session: 'Once per visit', once: 'Once ever', days: 'Every few days', always: 'Every page view' };

export const newPopup = (): Popup => ({
  id: uid('pop'), name: 'Welcome offer', active: false, trigger: 'delay', delaySeconds: 8, scrollPercent: 50, pages: [], frequency: 'session', frequencyDays: 7,
  layout: 'center', heading: 'Get 10% off your first order', body: 'Join our list for new arrivals, offers and local events.', image: '',
  action: 'newsletter', buttonLabel: 'Subscribe', buttonHref: '', coupon: 'WELCOME10', tag: 'popup', successMessage: 'You’re in! Check your inbox for your code.', devices: 'all',
});

export function PopupsPanel() {
  const { site, saveBiz } = useHub();
  const popups = biz(site).popups;
  const [edit, setEdit] = useState<Popup | null>(null);
  const [preview, setPreview] = useState<Popup | null>(null);
  const save = async (p: Popup) => { await saveBiz({ popups: popups.some((x) => x.id === p.id) ? popups.map((x) => (x.id === p.id ? p : x)) : [...popups, p] }, 'Pop-up saved — publish to update your live site'); setEdit(null); };
  return (
    <>
      {!moduleOn(site, 'popups') && <p className="mb-4 rounded-lg border border-amber-500/25 bg-amber-50 px-4 py-3 text-[13px] text-amber-900 dark:bg-amber-400/10 dark:text-amber-100">Pop-ups are switched off for this site. Turn them on in Apps → Features & modules.</p>}
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="max-w-xl text-[13.5px] text-ink-muted">Capture emails, share offers or announce news. Sign-ups go straight into your CRM with the tag you choose.</p>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEdit(newPopup())} data-testid="new-popup">New pop-up</Button>
      </div>
      <Table head={['Pop-up', 'Shows', 'Pages', 'Status', '']}>
        {popups.length === 0 && <EmptyRow cols={5} text="No pop-ups yet." />}
        {popups.map((p) => (
          <Row key={p.id} onClick={() => setEdit(structuredClone(p))}>
            <Td><b>{p.name}</b><div className="text-xs text-ink-faint">{p.heading}</div></Td>
            <Td>{TRIGGERS[p.trigger]}{p.trigger === 'delay' ? ` (${p.delaySeconds}s)` : p.trigger === 'scroll' ? ` (${p.scrollPercent}%)` : ''}<div className="text-xs text-ink-faint">{FREQ[p.frequency]}</div></Td>
            <Td>{p.pages.length ? p.pages.join(', ') : 'All pages'}</Td>
            <Td><Badge tone={p.active ? 'success' : 'neutral'} dot>{p.active ? 'Active' : 'Paused'}</Badge></Td>
            <Td><div className="flex gap-1" onClick={(e) => e.stopPropagation()}><Button size="xs" variant="ghost" icon={<Eye className="h-3 w-3" />} onClick={() => setPreview(p)}>Preview</Button><Button size="xs" variant="ghost" icon={<Copy className="h-3 w-3" />} onClick={() => saveBiz({ popups: [...popups, { ...structuredClone(p), id: uid('pop'), name: p.name + ' (copy)', active: false }] }, 'Duplicated')}>Duplicate</Button></div></Td>
          </Row>
        ))}
      </Table>
      {edit && <PopupEditor value={edit} onChange={setEdit} onClose={() => setEdit(null)} onSave={save} onPreview={() => setPreview(edit)} onDelete={popups.some((x) => x.id === edit.id) ? async () => { if (await confirmDialog({ title: 'Delete this pop-up?', confirmLabel: 'Delete', danger: true })) { await saveBiz({ popups: popups.filter((x) => x.id !== edit.id) }, 'Pop-up deleted'); setEdit(null); } } : undefined} />}
      {preview && createPortal(
        <Ctx.Provider value={{ site, page: site.pages[0], editable: false, currentPath: '/' }}>
          <SiteStyles />
          <div className="ewd-site" style={{ ...themeVars(site), position: 'fixed', inset: 0, zIndex: 90, pointerEvents: 'none' }}>
            <div style={{ pointerEvents: 'auto' }}><PopupView p={preview} onClose={() => setPreview(null)} /></div>
          </div>
        </Ctx.Provider>, document.body,
      )}
    </>
  );
}

function PopupEditor({ value: p, onChange, onClose, onSave, onPreview, onDelete }: { value: Popup; onChange: (p: Popup) => void; onClose: () => void; onSave: (p: Popup) => void; onPreview: () => void; onDelete?: () => void }) {
  const { site } = useHub();
  const open = usePicker((s) => s.open);
  const up = (patch: Partial<Popup>) => onChange({ ...p, ...patch });
  return (
    <Drawer open wide onClose={onClose} title={p.name || 'Pop-up'} footer={<>
      {onDelete && <Button variant="ghost" className="mr-auto !text-red-600" onClick={onDelete}>Delete</Button>}
      <Button variant="secondary" icon={<Eye className="h-4 w-4" />} onClick={onPreview}>Preview</Button>
      <Button onClick={() => onSave(p)} data-testid="save-popup">Save</Button>
    </>}>
      <div className="flex items-center justify-between rounded-lg border border-line px-3 py-2.5 dark:border-line-dark"><div><Label>Active</Label><p className="text-xs text-ink-faint">Shown on your live site after you publish.</p></div><Toggle checked={p.active} onChange={(v) => up({ active: v })} label="Active" /></div>
      <div><Label>Internal name</Label><Input value={p.name} onChange={(e) => up({ name: e.target.value })} /></div>
      <section className="space-y-3">
        <h4 className="t-label">Content</h4>
        <div><Label>Heading</Label><Input value={p.heading} onChange={(e) => up({ heading: e.target.value })} data-testid="popup-heading" /></div>
        <div><Label>Message</Label><Textarea rows={3} value={p.body} onChange={(e) => up({ body: e.target.value })} /></div>
        <div className="flex items-center gap-3">{p.image && <img src={p.image} alt="" className="h-12 w-20 rounded object-cover" />}<Button size="sm" variant="secondary" onClick={() => open((url) => up({ image: url }))}>{p.image ? 'Change image' : 'Add image'}</Button>{p.image && <Button size="sm" variant="ghost" onClick={() => up({ image: '' })}>Remove</Button>}</div>
        <div className="grid grid-cols-2 gap-2">
          <div><Label>Action</Label><Select value={p.action} onChange={(e) => up({ action: e.target.value as Popup['action'] })}><option value="newsletter">Collect email</option><option value="coupon">Show a discount code</option><option value="link">Button link</option><option value="none">Message only</option></Select></div>
          <div><Label>Layout</Label><Select value={p.layout} onChange={(e) => up({ layout: e.target.value as Popup['layout'] })}><option value="center">Centre (lightbox)</option><option value="bottom">Bottom bar</option><option value="side">Corner card</option></Select></div>
        </div>
        {(p.action === 'newsletter' || p.action === 'link') && <div className="grid grid-cols-2 gap-2"><div><Label>Button label</Label><Input value={p.buttonLabel} onChange={(e) => up({ buttonLabel: e.target.value })} /></div>{p.action === 'link' ? <div><Label>Button link</Label><Input value={p.buttonHref} placeholder="/shop" onChange={(e) => up({ buttonHref: e.target.value })} /></div> : <div><Label hint="added to the contact">CRM tag</Label><Input value={p.tag} onChange={(e) => up({ tag: e.target.value.slice(0, 40) })} /></div>}</div>}
        {p.action === 'newsletter' && <div><Label>Thank-you message</Label><Input value={p.successMessage} onChange={(e) => up({ successMessage: e.target.value })} /></div>}
        {p.action === 'coupon' && <div><Label hint="create it under Store → Discount codes">Discount code</Label><Input value={p.coupon} onChange={(e) => up({ coupon: e.target.value.toUpperCase().replace(/\s/g, '') })} /></div>}
      </section>
      <section className="space-y-3">
        <h4 className="t-label">When to show</h4>
        <div className="grid grid-cols-2 gap-2">
          <div><Label>Trigger</Label><Select value={p.trigger} onChange={(e) => up({ trigger: e.target.value as Popup['trigger'] })} data-testid="popup-trigger">{Object.entries(TRIGGERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></div>
          {p.trigger === 'delay' && <div><Label>Seconds</Label><Input type="number" min={0} max={300} value={p.delaySeconds} onChange={(e) => up({ delaySeconds: Math.max(0, Math.min(300, Number(e.target.value))) })} /></div>}
          {p.trigger === 'scroll' && <div><Label>Scrolled %</Label><Input type="number" min={5} max={100} value={p.scrollPercent} onChange={(e) => up({ scrollPercent: Math.max(5, Math.min(100, Number(e.target.value))) })} /></div>}
          {p.trigger === 'exit' && <p className="self-end pb-2 text-xs text-ink-faint"><MousePointerClick className="mr-1 inline h-3 w-3" />On phones it shows after 15 seconds instead.</p>}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div><Label>How often</Label><Select value={p.frequency} onChange={(e) => up({ frequency: e.target.value as Popup['frequency'] })}>{Object.entries(FREQ).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></div>
          {p.frequency === 'days' ? <div><Label>Every … days</Label><Input type="number" min={1} max={365} value={p.frequencyDays} onChange={(e) => up({ frequencyDays: Math.max(1, Number(e.target.value)) })} /></div>
            : <div><Label>Devices</Label><Select value={p.devices} onChange={(e) => up({ devices: e.target.value as Popup['devices'] })}><option value="all">All devices</option><option value="desktop">Desktop only</option><option value="mobile">Mobile only</option></Select></div>}
        </div>
        <div>
          <Label hint="none selected = every page">Show on pages</Label>
          <div className="flex flex-wrap gap-1.5">{site.pages.map((pg) => { const on = p.pages.includes(pg.path); return <button key={pg.id} type="button" aria-pressed={on} onClick={() => up({ pages: on ? p.pages.filter((x) => x !== pg.path) : [...p.pages, pg.path] })} className={on ? 'h-7 rounded-md bg-denim-900 px-2.5 text-xs font-medium text-white dark:bg-salt dark:text-denim-900' : 'h-7 rounded-md px-2.5 text-xs font-medium text-ink-muted ring-1 ring-inset ring-line hover:text-ink dark:ring-line-dark'}>{pg.title}</button>; })}</div>
        </div>
      </section>
    </Drawer>
  );
}
