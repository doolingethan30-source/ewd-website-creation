'use client';
import {
  BarChart3, Blocks, CalendarDays, ChevronDown, ChevronsUpDown, CreditCard, Globe, Image as ImageIcon, Inbox, LayoutGrid, LayoutTemplate,
  LifeBuoy, LogOut, Moon, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, Gauge, ShieldCheck, ShoppingBag, Sparkles, Sun, UsersRound, X, type LucideIcon,
  Send,
  BotMessageSquare,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PLANS, limitsFor } from '@/core/plans';
import type { Site } from '@/core/types';
import { peekSites, repo, sitesAge } from '@/data';
import { Link, useNav } from '@/lib/nav';
import { LogoMark, useAppTheme, useSession } from '@/ui/brand';
import { openSignup } from '@/ui/guest';
import { cn } from '@/ui/kit';

type Item = { id: string; label: string; icon: LucideIcon; href: string; keywords?: string; siteTab?: string; match?: (path: string) => boolean };
type Group = { id: string; label: string; items: Item[] };

const SITE_KEY = 'ewd:nav:site';
const COLLAPSE_KEY = 'ewd:nav:collapsed';
const GROUPS_KEY = 'ewd:nav:groups';
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };

/** Every item points at an existing route. Site-scoped items open that site's Business hub tab. */
function buildGroups(siteId: string | null, isAdmin: boolean): Group[] {
  const hub = (tab: string) => (siteId ? `/dashboard/sites/${siteId}${tab === 'overview' ? '' : `/${tab}`}` : '');
  const onHubTab = (tab: string) => (p: string) => !!siteId && (tab === 'overview' ? p === `/dashboard/sites/${siteId}` || p === `/dashboard/sites/${siteId}/overview` : p.startsWith(`/dashboard/sites/${siteId}/${tab}`));
  const siteItems = (items: Item[]) => (siteId ? items : []);
  const groups: Group[] = [
    { id: 'workspace', label: 'Workspace', items: [
      { id: 'websites', label: 'Websites', icon: LayoutGrid, href: '/dashboard', keywords: 'sites home dashboard', match: (p) => p === '/dashboard' },
      { id: 'ai', label: 'AI Generator', icon: Sparkles, href: '/new', keywords: 'generate create new website prompt' },
      { id: 'templates', label: 'Templates', icon: LayoutTemplate, href: '/templates', keywords: 'designs themes' },
      { id: 'media', label: 'Media', icon: ImageIcon, href: '/dashboard/media', keywords: 'images photos files uploads' },
    ] },
    { id: 'manage', label: 'Manage', items: [
      { id: 'forms', label: 'Forms', icon: Inbox, href: '/dashboard/forms', keywords: 'inbox submissions enquiries leads' },
      { id: 'domains', label: 'Domains', icon: Globe, href: '/dashboard/domains', keywords: 'dns custom domain ssl' },
      ...siteItems([
        { id: 'paylinks', label: 'Pay links', icon: Send, href: hub('paylinks'), siteTab: 'paylinks', keywords: 'payment link whatsapp payfast request money invoice pay', match: onHubTab('paylinks') },
        { id: 'aichat', label: 'AI chat', icon: BotMessageSquare, href: hub('aichat'), siteTab: 'aichat', keywords: 'chatbot assistant ai chat visitors questions leads bot', match: onHubTab('aichat') },
        { id: 'bookings', label: 'Bookings', icon: CalendarDays, href: hub('bookings'), siteTab: 'bookings', keywords: 'appointments calendar reservations', match: onHubTab('bookings') },
        { id: 'store', label: 'E-commerce', icon: ShoppingBag, href: hub('store'), siteTab: 'store', keywords: 'store shop products orders', match: onHubTab('store') },
        { id: 'apps', label: 'Integrations', icon: Blocks, href: hub('apps'), siteTab: 'apps', keywords: 'apps integrations whatsapp analytics pixel', match: onHubTab('apps') },
      ]),
      { id: 'team', label: 'Team', icon: UsersRound, href: '/dashboard/team', keywords: 'members roles permissions' },
    ] },
    { id: 'analytics', label: 'Analytics', items: siteItems([
      { id: 'analytics', label: 'Analytics', icon: BarChart3, href: hub('overview'), siteTab: 'overview', keywords: 'traffic visitors stats overview', match: onHubTab('overview') },
      { id: 'seo', label: 'SEO', icon: Search, href: hub('seo'), siteTab: 'seo', keywords: 'search google sitemap', match: onHubTab('seo') },
    ]) },
    { id: 'account', label: 'Account', items: [
      { id: 'billing', label: 'Billing', icon: CreditCard, href: '/dashboard/billing', keywords: 'plan upgrade payfast invoice' },
      { id: 'settings', label: 'Settings', icon: Settings, href: '/dashboard/settings', keywords: 'profile account password' },
      { id: 'help', label: 'Help centre', icon: LifeBuoy, href: '/help', keywords: 'support faq guide whatsapp contact question' },
      ...(isAdmin ? [{ id: 'owner', label: 'Owner dashboard', icon: Gauge, href: '/admin', keywords: 'admin stats signups revenue customers', match: (p: string) => p === '/admin' }, { id: 'admin', label: 'Template manager', icon: ShieldCheck, href: '/admin/templates', keywords: 'admin' }] : []),
    ] },
  ];
  return groups.filter((g) => g.items.length);
}

