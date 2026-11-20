'use client';
import { ArrowRight, BarChart3, Copy, ExternalLink, Globe, Inbox, LayoutGrid, MoreHorizontal, Pencil, Plus, Settings, Sparkles, Trash2, Eye, Users } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PLANS, limitsFor } from '@/core/plans';
import type { AnalyticsSummary, FormSubmission, Site } from '@/core/types';
import { repo } from '@/data';
import { env } from '@/lib/env';
import { Link, useNav } from '@/lib/nav';
import { RequireAuth, useSession } from '@/ui/brand';
import { Badge, Button, Card, Empty, PageHeader, SectionLabel, Spinner, cn, confirmDialog, timeAgo, toast } from '@/ui/kit';
import { SiteThumb } from './marketing';
import { DashboardLayout } from './dashboard-layout';
import { Tilt } from '@/ui/fx';
import { DomainWizard } from './domain-wizard';

export function useSites() {
  const [sites, setSites] = useState<Site[] | null>(null);
  const reload = useCallback(() => repo.listSites().then(setSites).catch((e) => { toast.error(e.message); setSites([]); }), []);
  useEffect(() => { reload(); }, [reload]);
  return { sites, reload };
}

export const siteHost = (s: Site) => (s.customDomain?.status === 'active' ? s.customDomain.domain : `${s.slug}.${env.rootDomain}`);

function SiteMenu({ site, onChange }: { site: Site; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const nav = useNav();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); }; document.addEventListener('mousedown', f); return () => document.removeEventListener('mousedown', f); }, []);
  const item = 'flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[13.5px] text-ink-soft hover:bg-salt hover:text-ink dark:text-denim-100 dark:hover:bg-white/[.06] dark:hover:text-white [&_svg]:h-4 [&_svg]:w-4 [&_svg]:text-ink-faint';
  return (
    <div className="relative" ref={ref}>
      <button onClick={(e) => { e.preventDefault(); setOpen(!open); }} className="-mr-1.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-faint hover:bg-denim-900/[.05] hover:text-ink dark:hover:bg-white/[.07] dark:hover:text-white" aria-label="Site actions"><MoreHorizontal className="h-4 w-4" /></button>
      {open && (
        <div className="absolute right-0 top-9 z-20 w-48 rounded-xl bg-white p-1 shadow-pop animate-scale-in dark:bg-denim-850 dark:ring-1 dark:ring-white/10">
          <button className={item} onClick={() => nav.navigate(`/editor/${site.id}`)}><Pencil className="h-4 w-4" />Edit site</button>
          {site.status === 'published' && <button className={item} onClick={() => nav.navigate(`/s/${site.slug}`)}><ExternalLink className="h-4 w-4" />View live</button>}
          <button className={item} onClick={() => nav.navigate(`/dashboard/sites/${site.id}`)}><Settings className="h-4 w-4" />Business hub</button>
          <button className={item} onClick={async () => { setOpen(false); try { await repo.duplicateSite(site.id); toast.success('Site duplicated'); onChange(); } catch (e: any) { toast.error(e.message); } }}><Copy className="h-4 w-4" />Duplicate</button>
          <div className="my-1 h-px bg-line dark:bg-white/10" /><button className={cn(item, '!text-red-600 [&_svg]:!text-red-500')} onClick={async () => { setOpen(false); if (await confirmDialog({ title: `Delete “${site.name}”?`, body: 'This permanently deletes the site, its versions and takes it offline. This cannot be undone.', confirmLabel: 'Delete site', danger: true })) { await repo.deleteSite(site.id); toast('Site deleted'); onChange(); } }}><Trash2 className="h-4 w-4" />Delete</button>
        </div>
      )}
    </div>
  );
}

export function DashboardScreen() {
  return <RequireAuth><DashboardInner /></RequireAuth>;
}

