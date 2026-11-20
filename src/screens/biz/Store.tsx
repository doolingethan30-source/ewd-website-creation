'use client';
import { Check, ChefHat, CreditCard, Gift, MessageSquareReply, Package, Plus, Star, Tag, Trash2, Truck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { uid } from '@/core/blocks';
import { biz } from '@/core/biz/defaults';
import { code } from '@/core/biz/pricing';
import type { Coupon, Download, GiftCard, ModifierGroup, ReviewRecord, ShippingMethod, WorkingHours } from '@/core/biz/types';
import { DEFAULT_HOURS } from '@/core/biz/defaults';
import { moduleOn } from '@/core/modules';
import { repo } from '@/data';
import { art } from '@/core/images';
import { PLANS, limitsFor } from '@/core/plans';
import type { Product } from '@/core/types';
import { usePicker } from '@/editor/Inspector';
import { useSession } from '@/ui/brand';
import { Badge, Button, IconButton, Input, Label, Select, Textarea, Toggle, confirmDialog, toast } from '@/ui/kit';
import { Drawer, EmptyRow, Row, Stat, StatusBadge, SubTabs, Table, Td, ago, useHub, useRecords } from './ui';

export function StoreTab() {
  const { site } = useHub();
  const [tab, setTab] = useState<'products' | 'reviews' | 'coupons' | 'giftcards' | 'settings'>('products');
  return (
    <>
      <SubTabs value={tab} onChange={setTab} tabs={[['products', 'Products & inventory'], ...(moduleOn(site, 'reviews') ? [['reviews', 'Reviews'] as ['reviews', string]] : []), ['coupons', 'Discount codes'], ['giftcards', 'Gift cards'], ['settings', 'Settings']]} />
      {tab === 'products' && <Products />}
      {tab === 'reviews' && <Reviews />}
      {tab === 'coupons' && <Coupons />}
      {tab === 'giftcards' && <GiftCards />}
      {tab === 'settings' && <StoreSettings />}
    </>
  );
}

const stockLabel = (p: Product) => {
  if (!p.inStock) return <Badge tone="danger">Off sale</Badge>;
  if (p.variants?.length) { const t = p.variants.reduce((n, v) => n + (v.stock ?? 999), 0); return t >= 999 ? 'Unlimited' : <span className={t <= 5 ? 'font-semibold text-amber-600' : ''}>{t} across {p.variants.length} options</span>; }
  if (p.stock === null || p.stock === undefined) return 'Unlimited';
  return <span className={p.stock <= 5 ? 'font-semibold text-amber-600' : ''}>{p.stock}{p.stock === 0 ? ' · sold out' : ''}</span>;
};

function Products() {
  const { site, saveSite, fmt } = useHub();
  const user = useSession((s) => s.user);
  const limit = limitsFor(user).products;
  const [edit, setEdit] = useState<Product | null>(null);
  const [q, setQ] = useState('');
  const products = site.collections.products.filter((p) => !q || (p.name + (p.category ?? '')).toLowerCase().includes(q.toLowerCase()));
  const save = async (p: Product) => {
    const list = site.collections.products.some((x) => x.id === p.id) ? site.collections.products.map((x) => (x.id === p.id ? p : x)) : [...site.collections.products, p];
    await saveSite({ ...site, collections: { ...site.collections, products: list } }, 'Product saved');
    setEdit(null);
  };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Input className="max-w-xs" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        <span className="text-sm text-ink-faint">{site.collections.products.length} / {limit} products</span>
        <Button className="ml-auto" icon={<Plus className="h-4 w-4" />} onClick={() => { if (site.collections.products.length >= limit) return toast.error(limit === 0 ? 'Selling products needs the Starter plan or higher.' : `Your plan allows ${limit} products.`); const id = uid('prod'); setEdit({ id, name: '', price: 0, currency: biz(site).commerce.currency, image: art(id, 'product', undefined, 800, 800), description: '', inStock: true, type: 'physical', stock: 10, category: biz(site).commerce.categories[0] }); }}>Add product</Button>
      </div>
      <Table head={['Product', 'Category', 'Price', 'Inventory', 'Type']}>
        {products.length === 0 && <EmptyRow cols={5} text="No products yet." />}
        {products.map((p) => (
          <Row key={p.id} onClick={() => setEdit(structuredClone(p))}>
            <Td><div className="flex items-center gap-3"><img src={p.image} alt="" className="h-10 w-10 rounded-lg object-cover" /><b>{p.name}</b>{p.featured && <Badge tone="accent">Featured</Badge>}</div></Td>
            <Td>{p.category ?? '—'}</Td>
            <Td>{fmt(p.price)}{p.compareAtPrice ? <s className="ml-1 text-xs text-ink-faint">{fmt(p.compareAtPrice)}</s> : null}</Td>
            <Td>{stockLabel(p)}</Td>
            <Td className="capitalize">{p.type ?? 'physical'}{p.type === 'subscription' ? ` / ${p.interval ?? 'month'}` : ''}</Td>
          </Row>
        ))}
      </Table>
      {edit && <ProductEditor product={edit} onClose={() => setEdit(null)} onSave={save} onDelete={async () => { if (await confirmDialog({ title: `Delete ${edit.name || 'product'}?`, confirmLabel: 'Delete', danger: true })) { await saveSite({ ...site, collections: { ...site.collections, products: site.collections.products.filter((x) => x.id !== edit.id) } }, 'Product deleted'); setEdit(null); } }} />}
    </>
  );
}

