'use client';
import { BarChart3, BookOpen, ChevronDown, Send, BotMessageSquare, Blocks, CalendarDays, ChefHat, Code2, ExternalLink, FileStack, Globe2, Inbox, Megaphone, Pencil, Rocket, Search, ShoppingBag, Ticket, Trash2, Users, Eye, Download, Lightbulb, Upload, Archive } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { localNow } from '@/core/biz/slots';
import type { Booking, Contact, Order } from '@/core/biz/types';
import type { AnalyticsSummary, FormSubmission, Site } from '@/core/types';
import { repo } from '@/data';
import { MediaPicker } from '@/editor/MediaPicker';
import { usePicker } from '@/editor/Inspector';
import { useNav } from '@/lib/nav';
import { openLiveSite } from '@/lib/live-site';
import { Badge, Button, Card, Empty, Spinner, cn, confirmDialog, toast } from '@/ui/kit';
import { DashboardLayout } from '../dashboard-layout';
import { Chart, DomainCard, SubmissionTable, siteHost } from '../dashboard';
import { BookingsTab } from './Bookings';
import { ContentTab, EventsTab, LearningTab } from './Content';
import { CrmTab } from './Crm';
import { MarketingTab } from './Marketing';
import { OrdersTab } from './Orders';
import { StoreTab } from './Store';
import { AppsTab } from './Apps';
import { DevelopersTab } from './Developers';
import { KitchenTab } from './Kitchen';
import { LanguagesTab } from './Languages';
import { SeoTab } from './Seo';
import { PayLinksTab } from './PayLinks';
import { AiChatTab } from './AiChat';
import { moduleOn } from '@/core/modules';
import type { ModuleId } from '@/core/biz/types';
import { Bars, Hub, Stat, StatusBadge, ago, downloadCsv, useHub, useHubState, useRecords } from './ui';
import { insights } from '@/core/analytics';
import { backupJson, siteFromBackup } from '@/core/backup';
import { useSession } from '@/ui/brand';
import { saveFile } from '@/lib/download';

export const HUB_TABS: { id: string; label: string; icon: typeof BarChart3; module?: ModuleId }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'orders', label: 'Orders', icon: Inbox },
  { id: 'paylinks', label: 'Pay links', icon: Send },
  { id: 'aichat', label: 'AI chat', icon: BotMessageSquare },
  { id: 'kitchen', label: 'Kitchen', icon: ChefHat, module: 'restaurant' },
  { id: 'store', label: 'Store', icon: ShoppingBag, module: 'store' },
  { id: 'bookings', label: 'Bookings', icon: CalendarDays, module: 'bookings' },
  { id: 'crm', label: 'Customers & CRM', icon: Users, module: 'crm' },
  { id: 'marketing', label: 'Marketing', icon: Megaphone, module: 'marketing' },
  { id: 'events', label: 'Events', icon: Ticket, module: 'events' },
  { id: 'content', label: 'Content', icon: FileStack, module: 'content' },
  { id: 'learning', label: 'Courses & members', icon: BookOpen, module: 'learning' },
  { id: 'seo', label: 'SEO', icon: Search, module: 'seo' },
  { id: 'languages', label: 'Languages', icon: Globe2, module: 'multilingual' },
  { id: 'apps', label: 'Apps', icon: Blocks },
  { id: 'developers', label: 'Developers', icon: Code2, module: 'developers' },
];

export function BusinessHubScreen({ siteId, tab = 'overview' }: { siteId: string; tab?: string }) {
  const nav = useNav();
  const [site, setSite] = useState<Site | null | undefined>(undefined);
  useEffect(() => { repo.getSite(siteId).then(setSite).catch((e) => { toast.error(e.message); setSite(null); }); }, [siteId]);
  if (site === undefined) return <DashboardLayout><div className="flex justify-center py-20"><Spinner /></div></DashboardLayout>;
  if (site === null) return <DashboardLayout><Empty icon={<BarChart3 className="h-5 w-5" />} title="Site not found" body="It may have been deleted, or you don’t have access." action={<Button onClick={() => nav.navigate('/dashboard')}>Back to websites</Button>} /></DashboardLayout>;
  return <HubShell initial={site} tab={tab} />;
}

