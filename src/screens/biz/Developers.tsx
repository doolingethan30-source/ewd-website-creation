'use client';
import { Check, Copy, KeyRound, Play, Plus, Send, Trash2, Webhook as WebhookIcon } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { API_ENDPOINTS, API_SCOPES } from '@/core/api';
import type { ApiScope, WebhookEvent } from '@/core/biz/types';
import { moduleActive } from '@/core/modules';
import { repo } from '@/data';
import { env } from '@/lib/env';
import { useNav } from '@/lib/nav';
import { useSession } from '@/ui/brand';
import { Badge, Button, IconButton, Input, Label, Select, Spinner, Textarea, cn, confirmDialog, toast } from '@/ui/kit';
import { Drawer, EmptyRow, Row, SubTabs, Table, Td, ago, useHub } from './ui';

const EVENTS: { id: WebhookEvent; label: string }[] = [
  { id: 'order.created', label: 'Order placed' }, { id: 'order.paid', label: 'Order paid' }, { id: 'booking.created', label: 'Booking made' },
  { id: 'rsvp.created', label: 'Ticket / RSVP' }, { id: 'contact.created', label: 'New contact' }, { id: 'form.submitted', label: 'Form submitted' },
  { id: 'review.submitted', label: 'Review submitted' }, { id: 'member.joined', label: 'Member joined' },
];

interface DevData {
  keys: { id: string; createdAt: string; name: string; prefix: string; scopes: ApiScope[]; lastUsedAt?: string; revoked: boolean }[];
  webhooks: { id: string; createdAt: string; url: string; events: WebhookEvent[]; format: 'json' | 'slack'; active: boolean; description: string; secret: string }[];
  deliveries: { id: string; createdAt: string; webhookId: string; event: WebhookEvent; url: string; status: number | 'demo' | 'error'; ok: boolean; error?: string; payload: string; durationMs: number }[];
}

const apiBase = () => `${(env.appUrl || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '')}/api/v1`;

function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [ok, setOk] = useState(false);
  return <Button size="xs" variant="secondary" icon={ok ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} onClick={() => { navigator.clipboard?.writeText(text).catch(() => {}); setOk(true); setTimeout(() => setOk(false), 1500); }}>{ok ? 'Copied' : label}</Button>;
}

export function DevelopersTab() {
  const { site } = useHub();
  const { user } = useSession();
  const nav = useNav();
  const [tab, setTab] = useState<'keys' | 'webhooks' | 'logs' | 'explorer' | 'docs'>('keys');
  const [data, setData] = useState<DevData | null>(null);
  const load = useCallback(() => repo.bizOp(site.id, 'dev_list').then(setData).catch((e) => { toast.error(e.message); setData({ keys: [], webhooks: [], deliveries: [] }); }), [site.id]);
  useEffect(() => { load(); }, [load]);
  const active = moduleActive(site, 'developers', user?.plan ?? 'free');
  return (
    <>
      {!active && (
        <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-salt-50 px-4 py-3 text-[13.5px] dark:border-line-dark dark:bg-denim-800">
          <KeyRound className="h-4 w-4 text-ink-faint" /><span className="flex-1">The developer platform (API keys and custom webhooks) is part of the <b>Pro</b> plan and must be switched on in Apps → Features & modules.</span>
          {user?.plan === 'pro' || user?.plan === 'business' ? <Button size="sm" variant="secondary" onClick={() => nav.navigate(`/dashboard/sites/${site.id}/apps`)}>Turn on</Button> : <Button size="sm" onClick={() => nav.navigate('/dashboard/billing')}>Upgrade</Button>}
        </div>
      )}
      <SubTabs value={tab} onChange={setTab} tabs={[['keys', 'API keys'], ['webhooks', 'Webhooks'], ['logs', 'Delivery log'], ['explorer', 'API explorer'], ['docs', 'Reference']]} />
      {!data ? <div className="flex justify-center py-12"><Spinner /></div> : <>
        {tab === 'keys' && <Keys data={data} reload={load} disabled={!active} />}
        {tab === 'webhooks' && <Webhooks data={data} reload={load} disabled={!active} />}
        {tab === 'logs' && <Logs data={data} reload={load} />}
        {tab === 'explorer' && <Explorer />}
        {tab === 'docs' && <Reference />}
      </>}
    </>
  );
}