function ProductEditor({ product, onClose, onSave, onDelete }: { product: Product; onClose: () => void; onSave: (p: Product) => void; onDelete: () => void }) {
  const { site } = useHub();
  const [p, setP] = useState(product);
  const open = usePicker((s) => s.open);
  const downloads = useRecords<Download>('download');
  const file = downloads.items?.find((d) => d.data.productId === p.id);
  const [fileUrl, setFileUrl] = useState('');
  const up = (patch: Partial<Product>) => setP({ ...p, ...patch });
  const cats = biz(site).commerce.categories;
  return (
    <Drawer open onClose={onClose} title={product.name ? `Edit ${product.name}` : 'New product'} wide footer={<>{site.collections.products.some((x) => x.id === p.id) && <Button variant="ghost" className="mr-auto !text-red-600" onClick={onDelete}>Delete</Button>}<Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => { if (!p.name.trim()) return toast.error('Give the product a name.'); onSave(p); }}>Save product</Button></>}>
      <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
        <div>
          <button onClick={() => open((url) => up({ image: url }))} className="block w-full overflow-hidden rounded-xl border border-line"><img src={p.image} alt="" className="aspect-square w-full object-cover" /></button>
          <p className="mt-1 text-center text-xs text-ink-faint">Click to change</p>
        </div>
        <div className="space-y-3">
          <div><Label>Name</Label><Input value={p.name} onChange={(e) => up({ name: e.target.value })} autoFocus /></div>
          <div><Label>Description</Label><Textarea rows={3} value={p.description} onChange={(e) => up({ description: e.target.value })} /></div>
          <div className="grid grid-cols-3 gap-2">
            <div><Label>Price</Label><Input type="number" min={0} step="0.01" value={p.price} onChange={(e) => up({ price: Number(e.target.value) })} /></div>
            <div><Label hint="optional">Compare at</Label><Input type="number" min={0} step="0.01" value={p.compareAtPrice ?? ''} onChange={(e) => up({ compareAtPrice: e.target.value ? Number(e.target.value) : undefined })} /></div>
            <div><Label>SKU</Label><Input value={p.sku ?? ''} onChange={(e) => up({ sku: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Category</Label><Input list="ewd-cats" value={p.category ?? ''} onChange={(e) => up({ category: e.target.value || undefined })} /><datalist id="ewd-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist></div>
            <div><Label>Type</Label><Select value={p.type ?? 'physical'} onChange={(e) => up({ type: e.target.value as any })}><option value="physical">Physical (shipped)</option><option value="digital">Digital download</option><option value="subscription">Subscription</option></Select></div>
          </div>
          {p.type === 'subscription' && <div><Label>Billing interval</Label><Select value={p.interval ?? 'month'} onChange={(e) => up({ interval: e.target.value as any })}><option value="month">Monthly</option><option value="year">Yearly</option></Select><p className="mt-1 text-xs text-ink-faint">The first period is charged at checkout. Automatic renewals need Stripe Billing — see the setup guide.</p></div>}
        </div>
      </div>
      <div className="flex items-center justify-between rounded-xl bg-salt p-3 dark:bg-denim-800"><div><b className="text-sm">Available for sale</b><p className="text-xs text-ink-faint">Turn off to hide the buy button without deleting.</p></div><Toggle checked={p.inStock} onChange={(v) => up({ inStock: v })} /></div>
      <div className="flex items-center justify-between rounded-xl bg-salt p-3 dark:bg-denim-800"><div><b className="text-sm">Featured</b><p className="text-xs text-ink-faint">Highlight in AI-built sections and lists.</p></div><Toggle checked={!!p.featured} onChange={(v) => up({ featured: v })} /></div>
      {!p.variants?.length && (
        <div><Label hint="leave empty for unlimited">Stock on hand</Label><Input type="number" min={0} value={p.stock ?? ''} onChange={(e) => up({ stock: e.target.value === '' ? null : Number(e.target.value) })} /></div>
      )}
      <div className="space-y-2 rounded-xl border border-line p-4 dark:border-line-dark-strong">
        <div className="flex items-center justify-between"><b className="text-sm">Variants</b><Button size="xs" variant="secondary" icon={<Plus className="h-3 w-3" />} onClick={() => up({ variantLabel: p.variantLabel || 'Size', variants: [...(p.variants ?? []), { id: uid('v'), name: '', price: p.price, stock: 10 }] })}>Add option</Button></div>
        {p.variants?.length ? <>
          <div><Label>Option name</Label><Input value={p.variantLabel ?? ''} placeholder="Size, Colour…" onChange={(e) => up({ variantLabel: e.target.value })} /></div>
          {p.variants.map((v, i) => (
            <div key={v.id} className="grid grid-cols-[1fr_100px_100px_32px] items-end gap-2">
              <div><Label>{i === 0 ? 'Value' : ''}</Label><Input value={v.name} placeholder="e.g. Medium" onChange={(e) => up({ variants: p.variants!.map((x) => (x.id === v.id ? { ...x, name: e.target.value } : x)) })} /></div>
              <div><Label>{i === 0 ? 'Price' : ''}</Label><Input type="number" min={0} value={v.price} onChange={(e) => up({ variants: p.variants!.map((x) => (x.id === v.id ? { ...x, price: Number(e.target.value) } : x)) })} /></div>
              <div><Label>{i === 0 ? 'Stock' : ''}</Label><Input type="number" min={0} placeholder="∞" value={v.stock ?? ''} onChange={(e) => up({ variants: p.variants!.map((x) => (x.id === v.id ? { ...x, stock: e.target.value === '' ? null : Number(e.target.value) } : x)) })} /></div>
              <IconButton label="Remove" onClick={() => up({ variants: p.variants!.filter((x) => x.id !== v.id) })}><Trash2 className="h-4 w-4" /></IconButton>
            </div>
          ))}
        </> : <p className="text-xs text-ink-faint">No variants. Add options like sizes or colours, each with its own price and stock.</p>}
      </div>
      <ModifiersEditor groups={p.modifiers ?? []} currency={biz(site).commerce.currency} onChange={(modifiers) => up({ modifiers: modifiers.length ? modifiers : undefined })} />
      <div><Label hint="comma separated — e.g. Vegan, Gluten-free, Halaal">Dietary / feature tags</Label><Input value={(p.dietary ?? []).join(', ')} onChange={(e) => up({ dietary: e.target.value.split(',').map((x) => x.trim()).filter(Boolean).slice(0, 8) })} /></div>
      {p.type === 'digital' && (
        <div className="space-y-2 rounded-xl border border-line p-4 dark:border-line-dark-strong">
          <b className="text-sm">Digital file</b>
          <p className="text-xs text-ink-faint">Kept private and only delivered to customers after payment (email + order page).</p>
          {file ? <div className="flex items-center justify-between text-sm"><span className="truncate">{file.data.name}</span><Button size="xs" variant="ghost" className="!text-red-600" onClick={() => downloads.remove(file.id)}>Remove</Button></div> : (
            <div className="flex gap-2"><Input placeholder="https://… link to your file (Drive, Dropbox, Storage)" value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} /><Button size="sm" disabled={!/^https?:\/\//.test(fileUrl)} onClick={async () => { await downloads.save({ productId: p.id, name: decodeURIComponent(fileUrl.split('/').pop() || 'download'), url: fileUrl }); setFileUrl(''); }}>Attach</Button></div>
          )}
        </div>
      )}
    </Drawer>
  );
}

function Coupons() {
  const { items, save, remove } = useRecords<Coupon>('coupon');
  const { fmt } = useHub();
  const [edit, setEdit] = useState<{ id?: string; data: Coupon } | null>(null);
  return (
    <>
      <div className="mb-4 flex justify-end"><Button icon={<Tag className="h-4 w-4" />} onClick={() => setEdit({ data: { code: code('', 6), type: 'percent', value: 10, minSpend: 0, usageLimit: 0, used: 0, expiresAt: '', active: true } })}>New discount code</Button></div>
      <Table head={['Code', 'Discount', 'Min spend', 'Used', 'Expires', 'Status']}>
        {items?.length === 0 && <EmptyRow cols={6} text="No discount codes yet." />}
        {items?.map((c) => (
          <Row key={c.id} onClick={() => setEdit({ id: c.id, data: c.data })}>
            <Td><code className="rounded bg-salt px-2 py-0.5 font-mono text-xs font-semibold dark:bg-denim-800">{c.data.code}</code></Td>
            <Td>{c.data.type === 'percent' ? `${c.data.value}% off` : c.data.type === 'fixed' ? `${fmt(c.data.value)} off` : 'Free shipping'}</Td>
            <Td>{c.data.minSpend ? fmt(c.data.minSpend) : '—'}</Td>
            <Td>{c.data.used}{c.data.usageLimit ? ` / ${c.data.usageLimit}` : ''}</Td>
            <Td>{c.data.expiresAt ? new Date(c.data.expiresAt).toLocaleDateString() : 'Never'}</Td>
            <Td><StatusBadge s={c.data.active ? 'active' : 'draft'} /></Td>
          </Row>
        ))}
      </Table>
      {edit && (
        <Drawer open onClose={() => setEdit(null)} title={edit.id ? 'Edit discount code' : 'New discount code'} footer={<>{edit.id && <Button variant="ghost" className="mr-auto !text-red-600" onClick={async () => { await remove(edit.id!); setEdit(null); }}>Delete</Button>}<Button onClick={async () => { if (!edit.data.code.trim()) return toast.error('Enter a code'); await save({ ...edit.data, code: edit.data.code.toUpperCase().replace(/\s/g, '') }, edit.id); setEdit(null); toast.success('Discount saved'); }}>Save</Button></>}>
          <div><Label>Code</Label><Input value={edit.data.code} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, code: e.target.value.toUpperCase() } })} /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Type</Label><Select value={edit.data.type} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, type: e.target.value as any } })}><option value="percent">Percentage</option><option value="fixed">Fixed amount</option><option value="free_shipping">Free shipping</option></Select></div>
            {edit.data.type !== 'free_shipping' && <div><Label>{edit.data.type === 'percent' ? 'Percent off' : 'Amount off'}</Label><Input type="number" min={0} value={edit.data.value} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, value: Number(e.target.value) } })} /></div>}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label>Minimum spend</Label><Input type="number" min={0} value={edit.data.minSpend} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, minSpend: Number(e.target.value) } })} /></div>
            <div><Label hint="0 = unlimited">Usage limit</Label><Input type="number" min={0} value={edit.data.usageLimit} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, usageLimit: Number(e.target.value) } })} /></div>
          </div>
          <div><Label hint="optional">Expires</Label><Input type="date" value={edit.data.expiresAt?.slice(0, 10) ?? ''} onChange={(e) => setEdit({ ...edit, data: { ...edit.data, expiresAt: e.target.value ? new Date(e.target.value + 'T23:59:59').toISOString() : '' } })} /></div>
          <div className="flex items-center justify-between"><Label>Active</Label><Toggle checked={edit.data.active} onChange={(v) => setEdit({ ...edit, data: { ...edit.data, active: v } })} /></div>
        </Drawer>
      )}
    </>
  );
}

