'use client';
import {
  BarChart3, Blocks, CalendarDays, ChevronDown, ChevronsLeft, ChevronsRight, CreditCard, Globe, Image as ImageIcon, Inbox, LayoutGrid, LayoutTemplate,
  LifeBuoy, LogOut, Moon, Plus, Search, Settings, Gauge, ShieldCheck, ShoppingBag, Sparkles, Sun, UsersRound, X, type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { PLANS, limitsFor } from '@/core/plans';
import type { Site } from '@/core/types';
import { repo } from '@/data';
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
  const [sites, setSites] = useState<Site[] | null>(null);
  const [siteId, setSiteId] = useState<string | null>(() => read(SITE_KEY));
  useEffect(() => { if (!user) return; repo.listSites().then(setSites).catch(() => setSites([])); }, [user]);
  const fromPath = path.match(/^\/dashboard\/sites\/([^/]+)/)?.[1] ?? path.match(/^\/editor\/([^/]+)/)?.[1] ?? null;
  useEffect(() => { if (fromPath) { setSiteId(fromPath); write(SITE_KEY, fromPath); } }, [fromPath]);
  const valid = sites?.find((s) => s.id === siteId) ? siteId : sites?.[0]?.id ?? null;
  return { sites, siteId: valid, setSiteId: (id: string) => { setSiteId(id); write(SITE_KEY, id); } };
}

export function useSidebarCollapsed() {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => { setCollapsed(read(COLLAPSE_KEY) === '1'); }, []);
  return { collapsed, toggle: () => setCollapsed((c) => { write(COLLAPSE_KEY, c ? '0' : '1'); return !c; }) };
}

