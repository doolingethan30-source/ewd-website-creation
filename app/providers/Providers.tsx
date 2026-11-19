'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo, type ReactNode } from 'react';
import { NavProvider } from '@/lib/nav';
import { AppShell } from '@/ui/brand';

export default function Providers({ children }: { children: ReactNode }) {
  const pathname = usePathname() || '/';
  const router = useRouter();
  const nav = useMemo(() => ({
    path: pathname,
    navigate: (to: string, opts?: { replace?: boolean }) => (opts?.replace ? router.replace(to) : router.push(to)),
    back: () => router.back(),
  }), [pathname, router]);
  return <NavProvider value={nav}><AppShell>{children}</AppShell></NavProvider>;
}