const matches = (item: Item, path: string) => (item.match ? item.match(path) : path.startsWith(item.href));

/** Remembers the site the user is working on (from the URL, else last used, else their first site). */
function useCurrentSite() {
  const { path } = useNav();
  const user = useSession((s) => s.user);
  // Start from the last known list so site items don't pop in after every page change.
  const [sites, setSites] = useState<Site[] | null>(() => (user ? peekSites() : null));
  const [siteId, setSiteId] = useState<string | null>(() => read(SITE_KEY));
  // The sidebar only needs site names: reuse a list fetched in the last 30s (any change clears it) instead of re-downloading every site.
  useEffect(() => { if (!user) return; const c = peekSites(); if (c && sitesAge() < 30_000) { setSites(c); return; } repo.listSites().then(setSites).catch(() => setSites([])); }, [user]);
  const fromPath = path.match(/^\/dashboard\/sites\/([^/]+)/)?.[1] ?? path.match(/^\/editor\/([^/]+)/)?.[1] ?? null;
  useEffect(() => { if (fromPath) { setSiteId(fromPath); write(SITE_KEY, fromPath); } }, [fromPath]);
  const valid = sites?.find((s) => s.id === siteId) ? siteId : sites?.[0]?.id ?? null;
  return { sites, siteId: valid, setSiteId: (id: string) => { setSiteId(id); write(SITE_KEY, id); } };
}

// Remembered for the session once read, so later page changes start in the right state
// (instead of starting expanded and animating closed again on every page for people who collapsed it).
let collapsedMemo: boolean | null = null;
let groupsMemo: Record<string, boolean> | null = null;

export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(() => collapsedMemo ?? false);
  useEffect(() => { if (collapsedMemo === null) { collapsedMemo = read(COLLAPSE_KEY) === '1'; setCollapsed(collapsedMemo); } }, []);
  return { collapsed, toggle: () => setCollapsed((c) => { write(COLLAPSE_KEY, c ? '0' : '1'); collapsedMemo = !c; return !c; }) };
}

