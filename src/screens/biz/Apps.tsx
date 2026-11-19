'use client';
import { Check, ExternalLink, Lock, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { APPS, appDef, validateAppConfig, type AppCategory, type AppDef } from '@/core/apps';
import { biz } from '@/core/biz/defaults';
import type { InstalledApp, ModuleId } from '@/core/biz/types';
import { MODULES, moduleOn, planIncludes } from '@/core/modules';
import { PLANS } from '@/core/plans';
import { repo } from '@/data';
import { useNav } from '@/lib/nav';
import { useSession } from '@/ui/brand';
import { Badge, Button, Input, Label, Toggle, cn, confirmDialog, toast } from '@/ui/kit';
import { Drawer, SubTabs, useHub } from './ui';

const CATS: ('All' | AppCategory)[] = ['All', 'Analytics', 'Marketing', 'Communication', 'SEO', 'Automation', 'Payments'];
const planName = (id: string) => PLANS[id as keyof typeof PLANS]?.name ?? id;

export function AppsTab() {
  const [tab, setTab] = useState<'market' | 'installed' | 'modules'>('market');
  const { site } = useHub();
  const installed = Object.keys(biz(site).apps).filter((id) => appDef(id));
  return (
    <>
      <SubTabs value={tab} onChange={setTab} tabs={[['market', 'App marketplace'], ['installed', `Installed (${installed.length})`], ['modules', 'Features & modules']]} />
      {tab === 'market' && <Marketplace />}
      {tab === 'installed' && <Marketplace installedOnly />}
      {tab === 'modules' && <Modules />}
    </>
  );
}

function AppTile({ app }: { app: AppDef }) {
  return <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[12px] font-bold text-white" style={{ background: app.color }} aria-hidden>{app.initials}</span>;
}

function Marketplace({ installedOnly }: { installedOnly?: boolean }) {
  const { site } = useHub();
  const { user } = useSession();
  const plan = user?.plan ?? 'free';
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<(typeof CATS)[number]>('All');
  const [open, setOpen] = useState<AppDef | null>(null);
  const apps = biz(site).apps;
  const list = useMemo(() => APPS.filter((a) => (!installedOnly || apps[a.id]) && (cat === 'All' || a.category === cat) && (!q || `${a.name} ${a.vendor} ${a.description}`.toLowerCase().includes(q.toLowerCase()))), [q, cat, apps, installedOnly]);
  return (
    <>
      {!installedOnly && (
        <div className="mb-5 flex flex-wrap items-center gap-3">
          <div className="relative w-full max-w-xs"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" /><Input className="pl-9" placeholder="Search apps" aria-label="Search apps" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <div className="flex flex-wrap gap-1">{CATS.map((c) => <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={cn('h-8 rounded-md px-2.5 text-[13px] font-medium transition', cat === c ? 'bg-denim-900 text-white dark:bg-salt dark:text-denim-900' : 'text-ink-muted hover:bg-denim-900/[.05] hover:text-ink dark:text-denim-300')}>{c}</button>)}</div>
        </div>
      )}
      {!moduleOn(site, 'apps') && <p className="mb-4 rounded-lg border border-amber-500/25 bg-amber-50 px-4 py-3 text-[13px] text-amber-900 dark:bg-amber-400/10 dark:text-amber-100">The App marketplace module is switched off, so installed apps won’t load on your live site. Turn it on in Features & modules.</p>}
      {list.length === 0 && <p className="rounded-xl border border-dashed border-line-strong p-10 text-center text-sm text-ink-faint dark:border-line-dark-strong">{installedOnly ? 'No apps installed yet. Browse the marketplace to add analytics, chat and automations.' : 'No apps match your search.'}</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="app-grid">
        {list.map((a) => {
          const inst = apps[a.id];
          const locked = !planIncludes(plan, a.minPlan);
          return (
            <button key={a.id} data-app={a.id} onClick={() => setOpen(a)} className="group flex flex-col rounded-xl border border-line bg-white p-4 text-left transition hover:border-line-strong hover:shadow-soft dark:border-line-dark dark:bg-denim-900 dark:hover:border-line-dark-strong">
              <div className="flex items-start gap-3">
                <AppTile app={a} />
                <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><b className="truncate text-[14px]">{a.name}</b>{inst && <Badge tone={inst.enabled ? 'success' : 'neutral'}>{inst.enabled ? 'Installed' : 'Paused'}</Badge>}{a.kind === 'builtin' && <Badge>Built in</Badge>}</div><div className="text-xs text-ink-faint">{a.vendor} · {a.category}</div></div>
              </div>
              <p className="mt-3 line-clamp-2 flex-1 text-[13px] text-ink-muted dark:text-denim-200">{a.description}</p>
              <div className="mt-3 flex items-center justify-between text-xs"><span className="text-ink-faint">{a.price}</span>{locked && <span className="flex items-center gap-1 font-medium text-ink-soft"><Lock className="h-3 w-3" />{planName(a.minPlan)}</span>}</div>
            </button>
          );
        })}
      </div>
      {open && <AppDrawer app={open} installed={apps[open.id]} onClose={() => setOpen(null)} />}
    </>
  );
}

function AppDrawer({ app, installed, onClose }: { app: AppDef; installed?: InstalledApp; onClose: () => void }) {
  const { site, saveBiz } = useHub();
  const { user } = useSession();
  const nav = useNav();
  const plan = user?.plan ?? 'free';
  const locked = !planIncludes(plan, app.minPlan);
  const [config, setConfig] = useState<Record<string, string>>(installed?.config ?? {});
  const [busy, setBusy] = useState(false);
  const apps = biz(site).apps;
  const isHook = app.kind === 'webhook';

  const install = async () => {
    if (user?.isGuest) { toast.error('Create a free account to install apps.'); return; }
    const v = validateAppConfig(app, config);
    if (!v.ok) { toast.error(v.error); return; }
    setBusy(true);
    try {
      let stored = v.config;
      if (isHook) {
        // The endpoint URL is a secret: it lives in a private webhook record on the server, never in the site.
        const r = await repo.bizOp(site.id, 'save_webhook', { appId: app.id, url: v.config.url, id: installed?.config.webhookId });
        stored = { webhookId: r.id, endpoint: v.config.url.replace(/^(https:\/\/[^/]+\/).*(.{4})$/, '$1…$2') };
      }
      await saveBiz({ apps: { ...apps, [app.id]: { enabled: true, installedAt: installed?.installedAt ?? new Date().toISOString(), config: stored } } }, `${app.name} ${installed ? 'updated' : 'installed'}`);
      onClose();
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  const remove = async () => {
    if (!(await confirmDialog({ title: `Remove ${app.name}?`, body: 'It stops running on your site after you publish. You can reinstall it any time.', confirmLabel: 'Remove', danger: true }))) return;
    try {
      if (isHook && installed?.config.webhookId) await repo.bizOp(site.id, 'delete_webhook', { id: installed.config.webhookId }).catch(() => {});
      const next = { ...apps }; delete next[app.id];
      await saveBiz({ apps: next }, `${app.name} removed`);
      onClose();
    } catch (e: any) { toast.error(e.message); }
  };
  const toggle = async (v: boolean) => {
    if (!installed) return;
    if (isHook && installed.config.webhookId) await repo.bizOp(site.id, 'set_webhook_active', { id: installed.config.webhookId, active: v }).catch((e) => toast.error(e.message));
    await saveBiz({ apps: { ...apps, [app.id]: { ...installed, enabled: v } } }, v ? `${app.name} resumed` : `${app.name} paused`);
  };

  return (
    <Drawer open onClose={onClose} title={app.name} footer={app.kind === 'builtin' ? <Button onClick={onClose}>Done</Button> : <>
      {installed && <Button variant="ghost" className="mr-auto !text-red-600" icon={<Trash2 className="h-4 w-4" />} onClick={remove}>Remove</Button>}
      <Button variant="secondary" onClick={onClose}>Cancel</Button>
      {locked ? <Button onClick={() => nav.navigate('/dashboard/billing')}>Upgrade to {planName(app.minPlan)}</Button> : <Button loading={busy} onClick={install} data-testid="install-app">{installed ? 'Save' : 'Install'}</Button>}
    </>}>
      <div className="flex items-center gap-3"><AppTile app={app} /><div><div className="font-semibold">{app.name}</div><div className="text-xs text-ink-faint">by {app.vendor} · {app.price}</div></div></div>
      <p className="text-[14px] text-ink-soft dark:text-denim-100">{app.description}</p>
      <div className="rounded-lg border border-line p-3.5 dark:border-line-dark">
        <div className="mb-2 flex items-center gap-1.5 text-[13px] font-semibold"><ShieldCheck className="h-4 w-4 text-ink-faint" />Permissions</div>
        <ul className="space-y-1 text-[13px] text-ink-muted dark:text-denim-200">{app.permissions.map((p) => <li key={p} className="flex gap-2"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />{p}</li>)}</ul>
      </div>
      {locked && <p className="rounded-lg bg-salt-50 px-3 py-2.5 text-[13px] dark:bg-denim-800">{app.name} is included from the <b>{planName(app.minPlan)}</b> plan.</p>}
      {app.kind !== 'builtin' && !locked && app.fields.map((f) => (
        <div key={f.key}>
          <Label hint={f.optional ? 'optional' : undefined}>{f.label}</Label>
          <Input value={isHook && installed && f.key === 'url' && config.url === undefined ? '' : config[f.key] ?? ''} placeholder={isHook && installed ? `Saved: ${installed.config.endpoint ?? 'hidden'} — paste to replace` : f.placeholder} onChange={(e) => setConfig({ ...config, [f.key]: e.target.value })} data-testid={`app-field-${f.key}`} />
          <p className="mt-1 text-xs text-ink-faint">{f.help}</p>
        </div>
      ))}
      {installed && app.kind !== 'builtin' && <div className="flex items-center justify-between rounded-lg border border-line px-3 py-2.5 dark:border-line-dark"><div><Label>Active</Label><p className="text-xs text-ink-faint">Pause without losing settings.</p></div><Toggle checked={installed.enabled} onChange={toggle} /></div>}
      {app.kind === 'script' || app.kind === 'meta' ? <p className="text-xs text-ink-faint">Changes go live the next time you publish your site.</p> : isHook ? <p className="text-xs text-ink-faint">Events are delivered from EWD’s servers, signed, the moment they happen. See delivery logs in the Developers tab.</p> : null}
      <a href={app.docs} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink underline decoration-line-strong underline-offset-[3px] dark:text-white">Setup guide <ExternalLink className="h-3 w-3" /></a>
    </Drawer>
  );
}

function Modules() {
  const { site, saveBiz } = useHub();
  const { user } = useSession();
  const nav = useNav();
  const plan = user?.plan ?? 'free';
  const mods = biz(site).modules;
  const set = (id: ModuleId, v: boolean) => saveBiz({ modules: { ...mods, [id]: v } }, `${MODULES.find((m) => m.id === id)!.name} ${v ? 'on' : 'off'}`);
  const groups = ['Sell', 'Engage', 'Build', 'Grow'] as const;
  return (
    <div className="space-y-8" data-testid="modules">
      <p className="max-w-2xl text-[13.5px] text-ink-muted">Switch on only what this site needs — your dashboard and live site stay simple. Turning a feature off hides it; your data is kept.</p>
      {groups.map((g) => (
        <section key={g}>
          <h3 className="t-label mb-3">{g}</h3>
          <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white dark:divide-line-dark dark:border-line-dark dark:bg-denim-900">
            {MODULES.filter((m) => m.group === g).map((m) => {
              const ok = planIncludes(plan, m.minPlan);
              const on = moduleOn(site, m.id);
              return (
                <div key={m.id} className="flex items-center gap-4 px-4 py-3.5" data-module={m.id}>
                  <div className="min-w-0 flex-1"><div className="flex items-center gap-2 text-[14px] font-medium">{m.name}{!ok && <Badge><Lock className="mr-0.5 h-3 w-3" />{planName(m.minPlan)}</Badge>}</div><p className="text-[13px] text-ink-muted dark:text-denim-300">{m.description}</p></div>
                  {ok ? <Toggle checked={on} onChange={(v) => set(m.id, v)} label={m.name} /> : <Button size="xs" variant="secondary" onClick={() => nav.navigate('/dashboard/billing')}>Upgrade</Button>}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
