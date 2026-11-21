'use client';
import { Menu } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { AccountGate, GuestBanner } from '@/ui/guest';
import { repo } from '@/data';
import { Link, useNav } from '@/lib/nav';
import { DemoBanner, RequireAuth, useSession } from '@/ui/brand';
import { cn } from '@/ui/kit';
import { Sidebar, useSidebarCollapsed } from './sidebar';

export function DashboardLayout({ children, title, actions, accountOnly, guestNotice = true }: { children: ReactNode; title?: string; actions?: ReactNode; accountOnly?: { title: string; body: string }; guestNotice?: boolean }) {
  return <RequireAuth><Shell title={title} actions={actions} accountOnly={accountOnly} guestNotice={guestNotice}>{children}</Shell></RequireAuth>;
}

function Shell({ children, title, actions, accountOnly, guestNotice }: { children: ReactNode; title?: string; actions?: ReactNode; accountOnly?: { title: string; body: string }; guestNotice: boolean }) {
  const { user } = useSession();
  const nav = useNav();
  const [open, setOpen] = useState(false);
  const { collapsed, toggle } = useSidebarCollapsed();
  const top = repo.mode === 'demo' && !user!.isGuest ? 32 : 0;
  // Mobile drawer: close on route change and Escape; lock page scroll while open.
  useEffect(() => { setOpen(false); }, [nav.path]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', k);
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [open]);
  return (
    <div className="min-h-screen bg-salt text-ink dark:bg-stealth dark:text-salt">
      {!user!.isGuest && <DemoBanner />}
      {/* Desktop sidebar (collapsible) */}
      <aside className={cn('fixed bottom-0 left-0 z-40 hidden border-r border-line bg-salt-50/80 backdrop-blur-xl transition-[width] duration-300 ease-out dark:border-white/[.06] dark:bg-[linear-gradient(180deg,#0E1211,#0A0D0C)] lg:block', collapsed ? 'w-[76px]' : 'w-[264px]')} style={{ top }}>
        <Sidebar collapsed={collapsed} onToggleCollapse={toggle} />
      </aside>
      {/* Mobile slide-out */}
      <div className={cn('fixed inset-0 z-50 lg:hidden', open ? 'pointer-events-auto' : 'pointer-events-none')} aria-hidden={!open}>
        <div className={cn('absolute inset-0 bg-stealth/60 backdrop-blur-sm transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')} onClick={() => setOpen(false)} />
        <aside role="dialog" aria-modal="true" aria-label="Navigation" className={cn('absolute bottom-0 left-0 top-0 w-[86vw] max-w-[320px] border-r border-line bg-salt shadow-pop transition-transform duration-300 ease-[cubic-bezier(.2,.7,.2,1)] dark:border-white/[.06] dark:bg-[linear-gradient(180deg,#0E1211,#0A0D0C)]', open ? 'translate-x-0' : '-translate-x-full')}>
          {open && <Sidebar mobile onNavigate={() => setOpen(false)} />}
        </aside>
      </div>
      <div className={cn('transition-[padding] duration-300 ease-out', collapsed ? 'lg:pl-[76px]' : 'lg:pl-[264px]')}>
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-salt/80 px-5 backdrop-blur-xl dark:border-white/[.06] dark:bg-stealth/80 sm:px-8">
          <button className="-ml-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted transition hover:bg-stealth-900/[.05] lg:hidden dark:text-stealth-200 dark:hover:bg-white/[.06]" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><Menu className="h-5 w-5" /></button>
          {title && <div className="flex min-w-0 items-center gap-2 text-[13.5px]"><span className="hidden text-ink-faint sm:inline dark:text-stealth-400">{sectionOf(nav.path)}</span><span className="hidden text-line-strong sm:inline dark:text-white/20">/</span><h1 className="truncate font-semibold text-ink dark:text-white">{title}</h1></div>}
          <div className="ml-auto flex items-center gap-2">{actions}</div>
        </header>
        {guestNotice && <GuestBanner className="sticky top-14 z-20" />}
        <main className="mx-auto max-w-[1180px] px-5 py-10 animate-fade-up sm:px-10">{accountOnly && user!.isGuest ? <AccountGate title={accountOnly.title} body={accountOnly.body} /> : children}</main>
      </div>
    </div>
  );
}

const sectionOf = (p: string) => p.startsWith('/admin') ? 'Admin' : /^\/dashboard\/(billing|settings)/.test(p) ? 'Account' : /^\/dashboard\/(forms|domains|team)/.test(p) ? 'Manage' : 'Workspace';