export function Sidebar({ collapsed = false, onToggleCollapse, onNavigate, mobile }: { collapsed?: boolean; onToggleCollapse?: () => void; onNavigate?: () => void; mobile?: boolean }) {
  const { user, set } = useSession();
  const nav = useNav();
  const { sites, siteId, setSiteId } = useCurrentSite();
  const [q, setQ] = useState('');
  const [closed, setClosed] = useState<Record<string, boolean>>(() => groupsMemo ?? {});
  const searchRef = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);
  useEffect(() => { if (groupsMemo === null) { try { groupsMemo = JSON.parse(read(GROUPS_KEY) || '{}'); } catch { groupsMemo = {}; } setClosed(groupsMemo!); } }, []);
  const toggleGroup = (id: string) => setClosed((c) => { const n = { ...c, [id]: !c[id] }; write(GROUPS_KEY, JSON.stringify(n)); groupsMemo = n; return n; });

  const groups = useMemo(() => buildGroups(siteId, !!user?.isAdmin), [siteId, user?.isAdmin]);
  const term = q.trim().toLowerCase();
  const filtered = useMemo(() => (term ? groups.map((g) => ({ ...g, items: g.items.filter((i) => `${i.label} ${i.keywords ?? ''} ${g.label}`.toLowerCase().includes(term)) })).filter((g) => g.items.length) : groups), [groups, term]);
  const results = filtered.flatMap((g) => g.items);
  // One active item: the first that matches; other Business hub tabs (orders, CRM…) fall back to Websites.
  const activeId = groups.flatMap((g) => g.items).find((i) => matches(i, nav.path))?.id ?? (nav.path.startsWith('/dashboard/sites/') || nav.path.startsWith('/editor/') ? 'websites' : null);
  const isActive = (i: Item) => i.id === activeId;

  // Keep the current page visible in a long sidebar (items can appear later, once the site list loads).
  useEffect(() => { navRef.current?.querySelector('[aria-current=page]')?.scrollIntoView({ block: 'nearest' }); }, [activeId, results.length, collapsed]);

  // "/" or Ctrl/Cmd+K focuses search (desktop).
  useEffect(() => {
    if (mobile) return;
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        if (collapsed) onToggleCollapse?.();
        setTimeout(() => searchRef.current?.focus(), collapsed ? 220 : 0);
      }
    };
    window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f);
  }, [collapsed, onToggleCollapse, mobile]);

  const go = (href: string) => { setQ(''); onNavigate?.(); nav.navigate(href); };
  const siteName = sites?.find((s) => s.id === siteId)?.name;
  const ghost = 'text-ink-faint transition-colors duration-150 hover:bg-stealth-900/[.05] hover:text-ink dark:text-stealth-400 dark:hover:bg-white/[.07] dark:hover:text-white';

  return (
    <div className="flex h-full flex-col">
      {/* Brand + collapse — same height as the top bar so the hairlines line up */}
      <div className={cn('flex h-14 shrink-0 items-center border-b border-line dark:border-white/[.06]', collapsed ? 'justify-center px-2' : 'justify-between pl-4 pr-2.5')}>
        <Link href="/dashboard" onClick={onNavigate} className="flex min-w-0 items-center gap-2.5 rounded-md text-ink outline-none focus-visible:ring-2 focus-visible:ring-venom/60 dark:text-white" aria-label="EWD dashboard">
          <LogoMark size={28} />
          {!collapsed && <span className="truncate text-[14px] font-semibold tracking-[-.01em]">EWD<span className="ml-1.5 font-normal text-ink-muted dark:text-stealth-300">Website Creation</span></span>}
        </Link>
        {mobile ? <button onClick={onNavigate} className={cn('flex h-8 w-8 items-center justify-center rounded-md', ghost)} aria-label="Close menu"><X className="h-[18px] w-[18px]" /></button>
          : !collapsed && <button onClick={onToggleCollapse} className={cn('hidden h-8 w-8 items-center justify-center rounded-md lg:flex', ghost)} aria-label="Collapse sidebar" title="Collapse sidebar"><PanelLeftClose className="h-[17px] w-[17px]" strokeWidth={1.75} /></button>}
      </div>

      {/* Primary action + search */}
      <div className={cn('shrink-0 space-y-2 pt-3', collapsed ? 'px-2' : 'px-3')}>
        <button onClick={() => go('/new')} title={collapsed ? 'New website' : undefined} className={cn('flex h-9 w-full items-center gap-2 rounded-lg bg-venom text-[13px] font-semibold text-stealth outline-none transition-[background-color,transform] duration-150 hover:bg-venom-400 focus-visible:ring-2 focus-visible:ring-venom/60 focus-visible:ring-offset-2 focus-visible:ring-offset-salt-50 active:scale-[.985] dark:focus-visible:ring-offset-stealth', collapsed ? 'justify-center' : 'px-3')}>
          <Plus className="h-4 w-4" strokeWidth={2.25} />{!collapsed && 'New website'}
        </button>
        {collapsed ? (
          <button onClick={() => { onToggleCollapse?.(); setTimeout(() => searchRef.current?.focus(), 220); }} className={cn('flex h-9 w-full items-center justify-center rounded-lg', ghost)} aria-label="Search navigation" title="Search (/)"><Search className="h-4 w-4" strokeWidth={1.75} /></button>
        ) : (
          <label className="group/search flex h-9 items-center gap-2 rounded-lg border border-line bg-white px-2.5 transition-[border-color,box-shadow] duration-150 focus-within:border-stealth-900/30 focus-within:shadow-[0_0_0_3px_rgba(57,255,122,.14)] dark:border-white/[.08] dark:bg-white/[.03] dark:focus-within:border-venom/50">
            <Search className="h-3.5 w-3.5 shrink-0 text-ink-faint" strokeWidth={1.75} />
            <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" aria-label="Search navigation"
              onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) go(results[0].href); if (e.key === 'Escape') { setQ(''); (e.target as HTMLInputElement).blur(); } }}
              className="h-full w-full min-w-0 bg-transparent text-[13px] text-ink placeholder:text-ink-faint focus:outline-none dark:text-white" />
            {q ? <button onClick={() => setQ('')} className="text-ink-faint hover:text-ink dark:hover:text-white" aria-label="Clear search"><X className="h-3.5 w-3.5" /></button>
              : !mobile && <kbd className="hidden rounded border border-line px-1.5 font-mono text-[10px] leading-[16px] text-ink-faint sm:block dark:border-white/10">/</kbd>}
          </label>
        )}
      </div>

      {/* Groups */}
      <nav ref={navRef} className={cn('mt-3 flex-1 overflow-y-auto overflow-x-hidden pb-4 [scrollbar-width:thin] [mask-image:linear-gradient(to_bottom,transparent_0,#000_8px,#000_calc(100%-20px),transparent)]', collapsed ? 'px-2' : 'px-3')} aria-label="Dashboard">
        {term && results.length === 0 && <p className="px-2.5 py-6 text-center text-[13px] text-ink-faint">No matches for “{q}”.</p>}
        {filtered.map((g) => {
          const open = term ? true : !closed[g.id];
          const hasActive = g.items.some(isActive);
          return (
            <div key={g.id} className={cn(collapsed ? 'mb-2 border-t border-line pt-2 first:border-0 first:pt-0 dark:border-white/[.06]' : 'mb-3')}>
              {!collapsed && (
                <button onClick={() => toggleGroup(g.id)} aria-expanded={open} className="group/g flex h-7 w-full items-center gap-1 rounded-md px-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-venom/60">
                  <span className={cn('text-[11px] font-medium uppercase tracking-[.07em] transition-colors duration-150', hasActive ? 'text-ink-soft dark:text-stealth-100' : 'text-ink-faint group-hover/g:text-ink-soft dark:text-stealth-400 dark:group-hover/g:text-stealth-200')}>{g.label}</span>
                  <ChevronDown className={cn('ml-auto h-3 w-3 text-ink-faint opacity-0 transition-[transform,opacity] duration-200 group-hover/g:opacity-100 group-focus-visible/g:opacity-100', !open && '-rotate-90 opacity-100')} />
                </button>
              )}
              {/* Site switcher for site-scoped items */}
              {!collapsed && open && !term && g.id === 'manage' && g.items.some((i) => i.siteTab) && sites && sites.length > 1 && siteId && (
                <SiteSwitcher sites={sites} siteId={siteId} onChange={setSiteId} />
              )}
              <div className={cn('grid transition-[grid-template-rows,opacity] duration-300 ease-out', open || collapsed ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
                <ul className="min-h-0 space-y-px overflow-hidden" {...(!(open || collapsed) ? { inert: true } : {})}>
                  {g.items.map((item) => <NavItem key={item.id} item={item} active={isActive(item)} collapsed={collapsed} onClick={() => { setQ(''); onNavigate?.(); }} />)}
                </ul>
              </div>
            </div>
          );
        })}
        {!collapsed && siteName && !term && (
          <p className="mt-1 px-2.5 text-[11.5px] leading-snug text-ink-faint">Bookings, e-commerce, integrations, analytics and SEO show <span className="font-medium text-ink-soft dark:text-stealth-200">{siteName}</span>.</p>
        )}
      </nav>

      <CreditsCard collapsed={collapsed} />
      <ProfileBar collapsed={collapsed} onSignOut={async () => { await repo.signOut(); set(null); nav.navigate('/'); }} />
      {collapsed && !mobile && (
        <button onClick={onToggleCollapse} className={cn('mx-auto mb-3 hidden h-8 w-8 items-center justify-center rounded-md lg:flex', ghost)} aria-label="Expand sidebar" title="Expand sidebar"><PanelLeftOpen className="h-[17px] w-[17px]" strokeWidth={1.75} /></button>
      )}
    </div>
  );
}

