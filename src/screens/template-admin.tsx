'use client';
import { Copy, Crown, Download, Eye, EyeOff, LayoutTemplate, Paintbrush, Pencil, Plus, RotateCcw, Search, ShieldAlert, Star, Trash2, Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { builtinTemplate, instantiateTemplate, siteToTemplate, TEMPLATE_CATEGORIES, TEMPLATE_FEATURES, TEMPLATE_STYLES, type TemplateDef, type TemplateFeature, type TemplateStyle, type TemplateSummary } from '@/core/templates';
import { validateTemplate } from '@/core/templates/validate';
import type { Site } from '@/core/types';
import { repo } from '@/data';
import { useNav } from '@/lib/nav';
import { useSession } from '@/ui/brand';
import { Badge, Button, Card, Input, Label, Modal, Select, Spinner, Textarea, Toggle, cn, confirmDialog, toast } from '@/ui/kit';
import { DashboardLayout } from './dashboard-layout';
import { Clickable, TemplatePreview, TemplateThumb, templateSite, useTemplateLibrary } from './templates';

export function TemplateAdminScreen() {
  return (
    <DashboardLayout title="Template manager" accountOnly={{ title: 'Administrator access required', body: 'Sign in with an administrator account to manage the template library.' }}>
      <Admin />
    </DashboardLayout>
  );
}

type Filter = 'all' | 'published' | 'draft' | 'custom' | 'premium';

/** Opens a template as an editable working site so its design can be changed in the visual editor. */
export async function openTemplateInEditor(t: TemplateDef, nav: ReturnType<typeof useNav>) {
  const owner = useSession.getState().user!;
  const site: Site = instantiateTemplate(t, { ownerId: owner.id });
  site.settings.templateDraftOf = t.id;
  site.description = `Working copy of the “${t.name}” template`;
  const created = await repo.createSite(site);
  nav.navigate(`/editor/${created.id}`);
}

/** Save the current design of a working site back into its template (keeps the template's details). */
export async function saveSiteAsTemplate(site: Site, meta: Partial<TemplateDef> & Pick<TemplateDef, 'id' | 'name' | 'category'>) {
  const existing = await repo.getTemplate(meta.id, { includeDrafts: true });
  const keep = existing ? { ...existing, pages: undefined, products: undefined, posts: undefined, business: undefined, theme: undefined, globalStyles: undefined } : {};
  const t = siteToTemplate(site, { ...(keep as any), ...meta, defaultName: site.name });
  return repo.saveTemplate(t);
}

function Admin() {
  const user = useSession((s) => s.user);
  const nav = useNav();
  const { list, load } = useTemplateLibrary();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [cat, setCat] = useState('All');
  const [editing, setEditing] = useState<TemplateDef | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [json, setJson] = useState<{ mode: 'export' | 'import'; text: string } | null>(null);
  const [fromSite, setFromSite] = useState(false);
  const reload = () => load(true, true);
  useEffect(() => { if (user?.isAdmin) load(true, true); }, [user?.isAdmin, load]);

  const rows = useMemo(() => (list ?? []).filter((t) => {
    if (cat !== 'All' && t.category !== cat) return false;
    if (filter === 'published' && t.status !== 'published') return false;
    if (filter === 'draft' && t.status !== 'draft') return false;
    if (filter === 'custom' && t.source !== 'custom') return false;
    if (filter === 'premium' && !t.premium) return false;
    const s = q.trim().toLowerCase();
    return !s || `${t.name} ${t.id} ${t.tagline} ${t.category}`.toLowerCase().includes(s);
  }), [list, q, filter, cat]);

  if (!user?.isAdmin) {
    return <Card className="mx-auto mt-6 max-w-xl p-8 text-center"><ShieldAlert className="mx-auto h-8 w-8 text-ink-faint" /><h2 className="mt-3 text-xl font-semibold">Administrators only</h2><p className="mt-2 text-sm text-ink-muted">The template manager is available to EWD administrators. In production, set <code>is_admin</code> on a profile (see the setup guide). In the demo, the demo account is an administrator.</p></Card>;
  }

  const edit = async (id: string) => { const t = await repo.getTemplate(id, { includeDrafts: true }); if (t) setEditing(structuredClone(t)); };
  const act = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); toast.success(ok); await reload(); } catch (e: any) { toast.error(e.message); } };
  const duplicate = async (s: TemplateSummary) => {
    const t = await repo.getTemplate(s.id, { includeDrafts: true }); if (!t) return;
    let id = `${s.id}-copy`, n = 2; while ((list ?? []).some((x) => x.id === id)) id = `${s.id}-copy-${n++}`;
    await act(() => repo.saveTemplate({ ...structuredClone(t), id, name: `${t.name} (copy)`, source: 'custom', status: 'draft', featured: false, popularity: 0, addedAt: new Date().toISOString() }), 'Duplicated as a draft.');
  };
  const exportJson = async (id: string) => { const t = await repo.getTemplate(id, { includeDrafts: true }); if (t) setJson({ mode: 'export', text: JSON.stringify(t, null, 2) }); };
  const counts = { total: list?.length ?? 0, published: list?.filter((t) => t.status === 'published').length ?? 0, custom: list?.filter((t) => t.source === 'custom').length ?? 0, premium: list?.filter((t) => t.premium).length ?? 0 };

  return (
    <div data-testid="template-admin">
      <div className="mb-6 grid gap-3 sm:grid-cols-4">
        {[['Templates', counts.total], ['Published', counts.published], ['Custom', counts.custom], ['Premium', counts.premium]].map(([l, v]) => <Card key={l} className="p-4"><div className="text-xs text-ink-faint">{l}</div><div className="mt-1 text-2xl font-semibold">{v}</div></Card>)}
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" /><Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or ID" aria-label="Search templates" /></div>
        <Select className="!w-auto" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">{['All', ...TEMPLATE_CATEGORIES].map((c) => <option key={c}>{c}</option>)}</Select>
        <Select className="!w-auto" value={filter} onChange={(e) => setFilter(e.target.value as Filter)} aria-label="Status"><option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft / hidden</option><option value="custom">Custom only</option><option value="premium">Premium</option></Select>
        <Button variant="secondary" icon={<Upload className="h-4 w-4" />} onClick={() => setJson({ mode: 'import', text: '' })}>Import JSON</Button>
        <Button icon={<Plus className="h-4 w-4" />} onClick={() => setFromSite(true)}>New from a site</Button>
      </div>
      {!list ? <div className="flex justify-center py-16"><Spinner /></div> : (
        <Card className="divide-y divide-line overflow-hidden dark:divide-line-dark">
          {rows.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center gap-4 p-3" data-testid="admin-row" data-template={t.id}>
              <Clickable onClick={() => setPreview(t.id)} label={`Preview ${t.name}`} className="!w-28 shrink-0 overflow-hidden rounded-lg ring-1 ring-line dark:ring-line-dark"><TemplateThumb id={t.id} ratio={0.62} /></Clickable>
              <div className="min-w-[180px] flex-1">
                <div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{t.name}</span><code className="text-[11px] text-ink-faint">{t.id}</code>
                  {t.premium && <Badge tone="accent"><Crown className="h-3 w-3" />Premium</Badge>}{t.featured && <Badge tone="navy"><Star className="h-3 w-3" />Featured</Badge>}
                  <Badge tone={t.status === 'published' ? 'success' : 'neutral'}>{t.status === 'published' ? 'Published' : 'Draft / hidden'}</Badge>
                  <Badge>{t.source === 'custom' ? 'Custom' : 'Built-in'}</Badge>
                </div>
                <div className="mt-0.5 text-xs text-ink-faint">{t.category} · {t.pageTitles.length} pages · v{t.version} · popularity {t.popularity}</div>
              </div>
              <div className="flex flex-wrap gap-1">
                <Button size="xs" variant="secondary" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => edit(t.id)}>Details</Button>
                <Button size="xs" variant="secondary" icon={<Paintbrush className="h-3.5 w-3.5" />} onClick={async () => { const d = await repo.getTemplate(t.id, { includeDrafts: true }); if (d) openTemplateInEditor(d, nav).catch((e) => toast.error(e.message)); }}>Edit design</Button>
                <Button size="xs" variant="ghost" icon={<Copy className="h-3.5 w-3.5" />} onClick={() => duplicate(t)} aria-label="Duplicate" />
                <Button size="xs" variant="ghost" icon={<Download className="h-3.5 w-3.5" />} onClick={() => exportJson(t.id)} aria-label="Export JSON" />
                {t.status === 'published'
                  ? <Button size="xs" variant="ghost" icon={t.source === 'custom' ? <Trash2 className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />} aria-label={t.source === 'custom' ? 'Delete' : 'Hide'} onClick={async () => { if (await confirmDialog({ title: t.source === 'custom' ? `Delete “${t.name}”?` : `Hide “${t.name}”?`, body: t.source === 'custom' ? 'It will be removed from the library. Sites already built from it are not affected.' : 'Built-in templates are hidden, not deleted — you can restore it any time. Existing sites are not affected.', confirmLabel: t.source === 'custom' ? 'Delete' : 'Hide', danger: true })) act(() => repo.deleteTemplate(t.id), t.source === 'custom' ? 'Template deleted.' : 'Template hidden.'); }} />
                  : <Button size="xs" variant="ghost" icon={builtinTemplate(t.id) ? <RotateCcw className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} aria-label="Restore" onClick={() => builtinTemplate(t.id) ? act(() => repo.restoreTemplate(t.id), 'Restored.') : edit(t.id)} />}
              </div>
            </div>
          ))}
          {!rows.length && <p className="p-10 text-center text-sm text-ink-faint">No templates match.</p>}
        </Card>
      )}
      <p className="mt-4 text-xs text-ink-faint">Templates are stored as data — adding, editing, publishing or removing them never requires a code change or redeploy. Built-in templates can be edited (your version overrides the original) or hidden; “Restore” returns a built-in to its original version.</p>

      {editing && <DetailsModal t={editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await reload(); }} />}
      {preview && <TemplatePreview id={preview} onClose={() => setPreview(null)} onUse={() => nav.navigate(`/new/${preview}`)} onAI={() => nav.navigate(`/new/${preview}`)} />}
      {fromSite && <FromSiteModal onClose={() => setFromSite(false)} onCreated={async (t) => { setFromSite(false); await reload(); setEditing(t); }} existing={(list ?? []).map((t) => t.id)} />}
      {json && (
        <Modal open onClose={() => setJson(null)} wide title={json.mode === 'export' ? 'Template JSON' : 'Import a template'} description={json.mode === 'export' ? 'Copy this to back up a template or move it between environments.' : 'Paste a template JSON (for example one exported from another environment). It is imported as a draft.'}
          footer={json.mode === 'export'
            ? <Button onClick={async () => { try { await navigator.clipboard.writeText(json.text); toast.success('Copied to clipboard.'); } catch { toast.error('Copy failed — select the text and copy manually.'); } }}>Copy JSON</Button>
            : <Button onClick={async () => {
              try {
                const t = JSON.parse(json.text) as TemplateDef;
                if (!t.id || !t.pages) throw new Error('This doesn’t look like a template (missing id or pages).');
                await repo.saveTemplate({ ...t, status: 'draft', source: builtinTemplate(t.id) ? 'builtin' : 'custom' });
                toast.success(`Imported “${t.name}” as a draft.`); setJson(null); reload();
              } catch (e: any) { toast.error(e.message); }
            }}>Import as draft</Button>}>
          <Textarea rows={16} className="font-mono text-xs" value={json.text} onChange={(e) => setJson({ ...json, text: e.target.value })} readOnly={json.mode === 'export'} aria-label="Template JSON" />
        </Modal>
      )}
    </div>
  );
}