export function Sidebar({ collapsed = false, onToggleCollapse, onNavigate, mobile }: { collapsed?: boolean; onToggleCollapse?: () => void; onNavigate?: () => void; mobile?: boolean }) {
  const { user, set } = useSession();
  const nav = useNav();
  const { sites, siteId, setSiteId } = useCurrentSite();
  const [q, setQ] = useState('');
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => { try { setClosed(JSON.parse(read(GROUPS_KEY) || '{}')); } catch { /* ignore */ } }, []);
  const toggleGroup = (id: string) => setClosed((c) => { const n = { ...c, [id]: !c[id] }; write(GROUPS_KEY, JSON.stringify(n)); return n; });

  const groups = useMemo(() => buildGroups(siteId, !!user?.isAdmin), [siteId, user?.isAdmin]);
  const term = q.trim().toLowerCase();
  const filtered = useMemo(() => (term ? groups.map((g) => ({ ...g, items: g.items.filter((i) => `${i.label} ${i.keywords ?? ''} ${g.label}`.toLowerCase().includes(term)) })).filter((g) => g.items.length) : groups), [groups, term]);
  const results = filtered.flatMap((g) => g.items);
  // One active item: the first that matches; other Business hub tabs (orders, CRM…) fall back to Websites.
  const activeId = groups.flatMap((g) => g.items).find((i) => matches(i, nav.path))?.id ?? (nav.path.startsWith('/dashboard/sites/') || nav.path.startsWith('/editor/') ? 'websites' : null);
  const isActive = (i: Item) => i.id === activeId;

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

  return (
    <div className="flex h-full flex-col">
      {/* Brand + collapse */}
      <div className={cn('flex h-16 shrink-0 items-center', collapsed ? 'justify-center px-2' : 'justify-between px-4')}>
        <Link href="/dashboard" onClick={onNavigate} className="group/brand flex min-w-0 items-center gap-2.5 text-ink dark:text-white" aria-label="EWD dashboard">
          <LogoMark size={32} className="transition-transform duration-500 group-hover/brand:rotate-[-8deg]" />
          {!collapsed && <span className="truncate text-[15px] font-semibold tracking-[-.02em]">EWD<span className="ml-1.5 font-normal text-ink-muted dark:text-stealth-300">Website Creation</span></span>}
        </Link>
        {mobile ? <button onClick={onNavigate} className="rounded-lg p-1.5 text-ink-muted hover:bg-stealth-900/[.05] dark:text-stealth-300 dark:hover:bg-white/[.06]" aria-label="Close menu"><X className="h-5 w-5" /></button>
          : !collapsed && <button onClick={onToggleCollapse} className="hidden h-7 w-7 items-center justify-center rounded-md text-ink-faint transition hover:bg-stealth-900/[.05] hover:text-ink lg:flex dark:hover:bg-white/[.07] dark:hover:text-white" aria-label="Collapse sidebar" title="Collapse sidebar"><ChevronsLeft className="h-4 w-4" /></button>}
      </div>

      {/* Primary action + search */}
      <div className={cn('shrink-0 space-y-2.5', collapsed ? 'px-2' : 'px-3')}>
        <button onClick={() => go('/new')} title={collapsed ? 'New website' : undefined} className={cn('group/new relative flex h-10 w-full items-center gap-2 overflow-hidden rounded-full bg-venom font-semibold text-stealth shadow-glow transition hover:bg-venom-400 active:scale-[.98]', collapsed ? 'justify-center' : 'px-4 text-[13.5px]')}>
          <Plus className="h-4 w-4 transition-transform duration-300 group-hover/new:rotate-90" />{!collapsed && 'New website'}
          <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/40 opacity-0 transition-all duration-700 group-hover/new:left-[110%] group-hover/new:opacity-100" />
        </button>
        {collapsed ? (
          <button onClick={() => { onToggleCollapse?.(); setTimeout(() => searchRef.current?.focus(), 220); }} className="flex h-10 w-full items-center justify-center rounded-xl text-ink-muted transition hover:bg-stealth-900/[.05] hover:text-ink dark:text-stealth-300 dark:hover:bg-white/[.06] dark:hover:text-white" aria-label="Search navigation" title="Search (/)"><Search className="h-4 w-4" /></button>
        ) : (
          <label className="group/search flex h-9 items-center gap-2 rounded-xl border border-line bg-white px-3 transition focus-within:border-venom/60 focus-within:shadow-[0_0_0_3px_rgba(57,255,122,.14)] dark:border-white/[.08] dark:bg-white/[.03]">
            <Search className="h-3.5 w-3.5 shrink-0 text-ink-faint group-focus-within/search:text-venom-ink" />
            <input ref={searchRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" aria-label="Search navigation"
              onKeyDown={(e) => { if (e.key === 'Enter' && results[0]) go(results[0].href); if (e.key === 'Escape') { setQ(''); (e.target as HTMLInputElement).blur(); } }}
              className="h-full w-full min-w-0 bg-transparent text-[13px] text-ink placeholder:text-ink-faint focus:outline-none dark:text-white" />
            {q ? <button onClick={() => setQ('')} className="text-ink-faint hover:text-ink dark:hover:text-white" aria-label="Clear search"><X className="h-3.5 w-3.5" /></button>
              : !mobile && <kbd className="hidden rounded border border-line px-1.5 font-mono text-[10px] text-ink-faint sm:block dark:border-white/10">/</kbd>}
          </label>
        )}
      </div>

      {/* Groups */}
      <nav className={cn('mt-4 flex-1 overflow-y-auto overflow-x-hidden pb-6 [scrollbar-width:thin] [mask-image:linear-gradient(to_bottom,transparent_0,#000_10px,#000_calc(100%-28px),transparent)]', collapsed ? 'px-2' : 'px-3')} aria-label="Dashboard">
        {term && results.length === 0 && <p className="px-2.5 py-6 text-center text-[13px] text-ink-faint">No matches for “{q}”.</p>}
        {filtered.map((g) => {
          const open = term ? true : !closed[g.id];
          const hasActive = g.items.some(isActive);
          return (
            <div key={g.id} className={cn(collapsed ? 'mb-3 border-t border-line pt-3 first:border-0 first:pt-0 dark:border-white/[.06]' : 'mb-2')}>
              {!collapsed && (
                <button onClick={() => toggleGroup(g.id)} aria-expanded={open} className="group/g flex h-7 w-full items-center gap-2 rounded-md px-2.5 text-left">
                  <span className={cn('t-label text-[10.5px] transition-colors group-hover/g:text-ink-soft dark:group-hover/g:text-stealth-100', hasActive ? 'text-venom-ink dark:text-venom' : 'dark:text-stealth-400')}>{g.label}</span>
                  <ChevronDown className={cn('ml-auto h-3.5 w-3.5 text-ink-faint transition-transform duration-300', !open && '-rotate-90')} />
                </button>
              )}
              {/* Site switcher for site-scoped items */}
              {!collapsed && open && !term && g.id === 'manage' && g.items.some((i) => i.siteTab) && sites && sites.length > 1 && siteId && (
                <SiteSwitcher sites={sites} siteId={siteId} onChange={setSiteId} />
              )}
              <div className={cn('grid transition-[grid-template-rows,opacity] duration-300 ease-out', open || collapsed ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
                <ul className="min-h-0 space-y-0.5 overflow-hidden" {...(!(open || collapsed) ? { inert: true } : {})}>
                  {g.items.map((item) => <NavItem key={item.id} item={item} active={isActive(item)} collapsed={collapsed} onClick={() => { setQ(''); onNavigate?.(); }} />)}
                </ul>
              </div>
            </div>
          );
        })}
        {!collapsed && siteName && !term && (
          <p className="mt-1 px-2.5 text-[11px] leading-snug text-ink-faint">Bookings, e-commerce, integrations, analytics and SEO show <span className="font-medium text-ink-soft dark:text-stealth-200">{siteName}</span>.</p>
        )}
      </nav>

      <CreditsCard collapsed={collapsed} />
      <ProfileBar collapsed={collapsed} onSignOut={async () => { await repo.signOut(); set(null); nav.navigate('/'); }} />
      {collapsed && !mobile && (
        <button onClick={onToggleCollapse} className="mx-auto mb-3 hidden h-8 w-8 items-center justify-center rounded-md text-ink-faint transition hover:bg-stealth-900/[.05] hover:text-ink lg:flex dark:hover:bg-white/[.07] dark:hover:text-white" aria-label="Expand sidebar" title="Expand sidebar"><ChevronsRight className="h-4 w-4" /></button>
      )}
    </div>
  );
}

function NavItem({ item, active, collapsed, onClick }: { item: Item; active: boolean; collapsed: boolean; onClick: () => void }) {
  const I = item.icon;
  const [tip, setTip] = useState<{ x: number; y: number } | null>(null);
  const show = (e: { currentTarget: HTMLElement }) => { if (!collapsed) return; const r = e.currentTarget.getBoundingClientRect(); setTip({ x: r.right + 12, y: r.top + r.height / 2 }); };
  return (
    <li>
      <Link href={item.href} onClick={() => { setTip(null); onClick(); }} aria-current={active ? 'page' : undefined} aria-label={collapsed ? item.label : undefined}
        onMouseEnter={show} onMouseLeave={() => setTip(null)} onFocus={show} onBlur={() => setTip(null)}
        className={cn('group/item relative flex h-9 items-center gap-3 rounded-xl text-[13.5px] font-medium outline-none transition-[background-color,color] duration-200 focus-visible:ring-2 focus-visible:ring-venom/60',
          collapsed ? 'justify-center' : 'px-2.5',
          active ? 'bg-[linear-gradient(90deg,rgba(57,255,122,.14),rgba(57,255,122,.03))] text-ink dark:text-white' : 'text-ink-muted hover:bg-stealth-900/[.045] hover:text-ink dark:text-stealth-300 dark:hover:bg-white/[.045] dark:hover:text-white')}>
        {/* active indicator */}
        <span aria-hidden className={cn('absolute left-0 top-1/2 w-[3px] -translate-y-1/2 rounded-r-full bg-venom shadow-[0_0_10px_rgba(57,255,122,.8)] transition-all duration-300', active ? 'h-5 opacity-100' : 'h-0 opacity-0')} />
        <I className={cn('h-[18px] w-[18px] shrink-0 transition-transform duration-200 group-hover/item:scale-110', active ? 'text-venom-ink dark:text-venom' : 'text-ink-faint group-hover/item:text-ink-soft dark:text-stealth-400 dark:group-hover/item:text-white')} strokeWidth={1.9} />
        {!collapsed && <span className="truncate transition-transform duration-200 group-hover/item:translate-x-0.5">{item.label}</span>}
      </Link>
      {collapsed && tip && typeof document !== 'undefined' && createPortal(
        <span role="tooltip" className="pointer-events-none fixed z-[100] -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-stealth px-2.5 py-1.5 text-[12px] font-medium text-white shadow-pop animate-scale-in" style={{ left: tip.x, top: tip.y }}>{item.label}</span>,
        document.body,
      )}
    </li>
  );
}

function SiteSwitcher({ sites, siteId, onChange }: { sites: Site[]; siteId: string; onChange: (id: string) => void }) {
  const nav = useNav();
  return (
    <label className="mx-2.5 mb-1.5 mt-0.5 flex items-center gap-2 rounded-lg border border-line bg-white px-2 py-1 text-[12px] dark:border-white/[.08] dark:bg-white/[.03]">
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-venom shadow-[0_0_6px_rgba(57,255,122,.8)]" />
      <span className="sr-only">Website</span>
      <select value={siteId} onChange={(e) => {
        const id = e.target.value; onChange(id);
        const m = nav.path.match(/^\/dashboard\/sites\/[^/]+(\/.*)?$/);
        if (m) nav.navigate(`/dashboard/sites/${id}${m[1] ?? ''}`);
      }} className="min-w-0 flex-1 cursor-pointer appearance-none truncate bg-transparent font-medium text-ink focus:outline-none dark:text-white" aria-label="Choose website">
        {sites.map((s) => <option key={s.id} value={s.id} className="text-ink">{s.name}</option>)}
      </select>
      <ChevronDown className="h-3 w-3 shrink-0 text-ink-faint" />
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
  const ring = (size: number) => (
    <svg viewBox="0 0 36 36" width={size} height={size} className="shrink-0 -rotate-90" aria-hidden>
      <circle cx="18" cy="18" r={R} fill="none" strokeWidth="3.5" className="stroke-stealth-900/[.08] dark:stroke-white/10" />
      <circle cx="18" cy="18" r={R} fill="none" strokeWidth="3.5" strokeLinecap="round" stroke={low ? '#F59E0B' : 'url(#credit-grad)'} strokeDasharray={C} strokeDashoffset={C * (pct / 100)} className="transition-[stroke-dashoffset] duration-700" style={{ filter: low ? undefined : 'drop-shadow(0 0 3px rgba(57,255,122,.6))' }} />
      <defs><linearGradient id="credit-grad" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stopColor="#6BFF9C" /><stop offset="1" stopColor="#1FE064" /></linearGradient></defs>
    </svg>
  );
  if (collapsed) return <Link href="/dashboard/billing" className="mx-auto mb-2 flex flex-col items-center gap-0.5" title={`${left} of ${total} AI credits left`} aria-label={`${left} AI credits left`}>{ring(34)}<span className="t-num text-[10px] font-semibold text-ink-soft dark:text-stealth-200">{left}</span></Link>;
  return (
    <div className="relative mx-3 mb-3 overflow-hidden rounded-2xl border border-line bg-white p-3.5 dark:border-white/[.08] dark:bg-stealth-900 dark:bg-[linear-gradient(150deg,rgba(38,45,43,.65),rgba(17,21,19,.9))]">
      <div aria-hidden className="pointer-events-none absolute -right-6 -top-8 h-20 w-20 rounded-full bg-[radial-gradient(closest-side,rgba(57,255,122,.22),transparent)]" />
      <div className="relative flex items-center gap-3">
        {ring(44)}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-muted dark:text-stealth-300"><Sparkles className="h-3 w-3 text-venom-ink" />AI credits</div>
          <div className="t-num mt-0.5 text-[15px] font-semibold leading-tight text-ink dark:text-white">{left}<span className="text-[12px] font-normal text-ink-faint"> / {total} left</span></div>
        </div>
        <span className={cn('rounded-full px-2 py-0.5 text-[10.5px] font-semibold', user.isGuest ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'bg-venom/15 text-venom-ink')}>{user.isGuest ? 'Guest' : plan.name}</span>
      </div>
      <div className="relative mt-3 flex items-center justify-between text-[11.5px]">
        <span className="text-ink-faint">{user.isGuest ? 'Guest allowance' : `Resets ${resets}`}</span>
        {user.isGuest ? <button onClick={() => openSignup({ reason: 'save' })} className="font-semibold text-venom-ink hover:underline">Create account</button>
          : user.plan !== 'business' && <Link href="/dashboard/billing" className="font-semibold text-venom-ink hover:underline">{low ? 'Get more' : 'Upgrade'}</Link>}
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
  const avatar = (
    <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full p-[1.5px]" style={{ background: 'conic-gradient(from 200deg,#39FF7A,#8C9592,#1FE064,#39FF7A)' }}>
      <span className="flex h-full w-full items-center justify-center rounded-full bg-stealth text-[13px] font-semibold text-white">{initial}</span>
      {!user.isGuest && <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-venom dark:border-stealth" />}
    </span>
  );
  const menu: [string, ReactNode, () => void][] = user.isGuest
    ? [['Sign in', <LogOut key="i" className="h-4 w-4 rotate-180" />, () => openSignup({ reason: 'general', mode: 'login' })], ['Create free account', <Plus key="p" className="h-4 w-4" />, () => openSignup({ reason: 'save' })]]
    : [['Settings', <Settings key="s" className="h-4 w-4" />, () => {}], ['Billing', <CreditCard key="b" className="h-4 w-4" />, () => {}], ['Sign out', <LogOut key="o" className="h-4 w-4" />, onSignOut]];
  return (
    <div ref={ref} className={cn('relative shrink-0 border-t border-line dark:border-white/[.06]', collapsed ? 'flex justify-center py-3' : 'px-3 py-2.5')}>
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" className={cn('flex w-full items-center gap-2.5 rounded-xl text-left transition hover:bg-stealth-900/[.04] dark:hover:bg-white/[.04]', collapsed ? 'w-auto justify-center p-1' : 'p-1.5')} title={collapsed ? name : undefined}>
        {avatar}
        {!collapsed && <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[13px] font-semibold text-ink dark:text-white">{name}</span><span className="block truncate text-[11.5px] text-ink-faint">{user.isGuest ? 'Not signed in' : user.email}</span></span>}
        {!collapsed && <ChevronDown className={cn('h-4 w-4 text-ink-faint transition-transform', open && 'rotate-180')} />}
      </button>
      {open && (
        <div role="menu" className={cn('absolute z-50 min-w-[210px] overflow-hidden rounded-xl border border-line bg-white p-1 shadow-pop animate-scale-in dark:border-white/10 dark:bg-stealth-850', collapsed ? 'bottom-2 left-full ml-2' : 'bottom-full left-3 right-3 mb-2')}>
          <button role="menuitem" onClick={toggle} className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-ink-soft hover:bg-stealth-900/[.05] dark:text-stealth-100 dark:hover:bg-white/[.06]">{dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}{dark ? 'Light mode' : 'Dark mode'}</button>
          {menu.map(([label, icon, act]) => label === 'Settings' || label === 'Billing'
            ? <Link key={label} href={label === 'Settings' ? '/dashboard/settings' : '/dashboard/billing'} onClick={() => setOpen(false)} role="menuitem" className="flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] text-ink-soft hover:bg-stealth-900/[.05] dark:text-stealth-100 dark:hover:bg-white/[.06]">{icon}{label}</Link>
            : <button key={label} role="menuitem" onClick={() => { setOpen(false); act(); }} className={cn('flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-[13px] hover:bg-stealth-900/[.05] dark:hover:bg-white/[.06]', label === 'Sign out' ? 'text-red-600 dark:text-red-400' : 'text-ink-soft dark:text-stealth-100')}>{icon}{label}</button>)}
        </div>
      )}
    </div>
  );
}
