'use client';
import { ArrowRight, BarChart3, Copy, ExternalLink, Globe, Inbox, LayoutGrid, LayoutTemplate, MoreHorizontal, Pencil, Plus, Rows3, Settings, Sparkles, Trash2, Eye, Users } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GUEST_RETENTION_DAYS, PLANS, limitsFor } from '@/core/plans';
import type { AnalyticsSummary, FormSubmission, Site } from '@/core/types';
import { peekSites, repo } from '@/data';
import { env } from '@/lib/env';
import { Link, useNav } from '@/lib/nav';
import { RequireAuth, useSession } from '@/ui/brand';
import { Badge, Button, Card, Empty, SectionLabel, Segmented, Spinner, cn, confirmDialog, timeAgo, toast } from '@/ui/kit';
import { SiteThumb } from './site-thumb';
import { DashboardLayout } from './dashboard-layout';
import { openSignup } from '@/ui/guest';
import { DomainWizard } from './domain-wizard';

export function useSites() {
  // Show the last known list instantly (if nothing changed since), then refresh it.
  const [sites, setSites] = useState<Site[] | null>(() => peekSites());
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

type Filter = 'all' | 'live' | 'draft';
type View = 'grid' | 'list';
const SUGGESTIONS = ['Family dentist with online bookings', 'Coffee shop and bakery menu', 'Wedding photographer portfolio', 'Plumbing company with quote form'];
const readView = (): View => { try { return localStorage.getItem('ewd:sites-view') === 'list' ? 'list' : 'grid'; } catch { return 'grid'; } };

function Meter({ value, max, className }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return <div className={cn('h-1 overflow-hidden rounded-full bg-stealth-900/[.07] dark:bg-white/[.08]', className)} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}><div className={cn('h-full rounded-full transition-[width] duration-700 ease-out', pct >= 90 ? 'bg-amber-500' : 'bg-venom-600 dark:bg-venom')} style={{ width: `${pct}%` }} /></div>;
}

function StatusPill({ live, className }: { live: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium backdrop-blur-md', live ? 'bg-stealth/80 text-venom ring-1 ring-venom/30' : 'bg-stealth/70 text-stealth-200 ring-1 ring-white/10', className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', live ? 'bg-venom shadow-[0_0_8px_#39FF7A]' : 'bg-stealth-300')} />{live ? 'Live' : 'Draft'}
    </span>
  );
}

