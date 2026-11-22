'use client';
import { forwardRef, memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BUILTIN_TEMPLATES } from '@/core/templates';
import { DeviceShowcase } from '@/ui/fx';
import { cn } from '@/ui/kit';
import { HeroLaptop } from './landing-hero';
import { TemplateThumb } from './templates';
import { repo } from '@/data';
import { hrefFor, useNav } from '@/lib/nav';
import { useSession } from '@/ui/brand';
import { initLanding } from './landing-minimal-init';
import { LANDING_CSS, LANDING_HTML } from './landing-minimal-data';

const FEATURED = BUILTIN_TEMPLATES.filter((t) => t.featured).sort((a, b) => b.popularity - a.popularity).slice(0, 3).map((t) => t.id);
const [T0 = 'smoke-salt', T1 = 'loom-thread', T2 = 'keystone'] = FEATURED;

/** Coded showcase pieces (real template renders, not screenshots), mounted into the page's slots. */
function DesignStack() {
  return (
    <div className="relative h-full w-full lg:[perspective:1400px]" aria-hidden>
      {[T0, T1, T2].map((id, k) => (
        <div key={id} className="absolute w-[70%] transition-transform duration-700 lg:[transform:var(--t3d)] lg:hover:z-20 lg:hover:[transform:translateZ(60px)_rotateY(0deg)]" style={{ left: `${k * 15}%`, top: `${k * 15}%`, zIndex: k + 1, ['--t3d' as string]: `rotateY(-14deg) rotateX(6deg) translateZ(${k * 20}px)` }}>
          <div className={cn('overflow-hidden rounded-xl border border-white/80 bg-white', k === 2 ? 'shadow-pop' : 'shadow-lift')}><TemplateThumb id={id} /></div>
        </div>
      ))}
    </div>
  );
}
function Devices() {
  return <DeviceShowcase laptop={<TemplateThumb id={T0} ratio={0.625} className="!absolute inset-0" />} tablet={<TemplateThumb id={T1} ratio={1.333} className="!absolute inset-0" />} phone={<TemplateThumb id={T2} ratio={2.11} className="!absolute inset-0" />} />;
}
/** The static page markup. Memoised so React never re-renders (and re-applies) it after the page script has run. */
const StaticLanding = memo(forwardRef<HTMLDivElement>(function StaticLanding(_props, ref) {
  return <div ref={ref} className="mn" dangerouslySetInnerHTML={{ __html: LANDING_HTML }} suppressHydrationWarning />;
}));

type Slots = { laptop?: Element; design?: Element; devices?: Element; tplmodal?: Element; tpl?: { el: Element; id: string }[] };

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
  const [slots, setSlots] = useState<Slots>({});
  const [modalTpl, setModalTpl] = useState('');
  const offTpl = useRef<() => void>(() => {});

  useIso(() => {
    const el = host.current; if (!el) return;
    el.innerHTML = LANDING_HTML; // fresh DOM every mount (the script rewrites parts of it)
    const L = makeTracker();
    el.querySelectorAll<HTMLAnchorElement>('a[data-go]').forEach((a) => { a.href = hrefFor(a.dataset.go || '/'); });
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
        const want = () => Math.max(0, t.getBoundingClientRect().top + window.scrollY - 52);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { window.scrollTo(0, want()); return; }
        // Time-based scroll: always finishes on time (even when frames drop) and re-aims each frame at the live target.
        const y0 = window.scrollY, t0 = performance.now(), dur = Math.min(1100, 450 + Math.abs(want() - y0) / 10);
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / dur), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
          window.scrollTo(0, y0 + (want() - y0) * e);
          if (k < 1) L.raf(step);
        };
        L.raf(step);
        L.to(() => window.scrollTo(0, want()), dur + 350); // lands even if animation frames are paused
      } else if (h === '#top') { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    };
    el.addEventListener('click', click);
    initLanding(el, L);
    const sl: Slots = { tpl: [] };
    el.querySelectorAll<HTMLElement>('[data-slot]').forEach((n) => {
      if (n.dataset.slot === 'tpl') sl.tpl!.push({ el: n, id: n.dataset.tpl || '' });
      else (sl as Record<string, unknown>)[n.dataset.slot || ''] = n;
    });
    setSlots(sl);
    const onTpl = (e: Event) => setModalTpl((e as CustomEvent<string>).detail);
    el.addEventListener('mn:tpl', onTpl);
    offTpl.current = () => el.removeEventListener('mn:tpl', onTpl);
    return () => { L.stop(); el.removeEventListener('click', click); document.documentElement.style.overflow = ''; offTpl.current(); setSlots({}); };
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
    const mlink = el.querySelector<HTMLAnchorElement>('#mmenu a[data-go="/login"], #mmenu a[data-go="/dashboard"]');
    if (mlink) { const t = user ? '/dashboard' : '/login'; mlink.textContent = user ? 'Dashboard' : 'Sign in'; mlink.dataset.go = t; mlink.href = hrefFor(t); }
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
      <StaticLanding ref={host} />
      {slots.laptop && createPortal(<HeroLaptop />, slots.laptop)}
      {slots.design && createPortal(<DesignStack />, slots.design)}
      {slots.devices && createPortal(<Devices />, slots.devices)}
      {slots.tpl?.map((t) => createPortal(<TemplateThumb id={t.id} ratio={0.75} className="!absolute inset-0" />, t.el, t.id))}
      {slots.tplmodal && modalTpl && createPortal(<TemplateThumb key={modalTpl} id={modalTpl} ratio={0.5625} className="!absolute inset-0" />, slots.tplmodal)}
    </>
  );
}