const csv = (a: string[]) => a.join(', ');
const uncsv = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

function DetailsModal({ t: initial, onClose, onSaved }: { t: TemplateDef; onClose: () => void; onSaved: () => void }) {
  const [t, setT] = useState(initial);
  const [busy, setBusy] = useState(false);
  const set = (p: Partial<TemplateDef>) => setT((x) => ({ ...x, ...p }));
  const issues = validateTemplate(t);
  const errors = issues.filter((i) => i.level === 'error');
  const save = async (status?: TemplateDef['status']) => {
    setBusy(true);
    try { await repo.saveTemplate({ ...t, status: status ?? t.status }); templateSite(t.id, true); toast.success(status === 'published' ? 'Published to the library.' : 'Saved.'); onSaved(); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  const chips = <K extends string>(all: readonly K[], value: K[], onChange: (v: K[]) => void, label: (k: K) => string = (k) => k) => (
    <div className="flex flex-wrap gap-1.5">{all.map((k) => <button type="button" key={k} onClick={() => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k])} className={cn('rounded-mdll px-2.5 py-1 text-xs', value.includes(k) ? 'bg-denim text-white dark:bg-salt dark:text-denim' : 'bg-salt text-ink-soft dark:bg-denim-800 dark:text-denim-100')}>{label(k)}</button>)}</div>
  );
  return (
    <Modal open onClose={onClose} wide title={`Template details — ${initial.name}`} description={`ID: ${t.id} · version ${t.version} · ${t.source === 'custom' ? 'custom template' : 'built-in template'}`}
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button variant="secondary" loading={busy} onClick={() => save('draft')}>Save as draft</Button><Button loading={busy} disabled={!!errors.length} onClick={() => save('published')}>{t.status === 'published' ? 'Save & keep published' : 'Publish'}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2" data-testid="template-details">
        <div><Label htmlFor="td-name">Name</Label><Input id="td-name" value={t.name} onChange={(e) => set({ name: e.target.value })} /></div>
        <div><Label htmlFor="td-tag">Tagline</Label><Input id="td-tag" value={t.tagline} onChange={(e) => set({ tagline: e.target.value })} /></div>
        <div className="sm:col-span-2"><Label htmlFor="td-desc">Description</Label><Textarea id="td-desc" rows={2} value={t.description} onChange={(e) => set({ description: e.target.value })} /></div>
        <div><Label>Category</Label><Select value={t.category} onChange={(e) => set({ category: e.target.value as TemplateDef['category'] })}>{TEMPLATE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></div>
        <div><Label htmlFor="td-def">Sample business name</Label><Input id="td-def" value={t.defaultName} onChange={(e) => set({ defaultName: e.target.value })} /></div>
        <div><Label hint="comma separated">Industries</Label><Input value={csv(t.industries)} onChange={(e) => set({ industries: uncsv(e.target.value) })} /></div>
        <div><Label hint="search & AI matching">Keywords</Label><Input value={csv(t.keywords)} onChange={(e) => set({ keywords: uncsv(e.target.value) })} /></div>
        <div className="sm:col-span-2"><Label>Styles</Label>{chips(TEMPLATE_STYLES, t.styles, (styles) => set({ styles: styles as TemplateStyle[] }))}</div>
        <div className="sm:col-span-2"><Label>Supported features</Label>{chips(Object.keys(TEMPLATE_FEATURES) as TemplateFeature[], t.features, (features) => set({ features }), (k) => TEMPLATE_FEATURES[k])}</div>
        <div className="flex items-center justify-between rounded-xl bg-salt p-3 dark:bg-denim-800"><div><div className="text-sm font-medium">Premium</div><div className="text-xs text-ink-faint">Publishing needs a paid plan</div></div><Toggle checked={t.premium} onChange={(premium) => set({ premium })} label="Premium" /></div>
        <div className="flex items-center justify-between rounded-xl bg-salt p-3 dark:bg-denim-800"><div><div className="text-sm font-medium">Featured</div><div className="text-xs text-ink-faint">Shown in the Featured row</div></div><Toggle checked={t.featured} onChange={(featured) => set({ featured })} label="Featured" /></div>
        <div className="sm:col-span-2"><Label>Pages</Label><div className="flex flex-wrap gap-1.5 text-xs">{t.pages.map((p) => <span key={p.path} className="rounded-md bg-salt px-2 py-1 dark:bg-denim-800">{p.title} <span className="text-ink-faint">{p.path}</span> · {p.blocks.length} sections</span>)}</div><p className="mt-1 text-[11px] text-ink-faint">Use “Edit design” to change pages and sections in the visual editor, then “Save as template”.</p></div>
      </div>
      {issues.length > 0 && <div className="mt-4 space-y-1 rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">{issues.slice(0, 8).map((i, k) => <div key={k}><b>{i.level === 'error' ? 'Must fix' : 'Note'}:</b> {i.message}</div>)}</div>}
    </Modal>
  );
}

function FromSiteModal({ onClose, onCreated, existing }: { onClose: () => void; onCreated: (t: TemplateDef) => void; existing: string[] }) {
  const [sites, setSites] = useState<Site[] | null>(null);
  const [siteId, setSiteId] = useState('');
  const [name, setName] = useState('');
  const [id, setId] = useState('');
  const [category, setCategory] = useState<TemplateDef['category']>(TEMPLATE_CATEGORIES[0]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { repo.listSites().then((l) => { setSites(l); if (l[0]) { setSiteId(l[0].id); setName(l[0].name); setId(l[0].slug.slice(0, 40)); } }); }, []);
  const taken = existing.includes(id);
  const create = async () => {
    const site = sites?.find((s) => s.id === siteId); if (!site) return;
    setBusy(true);
    try { const t = await repo.saveTemplate(siteToTemplate(site, { id, name, category, status: 'draft', source: 'custom' })); toast.success('Template created as a draft — add details and publish.'); onCreated(t); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <Modal open onClose={onClose} title="New template from a site" description="Turn any website you’ve built into a reusable template. Its name is replaced with each user’s business name."
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button loading={busy} disabled={!siteId || !name || !/^[a-z0-9-]{2,48}$/.test(id) || taken} onClick={create} icon={<LayoutTemplate className="h-4 w-4" />}>Create draft</Button></>}>
      {!sites ? <Spinner /> : !sites.length ? <p className="text-sm text-ink-muted">You don’t have any sites yet. Build one first, then turn it into a template.</p> : (
        <div className="space-y-3">
          <div><Label>Website</Label><Select value={siteId} onChange={(e) => { const s = sites.find((x) => x.id === e.target.value); setSiteId(e.target.value); if (s) { setName(s.name); setId(s.slug.slice(0, 40)); } }}>{sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</Select></div>
          <div><Label>Template name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><Label hint="lowercase, numbers, hyphens">Template ID</Label><Input value={id} onChange={(e) => setId(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))} />{taken && <p className="mt-1 text-xs text-red-600">That ID is already used.</p>}</div>
          <div><Label>Category</Label><Select value={category} onChange={(e) => setCategory(e.target.value as TemplateDef['category'])}>{TEMPLATE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</Select></div>
        </div>
      )}
    </Modal>
  );
}