function HubShell({ initial, tab }: { initial: Site; tab: string }) {
  const nav = useNav();
  const hub = useHubState(initial);
  const site = hub.site;
  const picker = usePicker();
  const [publishing, setPublishing] = useState(false);
  // Run due automation steps, cart recovery & reminders when the hub opens (cron does this in production too).
  useEffect(() => { repo.bizOp(site.id, 'process_due').catch(() => {}); }, [site.id]);
  const go = (t: string) => nav.navigate(`/dashboard/sites/${site.id}${t === 'overview' ? '' : '/' + t}`);
  const publish = async () => { setPublishing(true); try { hub.setSite(await repo.publishSite(site)); toast.success('Live site updated'); } catch (e: any) { toast.error(e.message); } finally { setPublishing(false); } };
  const tabs = HUB_TABS.filter((t) => !t.module || moduleOn(site, t.module) || t.id === tab);
  const T = ({ overview: Overview, orders: OrdersTab, paylinks: PayLinksTab, aichat: AiChatTab, kitchen: KitchenTab, store: StoreTab, bookings: BookingsTab, crm: CrmTab, marketing: MarketingTab, events: EventsTab, content: ContentTab, learning: LearningTab, seo: SeoTab, languages: LanguagesTab, apps: AppsTab, developers: DevelopersTab } as Record<string, () => React.JSX.Element>)[tab] ?? Overview;
  return (
    <Hub.Provider value={hub}>
      <DashboardLayout title={site.name} actions={<>{site.status === 'published' && <Button size="sm" variant="secondary" onClick={() => openLiveSite(nav, siteHost(site), site.slug)} icon={<ExternalLink className="h-4 w-4" />}>View live</Button>}<Button size="sm" onClick={() => nav.navigate(`/editor/${site.id}`)} icon={<Pencil className="h-4 w-4" />}>Edit site</Button></>}>
        <HubTabs tabs={tabs} tab={tab} go={go} />
        {hub.dirtyLive && (
          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-amber-500/25 bg-amber-50 px-4 py-3 text-[13.5px] text-amber-900 dark:bg-amber-400/10 dark:text-amber-100">
            <Rocket className="h-4 w-4" /><span className="flex-1">You changed catalogue, booking, event or content settings. Publish to update your live site.</span>
            <Button size="sm" loading={publishing} onClick={publish}>Publish changes</Button>
          </div>
        )}
        <T />
        <MediaPicker open={!!picker.req} accept={picker.req?.accept} onClose={picker.close} onSelect={(url) => picker.req?.cb(url)} />
      </DashboardLayout>
    </Hub.Provider>
  );
}

const PRIMARY = ['overview', 'orders', 'bookings', 'store', 'crm', 'marketing'];