function NavItem({ item, active, collapsed, onClick }: { item: Item; active: boolean; collapsed: boolean; onClick: () => void }) {
  const I = item.icon;
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const show = (e: { currentTarget: HTMLElement }) => { if (!collapsed) return; const r = e.currentTarget.getBoundingClientRect(); setTip({ x: r.right + 10, y: r.top + r.height / 2 }); };
  return (
    <li>
      <Link href={item.href} onClick={() => { setTip(null); onClick(); }} aria-current={active ? 'page' : undefined} aria-label={collapsed ? item.label : undefined}
        onMouseEnter={show} onMouseLeave={() => setTip(null)} onFocus={show} onBlur={() => setTip(null)}
        className={cn('group/item relative flex h-8 items-center gap-2.5 rounded-md text-[13px] outline-none transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-venom/60',
          collapsed ? 'justify-center' : 'px-2.5',
          active ? 'bg-stealth-900/[.06] font-medium text-ink dark:bg-white/[.075] dark:text-white' : 'font-medium text-ink-muted hover:bg-stealth-900/[.04] hover:text-ink dark:text-stealth-300 dark:hover:bg-white/[.05] dark:hover:text-white')}>
        {/* active indicator: a thin accent bar on the edge */}
        <span aria-hidden className={cn('absolute -left-3 top-1/2 w-[2px] -translate-y-1/2 rounded-r-full bg-venom-ink transition-[height,opacity] duration-200 dark:bg-venom', collapsed && '-left-2', active ? 'h-4 opacity-100' : 'h-0 opacity-0')} />
        <I className={cn('h-4 w-4 shrink-0 transition-colors duration-150', active ? 'text-ink dark:text-white' : 'text-ink-faint group-hover/item:text-ink-soft dark:text-stealth-400 dark:group-hover/item:text-stealth-100')} strokeWidth={1.75} />
        {!collapsed && <span className="truncate">{item.label}</span>}
      </Link>
      {collapsed && tip && typeof document !== 'undefined' && createPortal(
        <span role="tooltip" className="pointer-events-none fixed z-[100] -translate-y-1/2 whitespace-nowrap rounded-md border border-white/10 bg-stealth px-2 py-1 text-[12px] font-medium text-white shadow-pop animate-scale-in" style={{ left: tip.x, top: tip.y }}>{item.label}</span>,
        document.body,
      )}
    </li>
  );
}