function DashboardInner() {
  const { sites, reload } = useSites();
  const user = useSession((s) => s.user);
  const nav = useNav();
  const [prompt, setPrompt] = useState('');
  const [subs, setSubs] = useState<FormSubmission[]>([]);
  const [filter, setFilter] = useState<Filter>('all');
  const [view, setViewState] = useState<View>('grid');
  useEffect(() => { setViewState(readView()); }, []);
  const setView = (v: View) => { setViewState(v); try { localStorage.setItem('ewd:sites-view', v); } catch { /* ignore */ } };
  useEffect(() => { repo.listSubmissions().then(setSubs).catch(() => {}); }, []);
  const plan = user?.plan ?? 'free';
  const limit = PLANS[plan].limits.sites;
  const credits = limitsFor(user).aiCreditsPerMonth;
  const first = user?.fullName?.split(' ')[0];
  const hour = new Date().getHours();
  const live = sites?.filter((x) => x.status === 'published').length ?? 0;
  const drafts = (sites?.length ?? 0) - live;
  const shown = (sites ?? []).filter((s) => filter === 'all' || (filter === 'live' ? s.status === 'published' : s.status !== 'published'));
  const submit = (text: string) => { try { sessionStorage.setItem('ewd:pending-prompt', text); } catch { /* ignore */ } nav.navigate('/new'); };
  const stats: { label: string; value: string; note: string; icon: typeof Globe; meter?: [number, number] }[] = [
    { label: 'Websites', value: sites ? `${sites.length}` : '—', note: `of ${limit} on ${PLANS[plan].name}`, icon: LayoutGrid, meter: sites ? [sites.length, limit] : undefined },
    { label: 'Live', value: sites ? `${live}` : '—', note: live ? `${drafts} in draft` : 'Nothing published yet', icon: Globe },
    { label: 'Enquiries', value: `${subs.length}`, note: subs.length ? `Latest ${timeAgo(subs[0].createdAt)}` : 'From your site forms', icon: Inbox },
    { label: 'AI credits', value: `${user?.aiCreditsUsed ?? 0}`, note: `of ${credits} this month`, icon: Sparkles, meter: [user?.aiCreditsUsed ?? 0, credits] },
  ];
  return (
    <DashboardLayout title="Websites" guestNotice={false} actions={<Button size="sm" onClick={() => nav.navigate('/new')} icon={<Plus className="h-4 w-4" />}>New site</Button>}>
      {/* Header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <div className="t-eyebrow mb-2.5 flex items-center gap-2 text-ink-faint dark:text-stealth-300"><span className="h-px w-5 bg-venom-600 dark:bg-venom" />{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-.03em] text-ink dark:text-white sm:text-[32px]">{`Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}${first ? `, ${first}` : ''}`}</h1>
          <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-ink-muted dark:text-stealth-300">{sites?.length ? `You have ${sites.length} website${sites.length > 1 ? 's' : ''}${live ? `, ${live} live` : ''}. Pick up where you left off or start something new.` : 'Let’s create your first website. It only takes a minute.'}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => nav.navigate('/templates')} icon={<LayoutTemplate className="h-4 w-4" />}>Templates</Button>
        </div>
      </header>

      {/* Guest notice */}
      {user?.isGuest && (
        <div role="status" className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-line bg-white/70 py-2 pl-3 pr-2 text-[12.5px] text-ink-soft backdrop-blur dark:border-white/[.08] dark:bg-white/[.03] dark:text-stealth-200">
          <span className="relative flex h-2 w-2 shrink-0"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-venom-600/50 dark:bg-venom/50" /><span className="relative inline-flex h-2 w-2 rounded-full bg-venom-600 dark:bg-venom" /></span>
          <span className="min-w-0 flex-1"><b className="font-semibold text-ink dark:text-white">Guest session.</b> <span className="text-ink-muted dark:text-stealth-300">Saved {repo.mode === 'demo' ? 'in this browser' : 'privately'} for {GUEST_RETENTION_DAYS} days. Create a free account to keep and publish your sites.</span></span>
          <button onClick={() => openSignup({ reason: 'save' })} className="group inline-flex h-8 items-center gap-1.5 rounded-lg bg-stealth px-3 text-[12.5px] font-medium text-white transition hover:bg-stealth-700 dark:bg-venom dark:text-stealth dark:hover:bg-venom-300">Save free account<ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" /></button>
        </div>
      )}

      {/* Stats */}
      <section aria-label="Overview" className="mb-8 grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-white shadow-card dark:border-white/[.08] dark:bg-[linear-gradient(180deg,#151A18,#0F1312)] dark:shadow-none lg:grid-cols-4">
        {stats.map((s, k) => (
          <div key={s.label} className={cn('group relative p-4 sm:p-5', k % 2 === 1 && 'border-l border-line dark:border-white/[.07]', k > 1 && 'border-t border-line dark:border-white/[.07] lg:border-t-0', k > 0 && 'lg:border-l lg:border-line lg:dark:border-white/[.07]')}>
            <div className="flex items-center justify-between text-ink-faint dark:text-stealth-300"><span className="text-[12px] font-medium">{s.label}</span><s.icon className="h-3.5 w-3.5 transition-colors group-hover:text-venom-700 dark:group-hover:text-venom" /></div>
            <div className="t-num mt-3 text-[28px] font-semibold leading-none tracking-[-.03em] text-ink dark:text-white">{s.value}</div>
            {s.meter ? <Meter value={s.meter[0]} max={s.meter[1]} className="mt-3" /> : <div className="mt-3 h-1" />}
            <div className="mt-2 truncate text-[11.5px] text-ink-faint dark:text-stealth-400">{s.note}</div>
          </div>
        ))}
      </section>

      {/* AI generate */}
      <form className="relative mb-12 overflow-hidden rounded-2xl border border-stealth-800 bg-stealth p-5 text-white shadow-pop sm:p-7" onSubmit={(e) => { e.preventDefault(); submit(prompt); }}>
        <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[.5] [background-image:linear-gradient(rgba(255,255,255,.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.04)_1px,transparent_1px)] [background-size:36px_36px] [mask-image:radial-gradient(ellipse_at_top_right,#000,transparent_70%)]" />
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-32 h-72 w-72 rounded-full bg-venom/20 blur-[90px] max-sm:hidden" />
        <div className="relative">
          <div className="flex flex-wrap items-center gap-2.5"><span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-venom/10 text-venom ring-1 ring-venom/25"><Sparkles className="h-3.5 w-3.5" /></span><h2 className="text-[17px] font-semibold tracking-[-.015em]">Generate a website with AI</h2></div>
          <p className="mt-1.5 max-w-lg text-[13px] text-stealth-300">Describe the business, the town and the pages you need. We’ll design, write and lay it out in about a minute.</p>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <label className="group relative flex-1">
              <span className="sr-only">Describe a new website</span>
              <input value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="e.g. A dentist in Bloemfontein" className="h-12 w-full rounded-xl border border-white/10 bg-white/[.05] px-4 text-[14.5px] text-white placeholder:text-stealth-400 transition focus:border-venom/60 focus:bg-white/[.07] focus:outline-none focus:ring-[3px] focus:ring-venom/15" />
            </label>
            <button type="submit" className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-venom px-6 text-[14px] font-semibold text-stealth shadow-[0_0_0_1px_rgba(57,255,122,.5),0_8px_28px_-6px_rgba(57,255,122,.45)] transition hover:bg-venom-300 hover:shadow-[0_0_0_1px_rgba(57,255,122,.7),0_10px_34px_-6px_rgba(57,255,122,.6)] active:scale-[.98]">Generate<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-[11.5px] text-stealth-400">Try</span>
            {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => setPrompt(s)} className="rounded-full border border-white/10 bg-white/[.03] px-3 py-1 text-[12px] text-stealth-200 transition hover:border-venom/40 hover:bg-venom/[.07] hover:text-white">{s}</button>)}
          </div>
        </div>
      </form>

      {/* Listing */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3"><h2 className="text-[15px] font-semibold tracking-[-.01em] text-ink dark:text-white">Your websites</h2>{sites && sites.length > 0 && <span className="t-num rounded-md bg-stealth-900/[.05] px-1.5 py-0.5 text-[11px] font-medium text-ink-muted dark:bg-white/[.07] dark:text-stealth-200">{sites.length}</span>}</div>
        {sites && sites.length > 0 && (
          <div className="flex items-center gap-2">
            <Segmented size="sm" label="Filter sites" value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'live', label: `Live${live ? ` ${live}` : ''}` }, { value: 'draft', label: `Draft${drafts ? ` ${drafts}` : ''}` }]} />
            <Segmented size="sm" label="Layout" value={view} onChange={setView} options={[{ value: 'grid', label: <LayoutGrid className="h-3.5 w-3.5" />, title: 'Grid view' }, { value: 'list', label: <Rows3 className="h-3.5 w-3.5" />, title: 'List view' }]} />
          </div>
        )}
      </div>
      {sites === null ? <div className="flex justify-center py-16"><Spinner /></div> : sites.length === 0 ? (
        <Empty icon={<LayoutGrid className="h-5 w-5" />} title="No websites yet" body="Generate one with AI, start from a template, or begin with a blank canvas." action={<Button onClick={() => nav.navigate('/new')} icon={<Plus className="h-4 w-4" />}>Create your first site</Button>} />
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line-strong py-14 text-center text-[13.5px] text-ink-muted dark:border-white/10 dark:text-stealth-300">No {filter} websites. <button className="font-medium text-ink underline underline-offset-4 dark:text-white" onClick={() => setFilter('all')}>Show all</button></div>
      ) : view === 'grid' ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((s) => (
            <article key={s.id} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition duration-300 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-pop dark:border-white/[.08] dark:bg-[linear-gradient(180deg,#151A18,#0F1312)] dark:hover:border-venom/30 dark:hover:shadow-[0_20px_50px_-24px_rgba(57,255,122,.25)]">
              <Link href={`/editor/${s.id}`} className="relative block overflow-hidden border-b border-line bg-salt-50 dark:border-white/[.07]" aria-label={`Edit ${s.name}`}>
                <div className="transition-transform duration-500 ease-out group-hover:scale-[1.025]"><SiteThumb site={s} scale={0.28} height={196} /></div>
                <span className="absolute left-3 top-3"><StatusPill live={s.status === 'published'} /></span>
                <span className="absolute inset-0 flex items-end justify-end bg-gradient-to-t from-stealth/55 via-transparent to-transparent p-3 opacity-0 transition-opacity duration-300 group-hover:opacity-100 max-md:hidden"><span className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-venom px-3 text-[12.5px] font-semibold text-stealth"><Pencil className="h-3.5 w-3.5" />Open editor</span></span>
              </Link>
              <div className="flex items-start gap-3 px-4 pb-3 pt-4">
                <div className="min-w-0 flex-1">
                  <Link href={`/editor/${s.id}`} className="block truncate text-[15px] font-semibold tracking-[-.01em] text-ink hover:text-venom-700 dark:text-white dark:hover:text-venom">{s.name}</Link>
                  <div className="mt-1 flex items-center gap-1.5 truncate font-mono text-[11.5px] text-ink-muted dark:text-stealth-300"><Globe className="h-3 w-3 shrink-0" />{siteHost(s)}</div>
                </div>
                <SiteMenu site={s} onChange={reload} />
              </div>
              <div className="mt-auto flex items-center gap-1.5 border-t border-line px-3 py-2.5 dark:border-white/[.07]">
                <span className="mr-auto truncate pl-1 text-[11.5px] text-ink-faint dark:text-stealth-400">Edited {timeAgo(s.updatedAt)} · {s.pages.length} page{s.pages.length === 1 ? '' : 's'}</span>
                <Button size="xs" variant="ghost" onClick={() => nav.navigate(`/dashboard/sites/${s.id}`)} icon={<BarChart3 className="h-3.5 w-3.5" />}>Business</Button>
                <Button size="xs" variant="secondary" onClick={() => nav.navigate(`/editor/${s.id}`)} icon={<Pencil className="h-3.5 w-3.5" />}>Edit</Button>
              </div>
            </article>
          ))}
          <button onClick={() => nav.navigate('/new')} className="group flex min-h-[260px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line-strong text-ink-muted transition hover:border-venom-600/60 hover:bg-venom/[.04] hover:text-ink dark:border-white/12 dark:text-stealth-300 dark:hover:border-venom/40 dark:hover:text-white">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-white shadow-card transition group-hover:scale-105 group-hover:border-venom/50 dark:border-white/10 dark:bg-white/5"><Plus className="h-4 w-4" /></span>
            <span className="text-[13.5px] font-medium">New website</span>
          </button>
        </div>
      ) : (
        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white shadow-card dark:divide-white/[.07] dark:border-white/[.08] dark:bg-[#111513] dark:shadow-none">
          {shown.map((s) => (
            <div key={s.id} className="group flex items-center gap-3 px-3 py-3 transition-colors hover:bg-salt-50 dark:hover:bg-white/[.025] sm:gap-4 sm:px-4">
              <Link href={`/editor/${s.id}`} className="relative hidden h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-line bg-salt-50 dark:border-white/[.08] sm:block" aria-label={`Edit ${s.name}`}><SiteThumb site={s} scale={0.075} height={56} /></Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><Link href={`/editor/${s.id}`} className="truncate text-[14.5px] font-semibold tracking-[-.01em] text-ink hover:text-venom-700 dark:text-white dark:hover:text-venom">{s.name}</Link><Badge tone={s.status === 'published' ? 'success' : 'neutral'} dot>{s.status === 'published' ? 'Live' : 'Draft'}</Badge></div>
                <div className="mt-0.5 flex items-center gap-1.5 truncate font-mono text-[11.5px] text-ink-muted dark:text-stealth-300"><Globe className="h-3 w-3 shrink-0" />{siteHost(s)}</div>
              </div>
              <span className="hidden shrink-0 text-[12px] text-ink-faint dark:text-stealth-400 md:block">Edited {timeAgo(s.updatedAt)} · {s.pages.length} page{s.pages.length === 1 ? '' : 's'}</span>
              <Button size="xs" variant="ghost" className="max-sm:hidden" onClick={() => nav.navigate(`/dashboard/sites/${s.id}`)} icon={<BarChart3 className="h-3.5 w-3.5" />}>Business</Button>
              <Button size="xs" variant="secondary" onClick={() => nav.navigate(`/editor/${s.id}`)} icon={<Pencil className="h-3.5 w-3.5" />}>Edit</Button>
              <SiteMenu site={s} onChange={reload} />
            </div>
          ))}
        </div>
      )}

      {subs.length > 0 && (
        <div className="mt-14">
          <SectionLabel action={<Link href="/dashboard/forms" className="text-xs font-medium text-ink-muted hover:text-ink dark:text-stealth-300 dark:hover:text-white">Open inbox</Link>}>Latest enquiries</SectionLabel>
          <Card className="divide-y divide-line dark:divide-white/[.07]">
            {subs.slice(0, 3).map((x) => (
              <div key={x.id} className="flex items-center gap-3.5 px-4 py-3.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-salt-200 text-[12px] font-semibold text-ink-soft dark:bg-venom/10 dark:text-venom">{(x.data.Name ?? x.data.Email ?? 'V')[0]?.toUpperCase()}</div>
                <div className="min-w-0 flex-1"><div className="flex justify-between gap-2 text-[13.5px]"><span className="truncate font-medium text-ink dark:text-white">{x.data.Name ?? x.data.Email ?? 'Visitor'}</span><span className="shrink-0 text-xs text-ink-faint">{timeAgo(x.createdAt)}</span></div><p className="truncate text-[13px] text-ink-muted dark:text-stealth-300">{x.data.Message ?? Object.values(x.data).join(' · ')}</p></div>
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