/** Main sections as tabs; the rest sit in a More menu so the row never runs off the screen. Floats as a glass strip. */
function HubTabs({ tabs, tab, go }: { tabs: typeof HUB_TABS; tab: string; go: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', f); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', k); };
  }, [open]);
  const current = HUB_TABS.some((x) => x.id === tab) ? tab : 'overview';
  const main = PRIMARY.map((id) => tabs.find((t) => t.id === id)).filter(Boolean).slice(0, 5) as typeof HUB_TABS;
  const more = tabs.filter((t) => !main.includes(t));
  const moreOn = more.find((t) => t.id === current);
  const tabCls = (on: boolean) => cn('relative flex h-11 shrink-0 items-center gap-2 text-[13.5px] font-medium transition-colors', on ? 'text-ink after:absolute after:inset-x-0 after:bottom-[7px] after:h-[1.5px] after:rounded-full after:bg-ink' : 'text-ink-muted hover:text-ink');
  return (
    <div className="lg-glass sticky top-[64px] z-20 -mx-3 mb-8 flex items-center gap-5 rounded-[14px] px-4 sm:-mx-4 sm:gap-6 sm:px-5" role="tablist">
      <div className="flex min-w-0 items-center gap-5 overflow-x-auto [scrollbar-width:none] sm:gap-6">
        {main.map(({ id, label }) => <button key={id} role="tab" aria-selected={current === id} onClick={() => go(id)} className={tabCls(current === id)}>{label}</button>)}
      </div>
      {more.length > 0 && (
        <div ref={ref} className="relative shrink-0">
          <button type="button" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)} className={tabCls(!!moreOn)} data-testid="hub-more">{moreOn ? moreOn.label : 'More'}<ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} /></button>
          <div className={cn('lg-glass-strong absolute right-0 top-[calc(100%+4px)] z-30 w-60 rounded-[14px] !bg-white/90 p-1.5', !open && 'hidden')}>
            {more.map(({ id, label, icon: I }) => (
              <button key={id} role="tab" aria-selected={current === id} onClick={() => { setOpen(false); go(id); }} className={cn('flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-[13.5px] transition-colors', current === id ? 'lg-nav-on font-medium text-ink' : 'text-ink-soft hover:bg-white/70 hover:text-ink')}><I className="h-4 w-4 text-ink-faint" strokeWidth={1.75} />{label}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Overview() {
  const { site, setSite, fmt } = useHub();
  const nav = useNav();
  const [stats, setStats] = useState<AnalyticsSummary | null>(null);
  const [subs, setSubs] = useState<FormSubmission[]>([]);
  const orders = useRecords<Order>('order');
  const bookings = useRecords<Booking>('booking');
  const contacts = useRecords<Contact>('contact');
  const load = useCallback(() => { repo.getAnalytics(site.id).then(setStats).catch(() => {}); repo.listSubmissions(site.id).then(setSubs).catch(() => {}); }, [site.id]);
  useEffect(() => { load(); }, [load]);
  const since = Date.now() - 30 * 864e5;
  const paid = (orders.items ?? []).filter((o) => ['paid', 'fulfilled'].includes(o.data.status));
  const revenue30 = paid.filter((o) => new Date(o.createdAt).getTime() > since).reduce((n, o) => n + o.data.total, 0);
  const upcoming = (bookings.items ?? []).filter((b) => b.data.start >= localNow() && b.data.status !== 'cancelled').sort((a, b) => a.data.start.localeCompare(b.data.start));
  const newContacts = (contacts.items ?? []).filter((c) => new Date(c.createdAt).getTime() > since).length;
  const prevSince = Date.now() - 60 * 864e5;
  const revenuePrev30 = paid.filter((o) => { const t = new Date(o.createdAt).getTime(); return t > prevSince && t <= since; }).reduce((n, o) => n + o.data.total, 0);
  const bookings30 = (bookings.items ?? []).filter((b) => new Date(b.createdAt).getTime() > since && b.data.status !== 'cancelled').length;
  const orders30 = paid.filter((o) => new Date(o.createdAt).getTime() > since).length;
  const tips = stats ? insights(stats, { revenue30, revenuePrev30, orders30, bookings30, contacts30: newContacts, fmt }) : [];
  const exportReport = () => {
    if (!stats) return;
    const byDay = (stats.daily ?? stats.series.map((x) => ({ ...x, visitors: 0 })));
    downloadCsv(`${site.slug}-report-${new Date().toISOString().slice(0, 10)}.csv`, ['Date', 'Page views', 'Visitors', 'Paid orders', 'Revenue', 'Bookings', 'New contacts'],
      byDay.map((d) => [d.date, d.views, d.visitors, paid.filter((o) => o.createdAt.startsWith(d.date)).length, paid.filter((o) => o.createdAt.startsWith(d.date)).reduce((n, o) => n + o.data.total, 0), (bookings.items ?? []).filter((b) => b.createdAt.startsWith(d.date)).length, (contacts.items ?? []).filter((c) => c.createdAt.startsWith(d.date)).length]));
  };
  const daily = Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10); return { label: d.slice(5), value: paid.filter((o) => o.createdAt.startsWith(d)).reduce((n, o) => n + o.data.total, 0) }; });
  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm">
        <Badge tone={site.status === 'published' ? 'success' : 'neutral'}>{site.status === 'published' ? `Live since ${new Date(site.publishedAt!).toLocaleDateString()}` : 'Draft — not published'}</Badge>
        <span className="text-ink-muted">{siteHost(site)}</span>
        <Button size="sm" variant="secondary" className="ml-auto" icon={<Download className="h-4 w-4" />} onClick={exportReport} disabled={!stats} data-testid="export-report">Export report</Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Revenue · 30 days" value={fmt(revenue30)} sub={`${paid.length} paid orders all time`} icon={<ShoppingBag className="h-4 w-4 text-ink-faint" />} />
        <Stat label="Upcoming bookings" value={upcoming.length} sub={upcoming[0] ? `Next: ${upcoming[0].data.serviceName}` : 'None scheduled'} icon={<CalendarDays className="h-4 w-4 text-ink-faint" />} />
        <Stat label="New contacts · 30 days" value={newContacts} sub={`${contacts.items?.length ?? 0} in CRM`} icon={<Users className="h-4 w-4 text-ink-faint" />} />
        <Stat label="Page views · 30 days" value={stats?.views?.toLocaleString() ?? '—'} sub={`${stats?.visitors ?? 0} visitors`} icon={<Eye className="h-4 w-4 text-ink-faint" />} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card className="p-6"><h3 className="mb-4 font-semibold">Traffic · 30 days</h3>{stats ? (stats.views ? <Chart data={stats.series} /> : <p className="py-12 text-center text-sm text-ink-faint">{site.status === 'published' ? 'No visits yet — share your link!' : 'Publish your site to start collecting analytics.'}</p>) : <Spinner />}</Card>
        <Card className="p-6"><h3 className="mb-4 font-semibold">Top pages</h3>{stats?.topPages.length ? <ul className="space-y-3">{stats.topPages.map((p) => <li key={p.path}><div className="flex justify-between text-sm"><span className="truncate">{p.path}</span><b>{p.views}</b></div><div className="mt-1.5 h-1"><div className="h-full rounded-full bg-ink/20" style={{ width: `${(p.views / stats.topPages[0].views) * 100}%` }} /></div></li>)}</ul> : <p className="text-sm text-ink-faint">No data yet.</p>}</Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-6"><h3 className="mb-4 font-semibold">Traffic sources</h3>{stats?.sources?.length ? <BarList items={stats.sources} /> : <p className="text-sm text-ink-faint">Appears once visitors arrive.</p>}</Card>
        <Card className="p-6"><h3 className="mb-4 font-semibold">Devices</h3>{stats?.devices?.length ? <BarList items={stats.devices.map((d) => ({ ...d, name: d.name[0].toUpperCase() + d.name.slice(1) }))} /> : <p className="text-sm text-ink-faint">No data yet.</p>}{stats?.pagesPerVisitor ? <p className="mt-4 text-xs text-ink-faint">{stats.pagesPerVisitor} pages per visitor</p> : null}</Card>
        <Card className="p-6" data-testid="insights"><h3 className="mb-4 flex items-center gap-2 font-semibold"><Lightbulb className="h-4 w-4 text-ink-faint" />Insights</h3><ul className="space-y-3">{tips.map((t, i) => <li key={i} className="flex gap-2.5 text-[13.5px] leading-snug"><span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', t.tone === 'good' ? 'bg-emerald-500' : t.tone === 'watch' ? 'bg-amber-500' : 'bg-denim-400')} />{t.text}</li>)}</ul></Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6"><div className="mb-4 flex justify-between"><h3 className="font-semibold">Sales · 14 days</h3><button className="text-sm font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white" onClick={() => nav.navigate(`/dashboard/sites/${site.id}/orders`)}>Orders →</button></div><Bars data={daily} format={fmt} height={120} /></Card>
        <Card className="p-6"><div className="mb-3 flex justify-between"><h3 className="font-semibold">Next bookings</h3><button className="text-sm font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white" onClick={() => nav.navigate(`/dashboard/sites/${site.id}/bookings`)}>All →</button></div>{upcoming.length ? <ul className="divide-y divide-line dark:divide-line-dark">{upcoming.slice(0, 5).map((b) => <li key={b.id} className="flex items-center justify-between py-2 text-sm"><span><b>{b.data.serviceName}</b> · {b.data.name}<div className="text-xs text-ink-faint">{b.data.start.replace('T', ' ')}</div></span><StatusBadge s={b.data.status} /></li>)}</ul> : <p className="text-sm text-ink-faint">No upcoming bookings.</p>}</Card>
      </div>
      <DomainCard site={site} onChange={setSite} />
      <Card className="mt-6 p-6"><h3 className="font-semibold">Recent form submissions</h3>{subs.length === 0 ? <p className="mt-2 text-sm text-ink-faint">Contact form submissions appear here and in your CRM.</p> : <SubmissionTable subs={subs.slice(0, 5)} />}</Card>
      <BackupCard />
      <Card className="mt-6 border-red-200 p-6 dark:border-red-500/30">
        <h3 className="font-semibold text-red-700 dark:text-red-400">Danger zone</h3>
        <div className="mt-4 flex flex-wrap gap-3">
          {site.status === 'published' && <Button variant="secondary" onClick={async () => { if (await confirmDialog({ title: 'Unpublish site?', body: 'Visitors will no longer be able to reach it.', confirmLabel: 'Unpublish' })) { setSite(await repo.unpublishSite(site.id)); toast('Site unpublished'); } }}>Unpublish</Button>}
          <Button variant="danger" onClick={async () => { if (await confirmDialog({ title: `Delete “${site.name}”?`, body: 'This permanently deletes the site, its versions and business data.', confirmLabel: 'Delete forever', danger: true })) { await repo.deleteSite(site.id); toast('Site deleted'); nav.navigate('/dashboard'); } }} icon={<Trash2 className="h-4 w-4" />}>Delete site</Button>
        </div>
      </Card>
      <p className="mt-4 text-xs text-ink-faint">Last updated {ago(site.updatedAt)}.</p>
    </>
  );
}

function BarList({ items }: { items: { name: string; visits: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.visits));
  const total = items.reduce((n, i) => n + i.visits, 0) || 1;
  return <ul className="space-y-2.5">{items.slice(0, 6).map((i) => <li key={i.name}><div className="flex justify-between text-[13px]"><span className="truncate">{i.name}</span><span className="t-num text-ink-muted">{Math.round((i.visits / total) * 100)}%</span></div><div className="mt-1.5 h-1"><div className="h-full rounded-full bg-ink/20" style={{ width: `${(i.visits / max) * 100}%` }} /></div></li>)}</ul>;
}

function BackupCard() {
  const { site } = useHub();
  const { user } = useSession();
  const nav = useNav();
  const [busy, setBusy] = useState(false);
  const download = () => {
    void saveFile(`${site.slug}-backup-${new Date().toISOString().slice(0, 10)}.json`, backupJson(site), 'application/json');
  };
  const restore = async (file: File) => {
    setBusy(true);
    try { const s = siteFromBackup(await file.text(), user!.id); const created = await repo.createSite(s); toast.success(`Restored as “${created.name}”`); nav.navigate(`/editor/${created.id}`); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <Card className="mt-6 p-6">
      <h3 className="flex items-center gap-2 font-semibold"><Archive className="h-4 w-4 text-ink-faint" />Backup & restore</h3>
      <p className="mt-1 text-sm text-ink-muted">Download a complete copy of this site’s design, pages, content and settings. Restore it any time as a new site. Version history in the editor also keeps automatic snapshots.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button variant="secondary" icon={<Download className="h-4 w-4" />} onClick={download} data-testid="download-backup">Download backup</Button>
        <label className={cn('inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg px-3.5 text-[13.5px] font-medium ring-1 ring-inset ring-line hover:bg-salt-50 dark:ring-line-dark dark:hover:bg-denim-800', busy && 'pointer-events-none opacity-60')}><Upload className="h-4 w-4" />{busy ? 'Restoring…' : 'Restore from file'}<input type="file" accept="application/json,.json" className="sr-only" data-testid="restore-backup" onChange={(e) => { const f = e.target.files?.[0]; if (f) restore(f); e.target.value = ''; }} /></label>
      </div>
    </Card>
  );
}