function SiteSwitcher({ sites, siteId, onChange }: { sites: Site[]; siteId: string; onChange: (id: string) => void }) {
  const nav = useNav();
  return (
    <label className="mx-0 mb-1.5 mt-0.5 flex h-8 items-center gap-2 rounded-md border border-line bg-white px-2.5 text-[12.5px] transition-colors focus-within:border-stealth-900/30 dark:border-white/[.08] dark:bg-white/[.03] dark:focus-within:border-venom/50">
      <Globe className="h-3.5 w-3.5 shrink-0 text-ink-faint" strokeWidth={1.75} />
      <span className="sr-only">Website</span>
      <select value={siteId} onChange={(e) => {
        const id = e.target.value; onChange(id);
        const m = nav.path.match(/^\/dashboard\/sites\/[^/]+(\/.*)?$/);
        if (m) nav.navigate(`/dashboard/sites/${id}${m[1] ?? ''}`);
      }} className="min-w-0 flex-1 cursor-pointer appearance-none truncate bg-transparent font-medium text-ink focus:outline-none dark:text-white" aria-label="Choose website">
        {sites.map((s) => <option key={s.id} value={s.id} className="text-ink">{s.name}</option>)}
      </select>
      <ChevronsUpDown className="h-3 w-3 shrink-0 text-ink-faint" />
    </label>
  );
}