function Keys({ data, reload, disabled }: { data: DevData; reload: () => void; disabled: boolean }) {
  const { site } = useHub();
  const [create, setCreate] = useState(false);
  const [name, setName] = useState('Inventory sync');
  const [scopes, setScopes] = useState<ApiScope[]>(['read:content', 'read:products']);
  const [created, setCreated] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const make = async () => {
    setBusy(true);
    try { const r = await repo.bizOp(site.id, 'create_api_key', { name, scopes }); setCreated(r.key); reload(); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="max-w-xl text-[13.5px] text-ink-muted">Keys let your own systems read and update this site’s content, products, orders and contacts. Keep them secret — use them only from servers, never in website code.</p>
        <Button icon={<Plus className="h-4 w-4" />} disabled={disabled} onClick={() => { setCreate(true); setCreated(null); }} data-testid="new-api-key">Create key</Button>
      </div>
      <Table head={['Name', 'Key', 'Permissions', 'Last used', '']}>
        {data.keys.length === 0 && <EmptyRow cols={5} text="No API keys yet." />}
        {data.keys.map((k) => (
          <Row key={k.id}>
            <Td><b>{k.name}</b><div className="text-xs text-ink-faint">Created {ago(k.createdAt)}</div></Td>
            <Td><code className="font-mono text-xs">ewd_live_{k.prefix}_••••</code></Td>
            <Td><div className="flex max-w-[260px] flex-wrap gap-1">{k.scopes.map((s) => <Badge key={s}>{s}</Badge>)}</div></Td>
            <Td>{k.revoked ? <Badge tone="danger">Revoked</Badge> : k.lastUsedAt ? ago(k.lastUsedAt) : 'Never'}</Td>
            <Td>{!k.revoked && <Button size="xs" variant="ghost" className="!text-red-600" onClick={async () => { if (await confirmDialog({ title: `Revoke “${k.name}”?`, body: 'Anything using this key stops working immediately.', confirmLabel: 'Revoke', danger: true })) { await repo.bizOp(site.id, 'revoke_api_key', { id: k.id }); toast('Key revoked'); reload(); } }}>Revoke</Button>}</Td>
          </Row>
        ))}
      </Table>
      {create && (
        <Drawer open onClose={() => setCreate(false)} title={created ? 'Your new API key' : 'Create API key'} footer={created ? <Button onClick={() => setCreate(false)}>Done</Button> : <><Button variant="secondary" onClick={() => setCreate(false)}>Cancel</Button><Button loading={busy} onClick={make} data-testid="create-key">Create key</Button></>}>
          {created ? <>
            <p className="rounded-lg border border-amber-500/30 bg-amber-50 px-3 py-2.5 text-[13px] text-amber-900 dark:bg-amber-400/10 dark:text-amber-100">Copy this key now — for your security it’s shown only once. EWD stores only a fingerprint of it.</p>
            <div className="flex items-center gap-2"><code className="flex-1 break-all rounded-lg bg-salt-50 p-3 font-mono text-xs dark:bg-denim-800" data-testid="api-key-value">{created}</code><CopyBtn text={created} /></div>
            <pre className="overflow-x-auto rounded-lg bg-denim-950 p-3 font-mono text-[11.5px] text-salt">{`curl ${apiBase()}/products \\\n  -H "Authorization: Bearer ${created.slice(0, 22)}…"`}</pre>
          </> : <>
            <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
            <div><Label>Permissions</Label>
              <div className="space-y-1.5">{API_SCOPES.map((s) => <label key={s.id} className="flex items-center gap-2.5 text-[13px]"><input type="checkbox" className="h-4 w-4 accent-denim-900" checked={scopes.includes(s.id)} onChange={(e) => setScopes(e.target.checked ? [...scopes, s.id] : scopes.filter((x) => x !== s.id))} /><code className="w-32 font-mono text-xs">{s.id}</code><span className="text-ink-muted">{s.label}</span></label>)}</div>
            </div>
          </>}
        </Drawer>
      )}
    </>
  );
}

function Webhooks({ data, reload, disabled }: { data: DevData; reload: () => void; disabled: boolean }) {
  const { site } = useHub();
  const [edit, setEdit] = useState<{ id?: string; url: string; events: WebhookEvent[]; description: string; format: 'json' | 'slack' } | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!edit) return;
    setBusy(true);
    try { const r = await repo.bizOp(site.id, 'save_webhook', edit); if (!edit.id) setSecret(r.secret); else setEdit(null); reload(); toast.success('Webhook saved'); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  const test = async (id: string) => {
    try { const r = await repo.bizOp(site.id, 'test_webhook', { id }); const d = r.delivery; toast[d?.ok ? 'success' : 'error'](d ? (d.status === 'demo' ? 'Test event recorded (demo mode — sent for real once deployed)' : d.ok ? `Delivered · HTTP ${d.status}` : `Failed · ${d.error || 'HTTP ' + d.status}`) : 'No delivery'); reload(); } catch (e: any) { toast.error(e.message); }
  };
  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-3">
        <p className="max-w-xl text-[13.5px] text-ink-muted">EWD POSTs a JSON event to your URL the moment something happens. Each request is signed with <code className="font-mono text-xs">X-EWD-Signature</code> so you can verify it came from EWD.</p>
        <Button icon={<Plus className="h-4 w-4" />} disabled={disabled} onClick={() => { setEdit({ url: '', events: ['order.paid'], description: '', format: 'json' }); setSecret(null); }} data-testid="new-webhook">Add endpoint</Button>
      </div>
      <Table head={['Endpoint', 'Events', 'Status', '']}>
        {data.webhooks.length === 0 && <EmptyRow cols={4} text="No webhooks yet. Apps like Slack and Zapier add theirs here automatically." />}
        {data.webhooks.map((h) => (
          <Row key={h.id}>
            <Td><code className="break-all font-mono text-xs">{h.url}</code><div className="text-xs text-ink-faint">{h.description}{h.format === 'slack' ? ' · Slack format' : ''}</div></Td>
            <Td><div className="flex max-w-[280px] flex-wrap gap-1">{h.events.map((e) => <Badge key={e}>{e}</Badge>)}</div></Td>
            <Td><Badge tone={h.active ? 'success' : 'neutral'} dot>{h.active ? 'Active' : 'Paused'}</Badge></Td>
            <Td><div className="flex gap-1"><Button size="xs" variant="secondary" icon={<Send className="h-3 w-3" />} onClick={() => test(h.id)}>Test</Button><Button size="xs" variant="ghost" onClick={() => setEdit({ id: h.id, url: h.url, events: h.events, description: h.description, format: h.format })}>Edit</Button><IconButton label="Delete webhook" onClick={async () => { if (await confirmDialog({ title: 'Delete this webhook?', confirmLabel: 'Delete', danger: true })) { await repo.bizOp(site.id, 'delete_webhook', { id: h.id }); reload(); } }}><Trash2 className="h-4 w-4" /></IconButton></div></Td>
          </Row>
        ))}
      </Table>
      {edit && (
        <Drawer open onClose={() => setEdit(null)} title={secret ? 'Signing secret' : edit.id ? 'Edit webhook' : 'Add webhook endpoint'} footer={secret ? <Button onClick={() => setEdit(null)}>Done</Button> : <><Button variant="secondary" onClick={() => setEdit(null)}>Cancel</Button><Button loading={busy} onClick={save} data-testid="save-webhook">Save</Button></>}>
          {secret ? <>
            <p className="text-[13.5px]">Use this secret to verify signatures. It’s shown once; you can reveal it again from the API later.</p>
            <div className="flex items-center gap-2"><code className="flex-1 break-all rounded-lg bg-salt-50 p-3 font-mono text-xs dark:bg-denim-800" data-testid="webhook-secret">{secret}</code><CopyBtn text={secret} /></div>
            <SignatureHelp />
          </> : <>
            <div><Label>Endpoint URL</Label><Input type="url" placeholder="https://example.com/ewd-webhook" value={edit.url} onChange={(e) => setEdit({ ...edit, url: e.target.value })} data-testid="webhook-url" /><p className="mt-1 text-xs text-ink-faint">Must be a public https address.</p></div>
            <div><Label>Description</Label><Input value={edit.description} onChange={(e) => setEdit({ ...edit, description: e.target.value })} placeholder="e.g. Accounting sync" /></div>
            <div><Label>Payload format</Label><Select value={edit.format} onChange={(e) => setEdit({ ...edit, format: e.target.value as 'json' | 'slack' })}><option value="json">JSON event (recommended)</option><option value="slack">Slack-compatible text</option></Select></div>
            <div><Label>Events</Label><div className="grid grid-cols-2 gap-1.5">{EVENTS.map((e) => <label key={e.id} className="flex items-center gap-2 text-[13px]"><input type="checkbox" className="h-4 w-4 accent-denim-900" checked={edit.events.includes(e.id)} onChange={(x) => setEdit({ ...edit, events: x.target.checked ? [...edit.events, e.id] : edit.events.filter((y) => y !== e.id) })} />{e.label}</label>)}</div></div>
          </>}
        </Drawer>
      )}
    </>
  );
}