function GiftCards() {
  const { items, save } = useRecords<GiftCard>('giftcard');
  const { fmt } = useHub();
  const [amount, setAmount] = useState(500);
  const [recipient, setRecipient] = useState('');
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end gap-2 rounded-2xl border border-line bg-white p-4 dark:border-line-dark dark:bg-denim-900">
        <div><Label>Value</Label><Input type="number" min={1} className="w-32" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>
        <div className="flex-1"><Label hint="optional">Recipient email</Label><Input value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="friend@example.com" /></div>
        <Button icon={<Gift className="h-4 w-4" />} onClick={async () => { if (amount <= 0) return; const r = await save({ code: code('GIFT-', 8), initial: amount, balance: amount, recipient, active: true }); if (r) { toast.success(`Gift card ${r.data.code} created`); setRecipient(''); } }}>Issue gift card</Button>
      </div>
      <Table head={['Code', 'Value', 'Balance', 'Recipient', 'Status']}>
        {items?.length === 0 && <EmptyRow cols={5} text="No gift cards issued yet." />}
        {items?.map((g) => (
          <Row key={g.id}>
            <Td><code className="font-mono text-xs font-semibold">{g.data.code}</code></Td><Td>{fmt(g.data.initial)}</Td><Td><b>{fmt(g.data.balance)}</b></Td><Td>{g.data.recipient || '—'}</Td>
            <Td><button onClick={() => save({ ...g.data, active: !g.data.active }, g.id)}><StatusBadge s={g.data.active ? 'active' : 'cancelled'} /></button></Td>
          </Row>
        ))}
      </Table>
      <p className="mt-3 text-xs text-ink-faint">Customers redeem gift cards at checkout; balances update automatically when the order is paid.</p>
    </>
  );
}