function CreditsCard({ collapsed }: { collapsed: boolean }) {
  const user = useSession((s) => s.user)!;
  const limits = limitsFor(user);
  const plan = PLANS[user.plan];
  const used = user.aiCreditsUsed;
  const total = Math.max(1, limits.aiCreditsPerMonth);
  const left = Math.max(0, total - used);
  const pct = Math.min(100, (used / total) * 100);
  const low = pct >= 80;
  const resets = new Date(new Date(user.aiCreditsPeriodStart).getTime() + 30 * 864e5).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const R = 15, C = 2 * Math.PI * R;
  if (collapsed) return (
    <Link href="/dashboard/billing" className="mx-auto mb-2 flex flex-col items-center gap-0.5 rounded-md p-1 outline-none focus-visible:ring-2 focus-visible:ring-venom/60" title={`${left} of ${total} AI credits left`} aria-label={`${left} AI credits left`}>
      <svg viewBox="0 0 36 36" width={30} height={30} className="-rotate-90" aria-hidden>
        <circle cx="18" cy="18" r={R} fill="none" strokeWidth="3" className="stroke-stealth-900/[.1] dark:stroke-white/10" />
        <circle cx="18" cy="18" r={R} fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (pct / 100)} className={cn('transition-[stroke-dashoffset] duration-700', low ? 'stroke-amber-500' : 'stroke-venom-ink dark:stroke-venom')} />
      </svg>
      <span className="t-num text-[10px] font-medium text-ink-soft dark:text-stealth-200">{left}</span>
    </Link>
  );
  return (
    <div className="mx-3 mb-3 rounded-lg border border-line bg-white p-3 dark:border-white/[.08] dark:bg-white/[.03]">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[12px] font-medium text-ink-soft dark:text-stealth-200">AI credits</span>
        <span className="text-[11px] text-ink-faint">{user.isGuest ? 'Guest' : plan.name}</span>
      </div>
      <div className="t-num mt-1 text-[18px] font-semibold leading-none tracking-[-.02em] text-ink dark:text-white">{left}<span className="ml-1 text-[12px] font-normal tracking-normal text-ink-faint">of {total} left</span></div>
      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-stealth-900/[.08] dark:bg-white/10" role="progressbar" aria-label="AI credits used" aria-valuenow={used} aria-valuemin={0} aria-valuemax={total}><div className={cn('h-full rounded-full transition-[width] duration-700', low ? 'bg-amber-500' : 'bg-venom-ink dark:bg-venom')} style={{ width: `${pct}%` }} /></div>
      <div className="mt-2 flex items-center justify-between text-[11.5px]">
        <span className="text-ink-faint">{user.isGuest ? 'Guest allowance' : `Resets ${resets}`}</span>
        {user.isGuest ? <button onClick={() => openSignup({ reason: 'save' })} className="font-medium text-ink underline underline-offset-2 hover:text-ink-soft dark:text-white">Create account</button>
          : user.plan !== 'business' && <Link href="/dashboard/billing" className="font-medium text-ink underline underline-offset-2 hover:text-ink-soft dark:text-white">{low ? 'Get more' : 'Upgrade'}</Link>}
      </div>
    </div>
  );
}