function DashboardInner() {
  const { sites, reload } = useSites();
  const user = useSession((s) => s.user);
  const nav = useNav();
  const [prompt, setPrompt] = useState('');
  const [subs, setSubs] = useState<FormSubmission[]>([]);
  useEffect(() => { repo.listSubmissions().then(setSubs).catch(() => {}); }, []);
  const limit = PLANS[user?.plan ?? 'free'].limits.sites;
  const first = user?.fullName?.split(' ')[0];
  const hour = new Date().getHours();
  const live = sites?.filter((x) => x.status === 'published').length ?? 0;
  return (
    <DashboardLayout title="Websites" actions={<Button size="sm" onClick={() => nav.navigate('/new')} icon={<Plus className="h-4 w-4" />}>New site</Button>}>
      <PageHeader
        eyebrow={new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
        title={`Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}${first ? `, ${first}` : ''}`}
        description={sites?.length ? `You have ${sites.length} website${sites.length > 1 ? 's' : ''}${live ? `, ${live} live` : ''}.` : 'Let’s create your first website. It only takes a minute.'}
      />

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ['Websites', sites ? `${sites.length}` : '—', `of ${limit} on ${PLANS[user!.plan].name}`],
          ['Live', sites ? `${live}` : '—', live ? 'Published sites' : 'Nothing published yet'],
          ['Enquiries', `${subs.length}`, subs.length ? `Latest ${timeAgo(subs[0].createdAt)}` : 'Form submissions'],
          ['AI credits', `${user!.aiCreditsUsed}`, `of ${limitsFor(user).aiCreditsPerMonth} this month`],
        ].map(([l, v, d], k) => (
          <Tilt key={l} max={5} className="metal rounded-2xl p-5">
            <div className="text-xs font-medium text-ink-muted dark:text-denim-300">{l}</div>
            <div className="t-num mt-2 text-[26px] font-semibold leading-none tracking-[-.02em] text-ink dark:text-white">{v}</div>
            <div className="mt-1.5 truncate text-xs text-ink-faint">{d}</div>
          </Tilt>
        ))}
      </div>

      <form className="relative mb-12 overflow-hidden rounded-2xl border border-line bg-white p-5 shadow-card dark:border-venom/20 dark:bg-stealth-900 dark:bg-[linear-gradient(135deg,rgba(57,255,122,.08),rgba(17,21,19,0)_45%)] sm:p-6" onSubmit={(e) => { e.preventDefault(); try { sessionStorage.setItem('ewd:pending-prompt', prompt); } catch { /* ignore */ } nav.navigate('/new'); }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2"><div className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-kumquat" /><h2 className="t-heading text-ink dark:text-white">Generate a website with AI</h2></div><span className="text-xs text-ink-faint">Describe the business, town and pages you need</span></div>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="e.g. A family dentist in Bloemfontein with online bookings" aria-label="Describe a new website" className="h-11 flex-1 rounded-lg border border-line bg-salt-50 px-3.5 text-[14.5px] text-ink placeholder:text-ink-faint transition focus:border-denim-400 focus:bg-white focus:outline-none focus:ring-[3px] focus:ring-denim-500/[.12] dark:border-line-dark dark:bg-white/[.03] dark:text-white dark:focus:border-denim-300" />
          <Button variant="accent" size="lg" type="submit" className="!rounded-full font-semibold shadow-glow">Generate <ArrowRight className="h-4 w-4" /></Button>
        </div>
      </form>

      <SectionLabel action={sites?.length ? <Link href="/templates" className="text-xs font-medium text-ink-muted hover:text-ink dark:text-denim-300 dark:hover:text-white">Browse templates</Link> : undefined}>Your websites</SectionLabel>
      {sites === null ? <div className="flex justify-center py-16"><Spinner /></div> : sites.length === 0 ? (
        <Empty icon={<LayoutGrid className="h-5 w-5" />} title="No websites yet" body="Generate one with AI, start from a template, or begin with a blank canvas." action={<Button onClick={() => nav.navigate('/new')} icon={<Plus className="h-4 w-4" />}>Create your first site</Button>} />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {sites.map((s) => (
            <Tilt key={s.id} max={4} className="rounded-2xl"><article className="sheen group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white transition-[box-shadow,border-color] hover:shadow-pop dark:border-white/[.08] dark:bg-[linear-gradient(180deg,#151A18,#0F1312)] dark:hover:border-venom/30">
              <Link href={`/editor/${s.id}`} className="relative block border-b border-line bg-salt-50 dark:border-line-dark" aria-label={`Edit ${s.name}`}>
                <SiteThumb site={s} scale={0.28} height={196} />
                <span className="absolute left-3 top-3"><Badge tone={s.status === 'published' ? 'success' : 'neutral'} dot className="!bg-white/95 shadow-card dark:!bg-denim-950/90">{s.status === 'published' ? 'Live' : 'Draft'}</Badge></span>
              </Link>
              <div className="flex items-start gap-3 px-4 pb-3 pt-4">
                <div className="min-w-0 flex-1">
                  <Link href={`/editor/${s.id}`} className="block truncate text-[15px] font-semibold tracking-[-.01em] text-ink hover:underline hover:decoration-line-strong hover:underline-offset-4 dark:text-white">{s.name}</Link>
                  <div className="mt-1 flex items-center gap-1.5 truncate font-mono text-[11.5px] text-ink-muted dark:text-denim-300"><Globe className="h-3 w-3 shrink-0" />{siteHost(s)}</div>
                </div>
                <SiteMenu site={s} onChange={reload} />
              </div>
              <div className="mt-auto flex items-center gap-1.5 border-t border-line px-3 py-2.5 dark:border-line-dark">
                <span className="mr-auto pl-1 text-xs text-ink-faint">Edited {timeAgo(s.updatedAt)} · {s.pages.length} pages</span>
                <Button size="xs" variant="ghost" onClick={() => nav.navigate(`/dashboard/sites/${s.id}`)} icon={<BarChart3 className="h-3.5 w-3.5" />}>Business</Button>
                <Button size="xs" variant="secondary" onClick={() => nav.navigate(`/editor/${s.id}`)} icon={<Pencil className="h-3.5 w-3.5" />}>Edit</Button>
              </div>
            </article></Tilt>
          ))}
          <button onClick={() => nav.navigate('/new')} className="flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line-strong text-ink-muted transition-colors hover:border-ink-faint hover:bg-white/50 hover:text-ink dark:border-line-dark-strong dark:text-denim-300 dark:hover:bg-white/[.02] dark:hover:text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-white shadow-card dark:border-line-dark dark:bg-white/5"><Plus className="h-4 w-4" /></span>
            <span className="text-[13.5px] font-medium">New website</span>
          </button>
        </div>
      )}

      {subs.length > 0 && (
        <div className="mt-14">
          <SectionLabel action={<Link href="/dashboard/forms" className="text-xs font-medium text-ink-muted hover:text-ink dark:text-denim-300 dark:hover:text-white">Open inbox</Link>}>Latest enquiries</SectionLabel>
          <Card className="divide-y divide-line dark:divide-line-dark">
            {subs.slice(0, 3).map((x) => (
              <div key={x.id} className="flex items-center gap-3.5 px-4 py-3.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-salt-200 text-[12px] font-semibold text-ink-soft dark:bg-white/10 dark:text-denim-100">{(x.data.Name ?? x.data.Email ?? 'V')[0]?.toUpperCase()}</div>
                <div className="min-w-0 flex-1"><div className="flex justify-between gap-2 text-[13.5px]"><span className="truncate font-medium text-ink dark:text-white">{x.data.Name ?? x.data.Email ?? 'Visitor'}</span><span className="shrink-0 text-xs text-ink-faint">{timeAgo(x.createdAt)}</span></div><p className="truncate text-[13px] text-ink-muted dark:text-denim-300">{x.data.Message ?? Object.values(x.data).join(' · ')}</p></div>
              </div>
            ))}
          </Card>
        </div>
      )}
    </DashboardLayout>
  );
}

