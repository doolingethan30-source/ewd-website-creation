'use client';
import { useEffect, type ReactNode } from 'react';
import { create } from 'zustand';
import { repo } from '@/data';
import type { UserProfile } from '@/core/types';
import { Link, useNav } from '@/lib/nav';
import { ConfirmHost, PromptHost, Toaster, cn } from './kit';
import { AuthModal, RequireSession } from './guest';
import { SiteExtras } from './site-extras';
import logoAsset from '@/assets/ewd-logo.png';

const logoSrc: string = typeof logoAsset === 'string' ? logoAsset : (logoAsset as { src: string }).src;

/** The EWD badge on its own (round, works on light and dark). */
export function LogoMark({ className, size = 28 }: { className?: string; size?: number }) {
  return <img src={logoSrc} width={size} height={size} alt="" aria-hidden draggable={false} className={cn('shrink-0 select-none rounded-full', className)} style={{ width: size, height: size }} />;
}

export function Logo({ className }: { className?: string; mono?: boolean }) {
  return (
    <span className={cn('group/logo inline-flex items-center gap-2.5 font-semibold', className)}>
      <LogoMark size={30} className="transition-transform duration-500 group-hover/logo:rotate-[-8deg] group-hover/logo:scale-105" />
      <span className="text-[15px] leading-none tracking-[-.02em]">
        EWD<span className="ml-1.5 font-normal tracking-[-.01em] text-ink-muted dark:text-stealth-300">Website Creation</span>
      </span>
    </span>
  );
}

export { themeInitScript } from '@/lib/theme-script';


// ---------- Session ----------
interface SessionState { user: UserProfile | null; loading: boolean; refresh: () => Promise<UserProfile | null>; set: (u: UserProfile | null) => void }
export const useSession = create<SessionState>((set) => ({
  user: null,
  loading: true,
  refresh: async () => {
    try {
      const u = await repo.getUser();
      set({ user: u, loading: false });
      return u;
    } catch {
      set({ user: null, loading: false });
      return null;
    }
  },
  set: (u) => set({ user: u, loading: false }),
}));

export function AppShell({ children }: { children: ReactNode }) {
  const refresh = useSession((s) => s.refresh);
  const { path } = useNav();
  useEffect(() => { refresh(); }, [refresh]);
  // Smooth page transitions: fade each new screen in (keyed by section, so in-page tab changes don't flash).
  const section = path.split('/').slice(0, 3).join('/') || '/';
  return (
    <>
      <div key={section} className="animate-page-in">{children}</div>
      <Toaster />
      <ConfirmHost />
      <PromptHost />
      <AuthModal />
      <SiteExtras />
    </>
  );
}

/** Screens that need a session. Guests get one automatically (build first, sign up later). */
export function RequireAuth({ children }: { children: ReactNode }) {
  return <RequireSession>{children}</RequireSession>;
}

export function DemoBanner() {
  if (repo.mode !== 'demo') return null;
  return (
    <div className="flex h-8 items-center justify-center gap-2 bg-denim-950 px-4 text-center text-[12px] text-denim-200">
      <span className="t-eyebrow rounded border border-white/15 px-1.5 py-px text-[10px] text-denim-100">Demo</span>
      <span className="truncate">Data is stored in this browser. Add Supabase and Claude keys to go live.</span>
      <Link href="/docs/setup" className="shrink-0 font-medium text-white underline decoration-white/30 underline-offset-[3px] hover:decoration-white">Setup guide</Link>
    </div>
  );
}