function ProfileBar({ collapsed, onSignOut }: { collapsed: boolean; onSignOut: () => void }) {
  const user = useSession((s) => s.user)!;
  const { dark, toggle } = useAppTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const f = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', f); document.addEventListener('keydown', k);
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('keydown', k); };
  }, [open]);
  const initial = (user.fullName || user.email || 'G')[0]?.toUpperCase();
  const name = user.isGuest ? 'Guest' : user.fullName || 'Your account';
  const avatar = <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-stealth text-[12.5px] font-semibold text-white ring-1 ring-stealth-900/10 dark:bg-white/10 dark:ring-white/10">{initial}</span>;
  const row = 'flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-[13px] text-ink-soft transition-colors duration-150 hover:bg-stealth-900/[.05] dark:text-stealth-100 dark:hover:bg-white/[.07]';
  const icon = 'h-4 w-4 text-ink-faint';
  return (
    <div ref={ref} className={cn('relative shrink-0 border-t border-line dark:border-white/[.06]', collapsed ? 'flex justify-center py-2.5' : 'p-2')}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" className={cn('flex w-full items-center gap-2.5 rounded-md text-left outline-none transition-colors duration-150 hover:bg-stealth-900/[.045] focus-visible:ring-2 focus-visible:ring-venom/60 dark:hover:bg-white/[.05]', collapsed ? 'w-auto justify-center p-1' : 'p-1.5')} title={collapsed ? name : undefined}>
        {avatar}
        {!collapsed && <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[13px] font-medium text-ink dark:text-white">{name}</span><span className="block truncate text-[11.5px] text-ink-faint">{user.isGuest ? 'Not signed in' : user.email}</span></span>}
        {!collapsed && <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-ink-faint" />}
      </button>
      {open && (
        <div role="menu" className={cn('absolute z-50 min-w-[220px] overflow-hidden rounded-lg border border-line bg-white p-1 shadow-pop animate-scale-in dark:border-white/10 dark:bg-stealth-850', collapsed ? 'bottom-2 left-full ml-2' : 'bottom-full left-2 right-2 mb-1.5')}>
          {!user.isGuest && <div className="px-2 pb-2 pt-1.5"><div className="truncate text-[13px] font-medium text-ink dark:text-white">{name}</div><div className="truncate text-[11.5px] text-ink-faint">{user.email}</div></div>}
          {!user.isGuest && <div className="-mx-1 mb-1 h-px bg-line dark:bg-white/[.07]" />}
          {user.isGuest ? <>
            <button role="menuitem" onClick={() => { setOpen(false); openSignup({ reason: 'general', mode: 'login' }); }} className={row}><LogOut className={cn(icon, 'rotate-180')} />Sign in</button>
            <button role="menuitem" onClick={() => { setOpen(false); openSignup({ reason: 'save' }); }} className={row}><Plus className={icon} />Create free account</button>
          </> : <>
            <Link href="/dashboard/settings" onClick={() => setOpen(false)} role="menuitem" className={row}><Settings className={icon} strokeWidth={1.75} />Settings</Link>
            <Link href="/dashboard/billing" onClick={() => setOpen(false)} role="menuitem" className={row}><CreditCard className={icon} strokeWidth={1.75} />Billing</Link>
          </>}
          <button role="menuitem" onClick={toggle} className={row}>{dark ? <Sun className={icon} /> : <Moon className={icon} />}{dark ? 'Light mode' : 'Dark mode'}</button>
          {!user.isGuest && <><div className="-mx-1 my-1 h-px bg-line dark:bg-white/[.07]" /><button role="menuitem" onClick={() => { setOpen(false); onSignOut(); }} className={cn(row, 'text-red-600 hover:bg-red-500/[.08] dark:text-red-400')}><LogOut className="h-4 w-4" />Sign out</button></>}
        </div>
      )}
    </div>
  );
}
