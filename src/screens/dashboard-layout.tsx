'use client';
import { LayoutTemplate, ShieldCheck, UsersRound, CreditCard, Globe, Image as ImageIcon, Inbox, LayoutGrid, LogOut, Menu, Plus, Settings, Sparkles, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { PLANS, limitsFor } from '@/core/plans';
import { AccountGate, GuestBanner, openSignup } from '@/ui/guest';
import { repo } from '@/data';
import { Link, useNav } from '@/lib/nav';
import { DemoBanner, Logo, RequireAuth, ThemeToggle, useSession } from '@/ui/brand';
import { Badge, Button, cn } from '@/ui/kit';

const NAV_GROUPS: { label: string; items: { href: string; label: string; icon: typeof LayoutGrid }[] }[] = [
  { label: 'Workspace', items: [{ href: '/dashboard', label: 'Websites', icon: LayoutGrid }, { href: '/templates', label: 'Templates', icon: LayoutTemplate }, { href: '/dashboard/media', label: 'Media', icon: ImageIcon }] },
  { label: 'Manage', items: [{ href: '/dashboard/forms', label: 'Form inbox', icon: Inbox }, { href: '/dashboard/domains', label: 'Domains', icon: Globe }, { href: '/dashboard/team', label: 'Team', icon: UsersRound }] },
  { label: 'Account', items: [{ href: '/dashboard/billing', label: 'Plan & billing', icon: CreditCard }, { href: '/dashboard/settings', label: 'Settings', icon: Settings }] },
];
const groupOf = (path: string) => NAV_GROUPS.find((g) => g.items.some((i) => (i.href === '/dashboard' ? path === '/dashboard' || path.startsWith('/dashboard/sites') : path.startsWith(i.href))))?.label ?? (path.startsWith('/admin') ? 'Admin' : 'Workspace');

export function DashboardLayout({ children, title, actions, accountOnly }: { children: ReactNode; title?: string; actions?: ReactNode; accountOnly?: { title: string; body: string } }) {
  return <RequireAuth><Shell title={title} actions={actions} accountOnly={accountOnly}>{children}</Shell></RequireAuth>;
}

function Shell({ children, title, actions, accountOnly }: { children: ReactNode; title?: string; actions?: ReactNode; accountOnly?: { title: string; body: string } }) {
  const { user, set } = useSession();
  const nav = useNav();
  const [open, setOpen] = useState(false);
  const plan = PLANS[user!.plan];
  const limits = limitsFor(user);
  const used = user!.aiCreditsUsed;
  const pct = Math.min(100, (used / limits.aiCreditsPerMonth) * 100);
  const groups = [...NAV_GROUPS, ...(user?.isAdmin ? [{ label: 'Admin', items: [{ href: '/admin/templates', label: 'Template manager', icon: ShieldCheck }] }] : [])];
  const near = pct >= 80;
  const side = (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between px-4"><Link href="/dashboard" className="text-ink dark:text-white"><Logo /></Link><button className="rounded-md p-1 text-ink-muted lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button></div>
      <div className="px-3 pt-1"><Button variant="accent" className="w-full justify-start !rounded-full font-semibold shadow-glow" onClick={() => { setOpen(false); nav.navigate('/new'); }} icon={<Plus className="h-4 w-4" />}>New website</Button></div>
      <nav className="mt-4 flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label="Dashboard">
        {groups.map((g) => (
          <div key={g.label}>
            <div className="t-label mb-1 px-2.5 text-[10.5px] dark:text-denim-400">{g.label}</div>
            <div className="space-y-px">
              {g.items.map(({ href, label, icon: I }) => {
                const active = href === '/dashboard' ? nav.path === '/dashboard' || nav.path.startsWith('/dashboard/sites') : nav.path.startsWith(href);
                return <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? 'page' : undefined} className={cn('group flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13.5px] font-medium transition-colors', active ? 'bg-white text-ink shadow-[0_1px_2px_rgba(11,23,38,.06),0_0_0_1px_rgba(11,23,38,.05)] dark:bg-white/[.08] dark:text-white dark:shadow-none' : 'text-ink-muted hover:bg-denim-900/[.04] hover:text-ink dark:text-denim-300 dark:hover:bg-white/[.04] dark:hover:text-white')}><I className={cn('h-4 w-4 shrink-0', active ? 'text-ink dark:text-white' : 'text-ink-faint group-hover:text-ink-soft dark:text-denim-400')} strokeWidth={1.85} />{label}</Link>;
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="mx-3 mb-3 rounded-xl border border-line bg-white p-3.5 dark:border-line-dark dark:bg-white/[.03]">
        <div className="flex items-center justify-between"><span className="text-xs font-medium text-ink-soft dark:text-denim-100">AI credits</span><Badge tone={user!.isGuest ? 'warning' : 'neutral'}>{user!.isGuest ? 'Guest' : plan.name}</Badge></div>
        <div className="t-num mt-2 text-[13px] text-ink dark:text-white"><span className="font-semibold">{used}</span><span className="text-ink-faint"> / {limits.aiCreditsPerMonth}</span></div>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-salt-200 dark:bg-white/10"><div className={cn('h-full rounded-full transition-all', near ? 'bg-kumquat' : 'bg-denim-600 dark:bg-denim-200')} style={{ width: `${Math.max(2, pct)}%` }} /></div>
        <div className="mt-2.5 flex items-center justify-between text-xs">
          <span className="text-ink-faint">{user!.isGuest ? 'Guest allowance' : 'Resets monthly'}</span>
          {user!.isGuest ? <button onClick={() => openSignup({ reason: 'save' })} className="font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white">Create account</button> : user!.plan !== 'business' && <Link href="/dashboard/billing" className="font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30">Upgrade</Link>}
        </div>
      </div>
      <div className="flex items-center gap-2.5 border-t border-line px-3 py-2.5 dark:border-line-dark">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-denim-900 text-[12px] font-semibold text-white dark:bg-salt dark:text-denim-900">{(user!.fullName || user!.email || 'G')[0]?.toUpperCase()}</div>
        <div className="min-w-0 flex-1 leading-tight"><div className="truncate text-[13px] font-medium">{user!.isGuest ? 'Guest' : user!.fullName || 'Your account'}</div><div className="truncate text-xs text-ink-faint">{user!.isGuest ? 'Not signed in' : user!.email}</div></div>
        <ThemeToggle />
        {user!.isGuest ? <button onClick={() => openSignup({ reason: 'general', mode: 'login' })} className="rounded-md px-2 py-1 text-xs font-medium text-ink hover:bg-denim-900/[.05] dark:text-white dark:hover:bg-white/[.06]">Sign in</button> : <button onClick={async () => { await repo.signOut(); set(null); nav.navigate('/'); }} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-faint hover:bg-denim-900/[.06] hover:text-ink dark:hover:bg-white/[.07] dark:hover:text-white" aria-label="Sign out" title="Sign out"><LogOut className="h-4 w-4" /></button>}
      </div>
    </div>
  );
  return (
    <div className="min-h-screen bg-salt text-ink dark:bg-denim-950 dark:text-salt">
      {!user!.isGuest && <DemoBanner />}
      <aside className="fixed bottom-0 left-0 top-0 hidden w-60 border-r border-line bg-salt-50/60 dark:border-line-dark dark:bg-denim-950 lg:block" style={{ top: repo.mode === 'demo' && !user!.isGuest ? 32 : 0 }}>{side}</aside>
      {open && <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-denim-950/45" onClick={() => setOpen(false)} /><aside className="absolute bottom-0 left-0 top-0 w-72 border-r border-line bg-salt animate-fade-up dark:border-line-dark dark:bg-denim-950">{side}</aside></div>}
      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-salt/90 px-5 backdrop-blur-md dark:border-line-dark dark:bg-denim-950/90 sm:px-8">
          <button className="-ml-1 rounded-md p-1 text-ink-muted lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></button>
          {title && <div className="flex min-w-0 items-center gap-2 text-[13.5px]"><span className="hidden text-ink-faint sm:inline dark:text-denim-400">{groupOf(nav.path)}</span><span className="hidden text-line-strong sm:inline dark:text-white/20">/</span><h1 className="truncate font-semibold text-ink dark:text-white">{title}</h1></div>}
          <div className="ml-auto flex items-center gap-2">{actions}</div>
        </header>
        <GuestBanner className="sticky top-14 z-20" />
        <main className="mx-auto max-w-[1180px] px-5 py-10 animate-fade-up sm:px-10">{accountOnly && user!.isGuest ? <AccountGate title={accountOnly.title} body={accountOnly.body} /> : children}</main>
      </div>
    </div>
  );
}