function SignatureHelp() {
  return <pre className="overflow-x-auto rounded-lg bg-denim-950 p-3 font-mono text-[11.5px] leading-relaxed text-salt">{`// Node.js — verify an EWD webhook
const [t, v1] = req.headers['x-ewd-signature'].split(',').map(p => p.split('=')[1]);
const expected = crypto.createHmac('sha256', SECRET).update(\`\${t}.\${rawBody}\`).digest('hex');
const valid = crypto.timingSafeEqual(Buffer.from(v1), Buffer.from(expected))
  && Math.abs(Date.now() / 1000 - Number(t)) < 300;`}</pre>;
}

function Logs({ data, reload }: { data: DevData; reload: () => void }) {
  const [open, setOpen] = useState<DevData['deliveries'][number] | null>(null);
  return (
    <>
      <div className="mb-3 flex justify-end"><Button size="sm" variant="secondary" onClick={reload}>Refresh</Button></div>
      <Table head={['Event', 'Endpoint', 'Result', 'Time', 'When']}>
        {data.deliveries.length === 0 && <EmptyRow cols={5} text="No deliveries yet." />}
        {data.deliveries.map((d) => (
          <Row key={d.id} onClick={() => setOpen(d)}>
            <Td><code className="font-mono text-xs">{d.event}</code></Td>
            <Td><code className="font-mono text-xs text-ink-muted">{d.url}</code></Td>
            <Td>{d.status === 'demo' ? <Badge>Demo — not sent</Badge> : <Badge tone={d.ok ? 'success' : 'danger'}>{d.ok ? `HTTP ${d.status}` : d.error ? 'Failed' : `HTTP ${d.status}`}</Badge>}</Td>
            <Td className="t-num">{d.durationMs} ms</Td>
            <Td>{ago(d.createdAt)}</Td>
          </Row>
        ))}
      </Table>
      {open && <Drawer open onClose={() => setOpen(null)} title={open.event}>
        {open.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[13px] text-red-800 dark:bg-red-500/10 dark:text-red-200">{open.error}</p>}
        <pre className="max-h-[60vh] overflow-auto rounded-lg bg-salt-50 p-3 font-mono text-xs dark:bg-denim-800">{(() => { try { return JSON.stringify(JSON.parse(open.payload), null, 2); } catch { return open.payload; } })()}</pre>
      </Drawer>}
    </>
  );
}

function Explorer() {
  const [key, setKey] = useState('');
  const [method, setMethod] = useState<'GET' | 'POST' | 'PATCH'>('GET');
  const [path, setPath] = useState('/products');
  const [body, setBody] = useState('');
  const [res, setRes] = useState<{ status: number; body: any; ms: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    let parsed: unknown = undefined;
    if (method !== 'GET' && body.trim()) { try { parsed = JSON.parse(body); } catch { toast.error('Body must be valid JSON'); return; } }
    setBusy(true); const t0 = performance.now();
    try { const r = await repo.apiRequest(method, path, key, parsed ?? (method === 'GET' ? undefined : {})); setRes({ ...r, ms: Math.round(performance.now() - t0) }); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-[13.5px] text-ink-muted">Try the API with one of your keys. {repo.mode === 'demo' ? 'In this demo the request runs through the same API handler inside your browser; on a deployed EWD it calls ' : 'Requests go to '}<code className="font-mono text-xs">{apiBase()}</code>.</p>
      <div><Label>API key</Label><Input type="password" placeholder="ewd_live_…" value={key} onChange={(e) => setKey(e.target.value)} data-testid="explorer-key" /></div>
      <div className="flex gap-2">
        <Select className="w-28" value={method} onChange={(e) => setMethod(e.target.value as any)}><option>GET</option><option>POST</option><option>PATCH</option></Select>
        <Input className="font-mono text-[13px]" value={path} onChange={(e) => setPath(e.target.value)} data-testid="explorer-path" />
        <Button loading={busy} icon={<Play className="h-4 w-4" />} onClick={send} data-testid="explorer-send">Send</Button>
      </div>
      <div className="flex flex-wrap gap-1.5">{API_ENDPOINTS.map((e) => <button key={e.method + e.path} className="h-7 rounded-md px-2 font-mono text-[11.5px] text-ink-muted ring-1 ring-inset ring-line hover:text-ink dark:ring-line-dark" onClick={() => { setMethod(e.method); setPath(e.path.replace(/\{[^}]+\}/, 'ID')); setBody(e.example ?? ''); }}>{e.method} {e.path}</button>)}</div>
      {method !== 'GET' && <div><Label>JSON body</Label><Textarea rows={4} className="font-mono text-xs" value={body} onChange={(e) => setBody(e.target.value)} /></div>}
      {res && <div data-testid="explorer-result"><div className="mb-1.5 flex items-center gap-2 text-[13px]"><Badge tone={res.status < 300 ? 'success' : 'danger'}>{res.status}</Badge><span className="text-ink-faint">{res.ms} ms</span></div><pre className="max-h-[420px] overflow-auto rounded-lg bg-denim-950 p-3 font-mono text-xs text-salt">{JSON.stringify(res.body, null, 2)}</pre></div>}
    </div>
  );
}

function Reference() {
  return (
    <div className="max-w-3xl space-y-6 text-[14px]">
      <section><h3 className="t-heading mb-2">Authentication</h3><p className="text-ink-muted">Send your key as a bearer token. Keys are scoped per site and per permission; requests are limited to 120 per minute per key.</p><pre className="mt-2 overflow-x-auto rounded-lg bg-denim-950 p-3 font-mono text-[12px] text-salt">{`curl ${apiBase()}/site -H "Authorization: Bearer ewd_live_…"`}</pre></section>
      <section><h3 className="t-heading mb-2">Endpoints</h3>
        <div className="overflow-hidden rounded-xl border border-line dark:border-line-dark">
          {API_ENDPOINTS.map((e) => <div key={e.method + e.path} className="grid grid-cols-[64px_1fr] gap-3 border-b border-line px-4 py-3 last:border-0 dark:border-line-dark sm:grid-cols-[64px_260px_1fr]"><span className={cn('font-mono text-xs font-semibold', e.method === 'GET' ? 'text-emerald-700' : e.method === 'POST' ? 'text-blue-700' : 'text-amber-700')}>{e.method}</span><code className="font-mono text-xs">{e.path}</code><span className="col-span-2 text-[13px] text-ink-muted sm:col-span-1">{e.description} <code className="font-mono text-[11px] text-ink-faint">{e.scope}</code></span></div>)}
        </div>
      </section>
      <section><h3 className="t-heading mb-2">Errors</h3><p className="text-ink-muted"><code className="font-mono text-xs">401</code> bad key · <code className="font-mono text-xs">403</code> missing scope or plan · <code className="font-mono text-xs">404</code> not found · <code className="font-mono text-xs">422</code> invalid input · <code className="font-mono text-xs">429</code> rate limited. Errors look like <code className="font-mono text-xs">{'{ "error": "…" }'}</code>.</p></section>
      <section><h3 className="t-heading mb-2 flex items-center gap-2"><WebhookIcon className="h-4 w-4" />Webhooks</h3><p className="mb-2 text-ink-muted">Every event has <code className="font-mono text-xs">id</code>, <code className="font-mono text-xs">type</code>, <code className="font-mono text-xs">created</code>, <code className="font-mono text-xs">site</code> and <code className="font-mono text-xs">data</code>. Respond with any 2xx within 8 seconds.</p><SignatureHelp /></section>
      <section><h3 className="t-heading mb-2">Headless sites</h3><p className="text-ink-muted">Use <code className="font-mono text-xs">read:content</code> keys from your server (e.g. Next.js, Astro) to render EWD pages, blog posts and CMS collections in your own front end, while editors keep using EWD.</p></section>
    </div>
  );
}
