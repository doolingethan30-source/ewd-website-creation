'use client';
import { CircleHelp, Menu } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { AccountGate, GuestBanner } from '@/ui/guest';
import { repo } from '@/data';
import { Link, useNav } from '@/lib/nav';
import { DemoBanner, LogoMark, RequireAuth, ThemeToggle, useSession } from '@/ui/brand';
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
      <aside className={cn('fixed bottom-0 left-0 z-40 hidden border-r border-line bg-salt-50 transition-[width] duration-300 ease-[cubic-bezier(.2,.7,.2,1)] dark:border-white/[.06] dark:bg-[#0B0E0D] lg:block', collapsed ? 'w-[64px]' : 'w-[248px]')} style={{ top }}>
        <Sidebar collapsed={collapsed} onToggleCollapse={toggle} />
      </aside>
      {/* Mobile slide-out */}
      <div className={cn('fixed inset-0 z-50 lg:hidden', open ? 'pointer-events-auto' : 'pointer-events-none')} aria-hidden={!open}>
        <div className={cn('absolute inset-0 bg-stealth/55 backdrop-blur-[2px] transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')} onClick={() => setOpen(false)} />
        <aside role="dialog" aria-modal="true" aria-label="Navigation" className={cn('absolute bottom-0 left-0 top-0 w-[84vw] max-w-[300px] border-r border-line bg-salt-50 shadow-pop transition-transform duration-300 ease-[cubic-bezier(.2,.7,.2,1)] dark:border-white/[.06] dark:bg-[#0B0E0D]', open ? 'translate-x-0' : '-translate-x-full')}>
          {open && <Sidebar mobile onNavigate={() => setOpen(false)} />}
        </aside>
      </div>
      <div className={cn('transition-[padding] duration-300 ease-out', collapsed ? 'lg:pl-[64px]' : 'lg:pl-[248px]')}>
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-line bg-salt/85 px-4 backdrop-blur-md dark:border-white/[.06] dark:bg-stealth/85 sm:px-8">
          <button className="-ml-1.5 inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-stealth-900/[.05] hover:text-ink lg:hidden dark:text-stealth-200 dark:hover:bg-white/[.07] dark:hover:text-white" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}><Menu className="h-[18px] w-[18px]" strokeWidth={1.75} /></button>
          <Link href="/dashboard" className="mr-1 lg:hidden" aria-label="EWD dashboard"><LogoMark size={24} /></Link>
          {title && <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]"><span className="hidden text-ink-faint sm:inline dark:text-stealth-400">{sectionOf(nav.path)}</span><span aria-hidden className="hidden text-ink-faint/60 sm:inline dark:text-white/20">/</span><h1 aria-current="page" className="truncate text-[13.5px] font-semibold text-ink dark:text-white">{title}</h1></nav>}
          <div className="ml-auto flex items-center gap-1">
            {actions}
            <Link href="/help" aria-label="Help centre" title="Help centre" className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted transition-colors duration-150 hover:bg-stealth-900/[.05] hover:text-ink dark:text-stealth-200 dark:hover:bg-white/[.07] dark:hover:text-white"><CircleHelp className="h-[17px] w-[17px]" strokeWidth={1.75} /></Link>
            <ThemeToggle />
          </div>
        </header>
        {guestNotice && <GuestBanner className="sticky top-14 z-20" />}
        <main className="mx-auto max-w-[1180px] px-5 py-10 animate-fade-up sm:px-10">{accountOnly && user!.isGuest ? <AccountGate title={accountOnly.title} body={accountOnly.body} /> : children}</main>
      </div>
    </div>
  );
}

const sectionOf = (p: string) => p.startsWith('/admin') ? 'Admin' : /^\/dashboard\/(billing|settings)/.test(p) ? 'Account' : /^\/dashboard\/(forms|domains|team)/.test(p) ? 'Manage' : 'Workspace';