/** Add-on groups (menu modifiers): e.g. “Size” (choose one) or “Extras” (choose any). Priced by the server at checkout. */
function ModifiersEditor({ groups, currency, onChange }: { groups: ModifierGroup[]; currency: string; onChange: (g: ModifierGroup[]) => void }) {
  const upG = (id: string, patch: Partial<ModifierGroup>) => onChange(groups.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  return (
    <div className="space-y-3 rounded-xl border border-line p-4 dark:border-line-dark-strong" data-testid="modifiers-editor">
      <div className="flex items-center justify-between"><div><b className="text-sm">Add-ons & choices</b><p className="text-xs text-ink-faint">Menu modifiers like sauces, sizes or extras — each with an optional price.</p></div><Button size="xs" variant="secondary" icon={<Plus className="h-3 w-3" />} onClick={() => onChange([...groups, { id: uid('mg'), name: groups.length ? 'Extras' : 'Choose your side', required: !groups.length, multiple: !!groups.length, options: [{ id: uid('mo'), name: 'Option 1', price: 0 }] }])}>Add group</Button></div>
      {groups.map((g) => (
        <div key={g.id} className="space-y-2 rounded-lg bg-salt-50 p-3 dark:bg-denim-800">
          <div className="flex flex-wrap items-end gap-2">
            <div className="min-w-[160px] flex-1"><Label>Group name</Label><Input value={g.name} onChange={(e) => upG(g.id, { name: e.target.value })} /></div>
            <label className="flex h-9 items-center gap-2 text-[13px]"><Toggle checked={g.required} onChange={(v) => upG(g.id, { required: v })} label="Required" />Required</label>
            <label className="flex h-9 items-center gap-2 text-[13px]"><Toggle checked={g.multiple} onChange={(v) => upG(g.id, { multiple: v })} label="Allow several" />Several</label>
            <IconButton label="Remove group" onClick={() => onChange(groups.filter((x) => x.id !== g.id))}><Trash2 className="h-4 w-4" /></IconButton>
          </div>
          {g.options.map((o) => (
            <div key={o.id} className="grid grid-cols-[1fr_110px_32px] gap-2">
              <Input value={o.name} aria-label="Option name" onChange={(e) => upG(g.id, { options: g.options.map((x) => (x.id === o.id ? { ...x, name: e.target.value } : x)) })} />
              <Input type="number" min={0} step="0.01" aria-label={`Extra price (${currency})`} placeholder="+0" value={o.price || ''} onChange={(e) => upG(g.id, { options: g.options.map((x) => (x.id === o.id ? { ...x, price: Math.max(0, Number(e.target.value) || 0) } : x)) })} />
              <IconButton label="Remove option" onClick={() => upG(g.id, { options: g.options.filter((x) => x.id !== o.id) })}><X className="h-4 w-4" /></IconButton>
            </div>
          ))}
          <Button size="xs" variant="ghost" icon={<Plus className="h-3 w-3" />} onClick={() => upG(g.id, { options: [...g.options, { id: uid('mo'), name: '', price: 0 }] })}>Add option</Button>
        </div>
      ))}
    </div>
  );
}

function Reviews() {
  const { site, setSite } = useHub();
  const reviews = useRecords<ReviewRecord>('review');
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'all'>('pending');
  const [reply, setReply] = useState<{ id: string; text: string } | null>(null);
  const items = (reviews.items ?? []).filter((r) => filter === 'all' || r.data.status === filter);
  const approved = (reviews.items ?? []).filter((r) => r.data.status === 'approved');
  const avg = approved.length ? approved.reduce((n, r) => n + r.data.rating, 0) / approved.length : 0;
  const moderate = async (id: string, patch: { status?: string; reply?: string }) => {
    try { await repo.bizOp(site.id, 'moderate_review', { reviewId: id, ...patch }); await reviews.reload(); const fresh = await repo.getSite(site.id); if (fresh) setSite(fresh); toast.success(patch.status === 'approved' ? 'Review published' : patch.status === 'rejected' ? 'Review hidden' : 'Reply saved'); } catch (e: any) { toast.error(e.message); }
  };
  return (
    <>
      <div className="mb-5 grid gap-4 sm:grid-cols-3">
        <Stat label="Average rating" value={approved.length ? avg.toFixed(1) + ' ★' : '—'} sub={`${approved.length} published`} icon={<Star className="h-4 w-4" />} />
        <Stat label="Awaiting approval" value={(reviews.items ?? []).filter((r) => r.data.status === 'pending').length} />
        <Stat label="Verified buyers" value={(reviews.items ?? []).filter((r) => r.data.verified).length} />
      </div>
      <SubTabs value={filter} onChange={setFilter} tabs={[['pending', 'Pending'], ['approved', 'Published'], ['rejected', 'Hidden'], ['all', 'All']]} />
      <div className="space-y-3" data-testid="reviews-list">
        {items.length === 0 && <p className="rounded-xl border border-dashed border-line-strong p-8 text-center text-sm text-ink-faint dark:border-line-dark-strong">No {filter === 'all' ? '' : filter} reviews. Customers can review products from your live store.</p>}
        {items.map((r) => (
          <div key={r.id} className="rounded-xl border border-line bg-white p-4 dark:border-line-dark dark:bg-denim-900">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="text-amber-500" aria-label={`${r.data.rating} stars`}>{'★'.repeat(r.data.rating)}<span className="text-line-strong">{'★'.repeat(5 - r.data.rating)}</span></span>
              <b>{r.data.title || r.data.productName}</b><span className="text-ink-faint">· {r.data.productName}</span>
              {r.data.verified && <Badge tone="success">Verified buyer</Badge>}
              <StatusBadge s={r.data.status} /><span className="ml-auto text-xs text-ink-faint">{r.data.name} · {ago(r.createdAt)}</span>
            </div>
            <p className="mt-2 text-[14px] text-ink-soft dark:text-denim-100">{r.data.body}</p>
            {r.data.reply && <p className="mt-2 rounded-lg bg-salt-50 px-3 py-2 text-[13px] dark:bg-denim-800"><b>Your reply:</b> {r.data.reply}</p>}
            {reply?.id === r.id ? (
              <div className="mt-3 flex gap-2"><Input autoFocus value={reply.text} placeholder="Thank the customer or respond publicly…" onChange={(e) => setReply({ id: r.id, text: e.target.value })} /><Button size="sm" onClick={async () => { await moderate(r.id, { reply: reply.text }); setReply(null); }}>Save reply</Button></div>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                {r.data.status !== 'approved' && <Button size="xs" icon={<Check className="h-3 w-3" />} onClick={() => moderate(r.id, { status: 'approved' })}>Approve</Button>}
                {r.data.status !== 'rejected' && <Button size="xs" variant="secondary" icon={<X className="h-3 w-3" />} onClick={() => moderate(r.id, { status: 'rejected' })}>Hide</Button>}
                <Button size="xs" variant="ghost" icon={<MessageSquareReply className="h-3 w-3" />} onClick={() => setReply({ id: r.id, text: r.data.reply ?? '' })}>{r.data.reply ? 'Edit reply' : 'Reply'}</Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export function HoursEditor({ hours, onChange }: { hours: WorkingHours; onChange: (h: WorkingHours) => void }) {
  return (
    <div className="space-y-1.5">
      {[1, 2, 3, 4, 5, 6, 0].map((d) => { const h = hours[d]; return (
        <div key={d} className="grid grid-cols-[44px_40px_1fr_1fr] items-center gap-2 text-[13px]">
          <span className="font-medium">{DAY_NAMES[d]}</span>
          <Toggle checked={!!h} onChange={(v) => onChange({ ...hours, [d]: v ? ['11:00', '21:00'] : null })} label={`Open ${DAY_NAMES[d]}`} />
          {h ? <><Input type="time" aria-label={`${DAY_NAMES[d]} opens`} value={h[0]} onChange={(e) => onChange({ ...hours, [d]: [e.target.value, h[1]] })} /><Input type="time" aria-label={`${DAY_NAMES[d]} closes`} value={h[1]} onChange={(e) => onChange({ ...hours, [d]: [h[0], e.target.value] })} /></> : <span className="col-span-2 text-ink-faint">Closed</span>}
        </div>
      ); })}
    </div>
  );
}

/** Connect the business's OWN PayFast account — orders, booking deposits and tickets are paid straight to them. */
export function PaymentsCard() {
  const { site } = useHub();
  const [st, setSt] = useState<{ connected: boolean; merchantId?: string; merchantKey?: string; hasPassphrase?: boolean; sandbox?: boolean } | null>(null);
  const [form, setForm] = useState({ merchantId: '', merchantKey: '', passphrase: '', sandbox: false });
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => { repo.bizOp(site.id, 'payments_get').then((r) => setSt(r.payfast)).catch(() => setSt({ connected: false })); }, [site.id]);
  const save = async () => {
    setBusy(true);
    try { const r = await repo.bizOp(site.id, 'payments_save', form); setSt(r.payfast); setEditing(false); setForm({ merchantId: '', merchantKey: '', passphrase: '', sandbox: false }); toast.success(form.sandbox ? 'PayFast sandbox connected — test payments only' : 'PayFast connected — customers can now pay online'); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  const disconnect = async () => {
    if (!(await confirmDialog({ title: 'Disconnect PayFast?', body: 'Customers will no longer be able to pay online. New orders and bookings will be marked “awaiting payment” so you can arrange EFT or cash.', confirmLabel: 'Disconnect', danger: true }))) return;
    try { const r = await repo.bizOp(site.id, 'payments_disconnect'); setSt(r.payfast); toast('PayFast disconnected'); } catch (e: any) { toast.error(e.message); }
  };
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900 lg:col-span-2" data-testid="payments-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 font-semibold"><CreditCard className="h-4 w-4 text-ink-faint" />Online payments</h3>
          <p className="mt-1 max-w-[620px] text-sm text-ink-muted dark:text-denim-200">Connect your own PayFast account. Shop orders, booking deposits and event tickets are paid <strong>straight into your account</strong> — EWD never handles your money.</p>
        </div>
        {st?.connected ? <Badge tone="success" dot>{st.sandbox ? 'Sandbox (test mode)' : 'Connected'}</Badge> : st ? <Badge tone="neutral">Not connected</Badge> : null}
      </div>
      {st?.connected && !editing ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-salt p-3 text-sm dark:bg-denim-800">
          <span>PayFast merchant <strong className="font-mono">{st.merchantId}</strong> · key <span className="font-mono">{st.merchantKey}</span>{st.hasPassphrase ? ' · passphrase set' : ''}</span>
          <span className="flex gap-2"><Button size="sm" variant="secondary" onClick={() => setEditing(true)}>Update details</Button><Button size="sm" variant="ghost" className="!text-red-600" onClick={disconnect}>Disconnect</Button></span>
        </div>
      ) : st && (
        <div className="space-y-3">
          {!st.connected && !editing && <p className="rounded-xl bg-salt p-3 text-sm text-ink-muted dark:bg-denim-800 dark:text-denim-200">Until you connect, customers can still order and book — they’ll see your checkout note and you mark orders as paid once you receive EFT or cash.</p>}
          {(editing || !st.connected) && (
            <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
              <div><Label hint="PayFast → Settings → Developer Settings">Merchant ID</Label><Input inputMode="numeric" autoComplete="off" value={form.merchantId} onChange={(e) => setForm({ ...form, merchantId: e.target.value })} placeholder="e.g. 10000100" required /></div>
              <div><Label>Merchant Key</Label><Input autoComplete="off" value={form.merchantKey} onChange={(e) => setForm({ ...form, merchantKey: e.target.value })} placeholder="e.g. 46f0cd694581a" required /></div>
              <div className="sm:col-span-2"><Label hint="only if you set one in PayFast">Passphrase</Label><Input type="password" autoComplete="new-password" value={form.passphrase} onChange={(e) => setForm({ ...form, passphrase: e.target.value })} placeholder="Leave empty if you haven’t set a passphrase" /></div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2"><Toggle checked={form.sandbox} onChange={(v) => setForm({ ...form, sandbox: v })} />Sandbox / test mode (use PayFast sandbox details — no real money)</label>
              <div className="flex gap-2 sm:col-span-2"><Button type="submit" loading={busy}>{st.connected ? 'Save new details' : 'Connect PayFast'}</Button>{editing && <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>}</div>
              <p className="text-xs text-ink-faint sm:col-span-2">Your details are encrypted and only used to send customers to PayFast and confirm their payments. No PayFast account yet? Sign up free at payfast.io, then come back here.</p>
            </form>
          )}
        </div>
      )}
    </div>
  );
}

function StoreSettings() {
  const { site, saveBiz } = useHub();
  const c = biz(site).commerce;
  const [s, setS] = useState(c);
  const [cat, setCat] = useState('');
  const upShip = (id: string, patch: Partial<ShippingMethod>) => setS({ ...s, shipping: s.shipping.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <PaymentsCard />
      <div className="space-y-4 rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900">
        <h3 className="flex items-center gap-2 font-semibold"><Truck className="h-4 w-4 text-ink-faint" />Shipping & collection</h3>
        {s.shipping.map((m) => (
          <div key={m.id} className="space-y-2 rounded-xl bg-salt p-3 dark:bg-denim-800">
            <div className="grid grid-cols-[1fr_130px_32px] gap-2"><Input value={m.name} onChange={(e) => upShip(m.id, { name: e.target.value })} /><Select value={m.kind} onChange={(e) => upShip(m.id, { kind: e.target.value as any })}><option value="delivery">Delivery</option><option value="collection">Collection</option></Select><IconButton label="Remove" onClick={() => setS({ ...s, shipping: s.shipping.filter((x) => x.id !== m.id) })}><Trash2 className="h-4 w-4" /></IconButton></div>
            <div className="grid grid-cols-3 gap-2"><div><Label>Price</Label><Input type="number" min={0} value={m.price} onChange={(e) => upShip(m.id, { price: Number(e.target.value) })} /></div><div><Label>Free over</Label><Input type="number" min={0} value={m.freeOver ?? ''} onChange={(e) => upShip(m.id, { freeOver: e.target.value ? Number(e.target.value) : undefined })} /></div><div><Label>ETA</Label><Input value={m.eta ?? ''} onChange={(e) => upShip(m.id, { eta: e.target.value })} /></div></div>
          </div>
        ))}
        <Button size="sm" variant="secondary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setS({ ...s, shipping: [...s.shipping, { id: uid('ship'), name: 'Express delivery', kind: 'delivery', price: 180, eta: 'Next working day' }] })}>Add method</Button>
      </div>
      <div className="space-y-4">
        <div className="space-y-3 rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900">
          <h3 className="font-semibold">Tax & currency</h3>
          <div className="grid grid-cols-2 gap-2"><div><Label>Currency</Label><Select value={s.currency} onChange={(e) => setS({ ...s, currency: e.target.value })}><option>ZAR</option><option>USD</option><option>EUR</option><option>GBP</option><option>NAD</option><option>BWP</option></Select></div><div><Label>VAT / tax %</Label><Input type="number" min={0} max={50} value={s.taxRate} onChange={(e) => setS({ ...s, taxRate: Number(e.target.value) })} /></div></div>
          <div className="flex items-center justify-between"><Label>Prices include VAT</Label><Toggle checked={s.pricesIncludeTax} onChange={(v) => setS({ ...s, pricesIncludeTax: v })} /></div>
          <div><Label hint="per 1 spent">Loyalty points earned</Label><Input type="number" min={0} step="0.01" value={s.loyaltyPointsPerCurrency} onChange={(e) => setS({ ...s, loyaltyPointsPerCurrency: Number(e.target.value) })} /></div>
          <div><Label hint="hours">Abandoned cart reminder after</Label><Input type="number" min={1} value={s.abandonedCartHours} onChange={(e) => setS({ ...s, abandonedCartHours: Number(e.target.value) })} /></div>
          <div><Label>Checkout note</Label><Textarea rows={2} value={s.checkoutNote} onChange={(e) => setS({ ...s, checkoutNote: e.target.value })} placeholder="e.g. Orders ship within 2 working days." /></div>
        </div>
        <div className="space-y-3 rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900">
          <h3 className="flex items-center gap-2 font-semibold"><Package className="h-4 w-4 text-ink-faint" />Categories</h3>
          <div className="flex flex-wrap gap-2">{s.categories.map((c2) => <span key={c2} className="inline-flex items-center gap-1 rounded-full bg-salt px-3 py-1 text-sm dark:bg-denim-800">{c2}<button aria-label={`Remove ${c2}`} onClick={() => setS({ ...s, categories: s.categories.filter((x) => x !== c2) })} className="text-ink-faint hover:text-red-600">×</button></span>)}</div>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (cat.trim() && !s.categories.includes(cat.trim())) setS({ ...s, categories: [...s.categories, cat.trim()] }); setCat(''); }}><Input value={cat} onChange={(e) => setCat(e.target.value)} placeholder="New category" /><Button type="submit" variant="secondary">Add</Button></form>
        </div>
        <div className="space-y-3 rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900">
          <h3 className="flex items-center gap-2 font-semibold"><Star className="h-4 w-4 text-ink-faint" />Reviews</h3>
          <div className="flex items-center justify-between gap-3"><div><Label>Approve reviews before they’re published</Label><p className="text-xs text-ink-faint">Recommended — you’ll get an email for each new review.</p></div><Toggle checked={s.reviewsRequireApproval} onChange={(v) => setS({ ...s, reviewsRequireApproval: v })} /></div>
        </div>
        {moduleOn(site, 'restaurant') && (
          <div className="space-y-3 rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900" data-testid="restaurant-settings">
            <h3 className="flex items-center gap-2 font-semibold"><ChefHat className="h-4 w-4 text-ink-faint" />Restaurant ordering</h3>
            <div className="flex items-center justify-between gap-3"><div><Label>Kitchen order board</Label><p className="text-xs text-ink-faint">Paid orders go to the Kitchen tab: new → preparing → ready. Customers are notified when ready.</p></div><Toggle checked={s.kitchen} onChange={(v) => setS({ ...s, kitchen: v })} /></div>
            <div className="flex items-center justify-between gap-3"><div><Label>Only accept orders during set hours</Label><p className="text-xs text-ink-faint">Checkout is closed outside these times (enforced on the server).</p></div><Toggle checked={!!s.orderingHours} onChange={(v) => setS({ ...s, orderingHours: v ? { ...DEFAULT_HOURS } : null })} /></div>
            {s.orderingHours && <HoursEditor hours={s.orderingHours} onChange={(h) => setS({ ...s, orderingHours: h })} />}
          </div>
        )}
        <Button className="w-full" onClick={() => saveBiz({ commerce: s }, 'Store settings saved')}>Save store settings</Button>
      </div>
    </div>
  );
}