// ---------- Site detail ----------
export function Chart({ data }: { data: AnalyticsSummary['series'] }) {
  const max = Math.max(4, ...data.map((d) => d.views));
  const w = 640, h = 160;
  const pts = data.map((d, i) => [(i / (data.length - 1)) * w, h - (d.views / max) * (h - 16) - 4]);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const [hover, setHover] = useState<number | null>(null);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${w} ${h}`} className="h-44 w-full overflow-visible text-denim-600 dark:text-denim-200" preserveAspectRatio="none" onMouseLeave={() => setHover(null)} onMouseMove={(e) => { const r = (e.currentTarget as SVGElement).getBoundingClientRect(); setHover(Math.round(((e.clientX - r.left) / r.width) * (data.length - 1))); }}>
        <defs><linearGradient id="ewdg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".14" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient></defs>
        {[0.25, 0.5, 0.75].map((y) => <line key={y} x1="0" x2={w} y1={h * y} y2={h * y} className="stroke-line dark:stroke-white/10" strokeDasharray="2 4" />)}
        <path d={`${line} L${w},${h} L0,${h} Z`} fill="url(#ewdg)" />
        <path d={line} fill="none" stroke="currentColor" strokeWidth="1.75" vectorEffect="non-scaling-stroke" />
        {hover !== null && pts[hover] && <><line x1={pts[hover][0]} x2={pts[hover][0]} y1="0" y2={h} className="stroke-denim-300" vectorEffect="non-scaling-stroke" /><circle cx={pts[hover][0]} cy={pts[hover][1]} r="3.5" fill="currentColor" /></>}
      </svg>
      {hover !== null && data[hover] && <div className="pointer-events-none absolute -top-2 rounded-md bg-denim-900 px-2 py-1 text-xs text-white" style={{ left: `${(hover / (data.length - 1)) * 100}%`, transform: 'translateX(-50%)' }}>{data[hover].views} views · {new Date(data[hover].date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</div>}
      <div className="mt-1 flex justify-between text-[11px] text-ink-faint"><span>{new Date(data[0].date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span><span>Today</span></div>
    </div>
  );
}

export function SiteDetailScreen({ siteId }: { siteId: string }) {
  return <RequireAuth><SiteDetailInner siteId={siteId} /></RequireAuth>;
}

function SiteDetailInner({ siteId }: { siteId: string }) {
  const nav = useNav();
  const [site, setSite] = useState<Site | null | undefined>(undefined);
  const [stats, setStats] = useState<AnalyticsSummary | null>(null);
  const [subs, setSubs] = useState<FormSubmission[]>([]);
  const load = useCallback(async () => {
    try {
      const s = await repo.getSite(siteId);
      setSite(s);
      if (s) { repo.getAnalytics(s.id).then(setStats).catch(() => {}); repo.listSubmissions(s.id).then(setSubs).catch(() => {}); }
    } catch (e: any) { toast.error(e.message); setSite(null); }
  }, [siteId]);
  useEffect(() => { load(); }, [load]);
  if (site === undefined) return <DashboardLayout><div className="flex justify-center py-20"><Spinner /></div></DashboardLayout>;
  if (site === null) return <DashboardLayout><Empty icon={<LayoutGrid className="h-5 w-5" />} title="Site not found" body="It may have been deleted." action={<Button onClick={() => nav.navigate('/dashboard')}>Back to websites</Button>} /></DashboardLayout>;
  return (
    <DashboardLayout title={site.name} actions={<>{site.status === 'published' && <Button size="sm" variant="secondary" onClick={() => nav.navigate(`/s/${site.slug}`)} icon={<ExternalLink className="h-4 w-4" />}>View live</Button>}<Button size="sm" onClick={() => nav.navigate(`/editor/${site.id}`)} icon={<Pencil className="h-4 w-4" />}>Open editor</Button></>}>
      <div className="mb-6 flex flex-wrap items-center gap-3 text-sm">
        <Badge tone={site.status === 'published' ? 'success' : 'neutral'}>{site.status === 'published' ? `Live since ${new Date(site.publishedAt!).toLocaleDateString()}` : 'Draft — not published'}</Badge>
        <span className="flex items-center gap-1 text-ink-muted"><Globe className="h-3.5 w-3.5" />{siteHost(site)}</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {[[Eye, 'Page views', stats?.views], [Users, 'Unique visitors', stats?.visitors], [Inbox, 'Form submissions', stats?.submissions]].map(([I, l, v]) => {
          const Icon = I as typeof Eye;
          return <Card key={l as string} className="p-5"><div className="flex items-center gap-2 text-sm text-ink-muted"><Icon className="h-4 w-4 text-ink-faint" />{l as string}</div><div className="t-num mt-2 text-[28px] font-semibold leading-none tracking-[-.02em] text-ink dark:text-white">{v === undefined ? '—' : (v as number).toLocaleString()}</div><div className="text-xs text-ink-faint">Last 30 days</div></Card>;
        })}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card className="p-6"><h3 className="mb-4 font-semibold">Traffic</h3>{stats ? (stats.views ? <Chart data={stats.series} /> : <p className="py-12 text-center text-sm text-ink-faint">{site.status === 'published' ? 'No visits yet — share your link to get started!' : 'Publish your site to start collecting analytics.'}</p>) : <Spinner />}</Card>
        <Card className="p-6"><h3 className="mb-4 font-semibold">Top pages</h3>{stats?.topPages.length ? <ul className="space-y-3">{stats.topPages.map((p) => <li key={p.path}><div className="flex justify-between text-sm"><span className="truncate">{p.path}</span><b>{p.views}</b></div><div className="mt-1 h-1.5 rounded-full bg-salt dark:bg-denim-800"><div className="h-full rounded-full bg-denim dark:bg-denim-300" style={{ width: `${(p.views / stats.topPages[0].views) * 100}%` }} /></div></li>)}</ul> : <p className="text-sm text-ink-faint">No data yet.</p>}</Card>
      </div>
      <DomainCard site={site} onChange={setSite} />
      <Card className="mt-6 p-6">
        <h3 className="font-semibold">Recent submissions</h3>
        {subs.length === 0 ? <p className="mt-2 text-sm text-ink-faint">Contact form submissions from this site will appear here.</p> : <SubmissionTable subs={subs.slice(0, 5)} />}
      </Card>
      <Card className="mt-6 border-red-200 p-6 dark:border-red-500/30">
        <h3 className="font-semibold text-red-700 dark:text-red-400">Danger zone</h3>
        <div className="mt-4 flex flex-wrap gap-3">
          {site.status === 'published' && <Button variant="secondary" onClick={async () => { if (await confirmDialog({ title: 'Unpublish site?', body: 'Visitors will no longer be able to reach it. You can publish again any time.', confirmLabel: 'Unpublish' })) { setSite(await repo.unpublishSite(site.id)); toast('Site unpublished'); } }}>Unpublish</Button>}
          <Button variant="danger" onClick={async () => { if (await confirmDialog({ title: `Delete “${site.name}”?`, body: 'This permanently deletes the site and all versions.', confirmLabel: 'Delete forever', danger: true })) { await repo.deleteSite(site.id); toast('Site deleted'); nav.navigate('/dashboard'); } }} icon={<Trash2 className="h-4 w-4" />}>Delete site</Button>
        </div>
      </Card>
    </DashboardLayout>
  );
}

export function SubmissionTable({ subs, sites }: { subs: FormSubmission[]; sites?: Site[] }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="mt-4 divide-y divide-line dark:divide-line-dark">
      {subs.map((s) => (
        <div key={s.id} className="py-3">
          <button className="flex w-full items-center gap-3 text-left" onClick={() => setOpen(open === s.id ? null : s.id)}>
            <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{s.data.Name ?? s.data.Email ?? 'Submission'} <span className="font-normal text-ink-faint">· {s.form}{sites ? ` · ${sites.find((x) => x.id === s.siteId)?.name ?? ''}` : ''}</span></div><div className="truncate text-sm text-ink-muted dark:text-denim-300">{s.data.Message ?? Object.values(s.data).join(' · ')}</div></div>
            <span className="shrink-0 text-xs text-ink-faint">{timeAgo(s.createdAt)}</span>
          </button>
          {open === s.id && <dl className="mt-3 grid gap-2 rounded-lg bg-salt p-3 text-sm dark:bg-denim-800">{Object.entries(s.data).map(([k, v]) => <div key={k} className="grid grid-cols-[120px_1fr] gap-2"><dt className="text-ink-faint">{k}</dt><dd className="whitespace-pre-wrap break-words">{v}</dd></div>)}</dl>}
        </div>
      ))}
    </div>
  );
}

/** Custom-domain setup (guided wizard). Kept under this name for existing callers. */
export function DomainCard({ site, onChange }: { site: Site; onChange: (s: Site) => void }) {
  return <DomainWizard site={site} onChange={onChange} />;
}
