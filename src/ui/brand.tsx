'use client';
import { Moon, Sun } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { create } from 'zustand';
import { repo } from '@/data';
import type { UserProfile } from '@/core/types';
import { Link, useNav } from '@/lib/nav';
import { ConfirmHost, PromptHost, Toaster, cn } from './kit';
import { AuthModal, RequireSession } from './guest';

export function Logo({ className, mono }: { className?: string; mono?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 font-semibold', className)}>
      <svg viewBox="0 0 32 32" className="h-[26px] w-[26px] shrink-0" aria-hidden>
        <rect width="32" height="32" rx="8" className={mono ? 'fill-current' : 'fill-denim-900 dark:fill-salt'} />
        <path d="M9.5 10.5h9M9.5 16h6M9.5 21.5h9" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className={mono ? 'text-white' : 'text-salt dark:text-denim-900'} />
        <circle cx="22.5" cy="16" r="2.8" className="fill-kumquat" />
      </svg>
      <span className="text-[15px] leading-none tracking-[-.02em]">
        EWD<span className="ml-1.5 font-normal tracking-[-.01em] text-ink-muted dark:text-denim-300">Website Creation</span>
      </span>
    </span>
  );
}

// ---------- Theme (light / dark) ----------
export function useAppTheme() {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(document.documentElement.classList.contains('dark')); }, []);
  const toggle = () => {
    const next = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', next);
    try { localStorage.setItem('ewd:theme', next ? 'dark' : 'light'); } catch { /* ignore */ }
    setDark(next);
  };
  return { dark, toggle };
}

export { themeInitScript } from '@/lib/theme-script';

export function ThemeToggle({ className }: { className?: string }) {
  const { dark, toggle } = useAppTheme();
  return (
    <button onClick={toggle} aria-label="Toggle dark mode" title="Toggle dark mode" className={cn('inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-denim-900/[.06] hover:text-ink dark:text-denim-200 dark:hover:bg-white/[.07] dark:hover:text-white', className)}>
      {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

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
  useEffect(() => { refresh(); }, [refresh]);
  return (
    <>
      {children}
      <Toaster />
      <ConfirmHost />
      <PromptHost />
      <AuthModal />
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
