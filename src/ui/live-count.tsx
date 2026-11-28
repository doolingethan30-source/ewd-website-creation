'use client';
import { useEffect, useRef, useState } from 'react';
import { LIVE_ADMIN_EMAIL, LIVE_PING_MS, canSeeLive } from '@/core/live';
import { useNav } from '@/lib/nav';
import { useSession } from './brand';
import { cn } from './kit';

const tabId = () => {
  try {
    let v = sessionStorage.getItem('ewd:tab');
    if (!v) { v = Math.random().toString(36).slice(2, 12) + Date.now().toString(36); sessionStorage.setItem('ewd:tab', v); }
    return v;
  } catch { return Math.random().toString(36).slice(2, 14); }
};

/** Tells the server this tab is open. No cookies, no personal data: a random per-tab id and the page path. */
export function useLivePing(enabled: boolean) {
  const { path } = useNav();
  const id = useRef('');
  useEffect(() => {
    if (!enabled) return;
    id.current = id.current || tabId();
    const ping = () => { if (document.visibilityState === 'visible') fetch('/api/live/ping', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: id.current, path }), keepalive: true }).catch(() => {}); };
    ping();
    const t = setInterval(ping, LIVE_PING_MS);
    document.addEventListener('visibilitychange', ping);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', ping); };
  }, [enabled, path]);
}

/** Owner-only pill with the number of people on EWD right now. Renders nothing for anyone else. */
export function LiveCount({ inApp }: { inApp: boolean }) {
  const user = useSession((s) => s.user) as { email?: string } | null;
  const allowed = canSeeLive(user?.email, process.env.NEXT_PUBLIC_LIVE_COUNT_EMAIL || LIVE_ADMIN_EMAIL);
  const [data, setData] = useState<{ live: number; pages: { path: string; n: number }[] } | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!allowed) { setData(null); return; }
    let on = true;
    const get = async () => {
      if (document.visibilityState !== 'visible') return;
      try { const r = await fetch('/api/live', { cache: 'no-store' }); if (on && r.ok) setData(await r.json()); } catch { /* try again next tick */ }
    };
    get();
    const t = setInterval(get, 10_000);
    return () => { on = false; clearInterval(t); };
  }, [allowed]);
  if (!allowed || !data) return null;
  return (
    <div data-testid="live-count" className={cn('fixed z-[170] text-[13px]', inApp ? 'right-4 bottom-[92px] lg:bottom-[84px]' : 'left-4 bottom-4')}>
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`${data.live} people on EWD right now`} className="lg-glass-strong flex h-10 items-center gap-2 rounded-full px-3.5 font-semibold text-ink shadow-lg">
        <span className="relative flex h-2.5 w-2.5"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" /></span>
        <span className="t-num">{data.live}</span><span className="font-medium text-ink-soft">live now</span>
      </button>
      {open && (
        <div className={cn('lg-glass-strong absolute bottom-full mb-2 w-60 rounded-2xl p-3 text-ink-soft shadow-lg', inApp ? 'right-0' : 'left-0')}>
          <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-faint">Where they are</div>
          {data.pages.length === 0 ? <p>Nobody right now.</p> : data.pages.map((p) => <div key={p.path} className="flex justify-between gap-3 py-0.5"><span className="truncate">{p.path}</span><span className="t-num font-semibold text-ink">{p.n}</span></div>)}
        </div>
      )}
    </div>
  );
}
