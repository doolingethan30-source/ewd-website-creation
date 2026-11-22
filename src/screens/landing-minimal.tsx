'use client';
import { useEffect, useLayoutEffect, useRef } from 'react';
import { repo } from '@/data';
import { hrefFor, useNav } from '@/lib/nav';
import { useSession } from '@/ui/brand';
import { initLanding } from './landing-minimal-init';
import { LANDING_CSS, LANDING_HTML } from './landing-minimal-data';

// Bundled asset URLs so the single-file demo build (no /public folder) shows the images too.
const IMG: Record<string, string> = {
  'design.jpg': new URL('../../public/landing/design.jpg', import.meta.url).href,
  'devices.jpg': new URL('../../public/landing/devices.jpg', import.meta.url).href,
  'laptop.jpg': new URL('../../public/landing/laptop.jpg', import.meta.url).href,
};

const useIso = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

/** Tracks everything the page script starts so unmounting leaves nothing running. */
function makeTracker() {
  const offs: (() => void)[] = [];
  let dead = false;
  return {
    on(t: EventTarget, type: string, fn: EventListener, o?: AddEventListenerOptions) { t.addEventListener(type, fn, o); offs.push(() => t.removeEventListener(type, fn, o)); },
    raf(fn: FrameRequestCallback) { if (dead) return 0; const id = requestAnimationFrame(fn); return id; },
    io(fn: IntersectionObserverCallback, o?: IntersectionObserverInit) { const x = new IntersectionObserver(fn, o); offs.push(() => x.disconnect()); return x; },
    to(fn: () => void, ms?: number) { const id = window.setTimeout(fn, ms); offs.push(() => clearTimeout(id)); return id; },
    iv(fn: () => void, ms?: number) { const id = window.setInterval(fn, ms); offs.push(() => clearInterval(id)); return id; },
    stop() { dead = true; offs.forEach((f) => f()); },
  };
}

export function MinimalLanding() {
  const host = useRef<HTMLDivElement>(null);
  const nav = useNav();
  const navRef = useRef(nav); navRef.current = nav;
  const user = useSession((s) => s.user);

  useIso(() => {
    const el = host.current; if (!el) return;
    el.innerHTML = LANDING_HTML; // fresh DOM every mount (the script rewrites parts of it)
    const L = makeTracker();
    el.querySelectorAll<HTMLAnchorElement>('a[data-go]').forEach((a) => { a.href = hrefFor(a.dataset.go || '/'); });
    el.querySelectorAll<HTMLImageElement>('img[src^="/landing/"]').forEach((im) => { const u = IMG[(im.getAttribute('src') || '').split('/').pop() || '']; if (u) im.src = u; });
    const yr = el.querySelector('#yr'); if (yr) yr.textContent = String(new Date().getFullYear());
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as HTMLElement).closest('a') as HTMLAnchorElement | null; if (!a) return;
      const go = a.dataset.go;
      if (go) { e.preventDefault(); navRef.current.navigate(go); window.scrollTo(0, 0); return; }
      const h = a.getAttribute('href') || '';
      if (h.startsWith('#') && h.length > 1) {
        const t = el.querySelector(h); if (!t) return;
        e.preventDefault();
        const top = t.getBoundingClientRect().top + window.scrollY - 52;
        window.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      } else if (h === '#top') { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    };
    el.addEventListener('click', click);
    initLanding(el, L);
    return () => { L.stop(); el.removeEventListener('click', click); el.innerHTML = ''; };
  }, []);

  // Session-aware bits: CTA label and the "continue where you left off" line.
  useEffect(() => {
    const el = host.current; if (!el) return;
    const member = !!user && !user.isGuest;
    const startBtn = el.querySelector<HTMLAnchorElement>('.nav-r a.pill');
    const signin = el.querySelector<HTMLElement>('.signin');
    const label = member ? 'Dashboard' : user ? 'Continue' : 'Start free';
    const target = user ? '/dashboard' : '/signup';
    if (startBtn) { startBtn.textContent = label; startBtn.dataset.go = target; startBtn.href = hrefFor(target); }
    if (signin) signin.style.display = member ? 'none' : '';
    el.querySelector('.cont')?.remove();
    if (!user) return;
    let alive = true;
    repo.listSites().then((l) => {
      if (!alive || !l[0]) return;
      const cta = el.querySelector('.hero .cta'); if (!cta) return;
      const d = document.createElement('div'); d.className = 'cont'; d.setAttribute('data-testid', 'continue-card');
      const b = document.createElement('b'); b.textContent = l[0].name;
      const a = document.createElement('a'); a.className = 'pill ghost'; a.dataset.go = `/editor/${l[0].id}`; a.href = hrefFor(`/editor/${l[0].id}`); a.textContent = 'Continue ›';
      d.append(user.isGuest ? 'Your project is waiting:' : 'Pick up where you left off:', b, a);
      cta.insertAdjacentElement('afterend', d);
    }).catch(() => {});
    return () => { alive = false; };
  }, [user]);

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: LANDING_CSS }} />
      <div ref={host} className="mn" dangerouslySetInnerHTML={{ __html: LANDING_HTML }} suppressHydrationWarning />
    </>
  );
}
