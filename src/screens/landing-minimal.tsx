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

/** Liquid Glass layer for the home page (approved Nov 2026): floating nav capsule, glossy buttons, frosted prompt bar, chips, toggle and pop-up. */
const GLASS_CSS = "/* ===== Liquid Glass (web approximation) for the home page: floating controls only ===== */\n.mn{--g:rgba(255,255,255,.50);--g2:rgba(255,255,255,.68);--gedge:rgba(255,255,255,.85);--gblur:blur(26px) saturate(200%);\n --ghi:inset 0 1px 0 rgba(255,255,255,.95),inset 0 -1px 0 rgba(255,255,255,.45),inset 0 0 0 .5px rgba(255,255,255,.5);\n background:radial-gradient(1000px 600px at 6% -5%,rgba(57,255,122,.09),transparent 60%),radial-gradient(800px 520px at 100% 8%,rgba(150,175,165,.14),transparent 60%),var(--bg)!important}\n/* nav: floating capsule */\n.mn nav.top{top:10px!important;left:50%!important;right:auto!important;transform:translateX(-50%);width:min(1180px,calc(100% - 24px));height:52px;border-radius:999px;border:1px solid var(--gedge)!important;\n background:var(--g)!important;-webkit-backdrop-filter:var(--gblur)!important;backdrop-filter:var(--gblur)!important;box-shadow:var(--ghi),0 8px 28px rgba(16,24,20,.08),0 0 0 .5px rgba(10,13,12,.08)!important;isolation:isolate}\n.mn nav.top .wrap{padding:0 10px 0 22px!important;max-width:none!important;width:100%}\n.mn nav.top::before,.mn .sheet::before,.mn .field::before{content:\"\";position:absolute;inset:0;border-radius:inherit;pointer-events:none;z-index:-1;\n background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,0) 50%),radial-gradient(120% 90% at 12% 0%,rgba(255,255,255,.5),transparent 55%)}\n.mn .mmenu{top:70px!important;left:12px!important;right:12px!important;border-radius:22px;border:1px solid var(--gedge);background:var(--g2)!important;-webkit-backdrop-filter:var(--gblur)!important;backdrop-filter:var(--gblur)!important;box-shadow:var(--ghi),0 12px 32px rgba(16,24,20,.12)!important}\n/* buttons */\n.mn .pill.main{background:linear-gradient(180deg,#6BFF9D 0%,#39FF7A 55%,#2FEA6E 100%)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.7),inset 0 -1px 0 rgba(0,80,30,.12),0 4px 14px rgba(57,255,122,.35),0 1px 2px rgba(10,13,12,.12)!important}\n.mn .pill.line,.mn .chip{background:rgba(255,255,255,.55)!important;-webkit-backdrop-filter:blur(14px) saturate(180%);backdrop-filter:blur(14px) saturate(180%);box-shadow:inset 0 1px 0 rgba(255,255,255,.95),inset 0 0 0 1px rgba(10,13,12,.08),0 1px 3px rgba(16,24,20,.05)!important}\n.mn .chip:hover,.mn .pill.line:hover{background:rgba(255,255,255,.82)!important}\n/* prompt bar */\n.mn .field{position:relative;isolation:isolate;background:var(--g)!important;-webkit-backdrop-filter:var(--gblur);backdrop-filter:var(--gblur);box-shadow:var(--ghi),inset 0 0 0 1px rgba(10,13,12,.07),0 10px 30px rgba(16,24,20,.08)!important}\n.mn .field:focus-within{box-shadow:var(--ghi),inset 0 0 0 1.5px rgba(10,13,12,.6),0 10px 30px rgba(16,24,20,.1)!important}\n/* pricing toggle */\n.mn .toggle{background:rgba(255,255,255,.45)!important;-webkit-backdrop-filter:var(--gblur);backdrop-filter:var(--gblur);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),inset 0 0 0 1px rgba(10,13,12,.07)!important}\n.mn .toggle .knob{background:rgba(255,255,255,.85)!important;box-shadow:inset 0 1px 0 #fff,0 2px 8px rgba(16,24,20,.12),0 0 0 .5px rgba(10,13,12,.08)!important}\n/* small floating bits */\n.mn .toast{background:rgba(20,24,22,.72)!important;-webkit-backdrop-filter:var(--gblur);backdrop-filter:var(--gblur);box-shadow:inset 0 1px 0 rgba(255,255,255,.16),0 8px 24px rgba(0,0,0,.18)}\n.mn .modal{background:rgba(251,251,250,.30)!important;-webkit-backdrop-filter:blur(10px)!important;backdrop-filter:blur(10px)!important}\n.mn .sheet{position:relative;isolation:isolate;background:var(--g2)!important;-webkit-backdrop-filter:var(--gblur);backdrop-filter:var(--gblur);border:1px solid var(--gedge);box-shadow:var(--ghi),0 30px 80px -20px rgba(10,13,12,.3)!important}\n.mn .cont{border-radius:999px}\n@media (max-width:760px){.mn nav.top{top:8px!important;width:calc(100% - 16px)}.mn nav.top .wrap{padding:0 6px 0 16px!important}.mn .mmenu{top:66px!important}}\n@media (prefers-reduced-transparency: reduce){\n .mn nav.top,.mn .mmenu,.mn .field,.mn .sheet,.mn .toggle,.mn .chip,.mn .pill.line{background:#fff!important;-webkit-backdrop-filter:none!important;backdrop-filter:none!important}\n .mn nav.top::before,.mn .sheet::before,.mn .field::before{display:none}\n}\n\n/* Phones: blur only on the fixed layers (nav, menu, pop-up); in-page controls get a solid tint. */\n@media (pointer: coarse), (max-width: 640px) {\n .mn .field,.mn .chip,.mn .pill.line,.mn .toggle{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}\n .mn .field{background:rgba(255,255,255,.88)!important}\n .mn .chip,.mn .pill.line{background:rgba(255,255,255,.85)!important}\n .mn .toggle{background:rgba(255,255,255,.8)!important}\n}\n";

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
      <style dangerouslySetInnerHTML={{ __html: GLASS_CSS }} />
      <StaticLanding ref={host} />
      {slots.laptop && createPortal(<HeroLaptop />, slots.laptop)}
      {slots.design && createPortal(<DesignStack />, slots.design)}
      {slots.devices && createPortal(<Devices />, slots.devices)}
      {slots.tpl?.map((t) => createPortal(<TemplateThumb id={t.id} ratio={0.75} className="!absolute inset-0" />, t.el, t.id))}
      {slots.tplmodal && modalTpl && createPortal(<TemplateThumb key={modalTpl} id={modalTpl} ratio={0.5625} className="!absolute inset-0" />, slots.tplmodal)}
    </>
  );
}
