'use client';
/**
 * EWD motion & depth layer. Everything here:
 *  - respects prefers-reduced-motion (falls back to a still, finished state),
 *  - only reacts to the pointer on devices with a fine pointer (no jitter on touch),
 *  - pauses work when off-screen or when the tab is hidden,
 *  - is GPU-friendly (transform/opacity only, DPR capped on canvas).
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cn } from './kit';

/** EWD brand colours for the FlowWave background (titanium base, venom accent, titanium highlights). Customer sites pass their own. */
export const BRAND_WAVE = { a: '#2C3431', b: '#39FF7A', c: '#9BA5A1' } as const;

export function useReducedMotion() {
  const [r, setR] = useState(false);
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    const f = () => setR(m.matches); f();
    m.addEventListener?.('change', f); return () => m.removeEventListener?.('change', f);
  }, []);
  return r;
}
const finePointer = () => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Fades/slides children in once when they scroll into view. */
export function Reveal({ children, className, delay = 0, as: As = 'div' }: { children: ReactNode; className?: string; delay?: number; as?: any }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect(); } }, { rootMargin: '0px 0px -8% 0px' });
    io.observe(el); return () => io.disconnect();
  }, []);
  return <As ref={ref} className={cn('reveal', className)} style={{ '--d': `${delay}ms` } as CSSProperties}>{children}</As>;
}

/** 3D tilt + pointer spotlight + glare. Wrap any card. */
export function Tilt({ children, className, max = 7, glare = true, style }: { children: ReactNode; className?: string; max?: number; glare?: boolean; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef(0);
  useEffect(() => {
    const el = ref.current; if (!el || !finePointer() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => {
        el.style.transform = `perspective(900px) rotateX(${(0.5 - y) * max}deg) rotateY(${(x - 0.5) * max}deg) translateZ(0)`;
        el.style.setProperty('--mx', `${x * 100}%`); el.style.setProperty('--my', `${y * 100}%`);
      });
    };
    const leave = () => { cancelAnimationFrame(raf.current); el.style.transform = ''; };
    el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
    return () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); cancelAnimationFrame(raf.current); };
  }, [max]);
  return (
    <div ref={ref} className={cn('tilt spotlight group/tilt relative', className)} style={style}>
      {children}
      {glare && <span aria-hidden className="pointer-events-none absolute inset-0 z-10 rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover/tilt:opacity-100" style={{ background: 'radial-gradient(600px circle at var(--mx) var(--my), rgba(255,255,255,.10), transparent 40%)' }} />}
    </div>
  );
}

/** Sets --mx/--my on an element for the CSS .spotlight effect (no tilt). */
export function useSpotlight<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current; if (!el || !finePointer()) return;
    const move = (e: PointerEvent) => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`); };
    el.addEventListener('pointermove', move); return () => el.removeEventListener('pointermove', move);
  }, []);
  return ref;
}

/** Normalised pointer position (-1..1) over the window, smoothed. 0,0 on touch / reduced motion. */
export function usePointerParallax(strength = 1) {
  const [p, setP] = useState({ x: 0, y: 0 });
  useEffect(() => {
    if (!finePointer() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, running = false;
    const tick = () => { x += (tx - x) * 0.08; y += (ty - y) * 0.08; setP({ x: x * strength, y: y * strength }); if (Math.abs(tx - x) + Math.abs(ty - y) > 0.001) raf = requestAnimationFrame(tick); else running = false; };
    const move = (e: PointerEvent) => { tx = (e.clientX / window.innerWidth) * 2 - 1; ty = (e.clientY / window.innerHeight) * 2 - 1; if (!running) { running = true; raf = requestAnimationFrame(tick); } };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, [strength]);
  return p;
}

/**
 * Same smoothed pointer motion as usePointerParallax, but applied straight to the element's transform each frame
 * (no React re-render per frame, so the live site inside the device isn't redrawn 60 times a second).
 * `toTransform(x, y)` receives the same values usePointerParallax returns; `active()` can pause writes.
 */
export function usePointerTransform<T extends HTMLElement>(toTransform: (x: number, y: number) => string, strength = 1, active?: () => boolean) {
  const ref = useRef<T>(null);
  const pos = useRef({ x: 0, y: 0 });
  const fn = useRef(toTransform); fn.current = toTransform;
  const on = useRef(active); on.current = active;
  useEffect(() => {
    if (!finePointer() || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, running = false;
    const tick = () => {
      x += (tx - x) * 0.08; y += (ty - y) * 0.08;
      pos.current = { x: x * strength, y: y * strength };
      const el = ref.current;
      if (el && (!on.current || on.current())) el.style.transform = fn.current(pos.current.x, pos.current.y);
      if (Math.abs(tx - x) + Math.abs(ty - y) > 0.001) raf = requestAnimationFrame(tick); else running = false;
    };
    const move = (e: PointerEvent) => { tx = (e.clientX / window.innerWidth) * 2 - 1; ty = (e.clientY / window.innerHeight) * 2 - 1; if (!running) { running = true; raf = requestAnimationFrame(tick); } };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, [strength]);
  return { ref, pos };
}

/** Drifting light particles on a canvas. Light enough to sit behind content. */
export function Particles({ className, density = 1, color = '57,255,122' }: { className?: string; density?: number; color?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, raf = 0, visible = true;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    type P = { x: number; y: number; z: number; vx: number; vy: number; tw: number };
    let ps: P[] = [];
    const resize = () => {
      const r = c.getBoundingClientRect(); w = r.width; h = r.height;
      c.width = Math.max(1, w * dpr); c.height = Math.max(1, h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(90, (w * h) / (window.innerWidth < 640 ? 26000 : 14000)) * density);
      ps = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, z: Math.random() * 0.8 + 0.2, vx: (Math.random() - 0.5) * 0.12, vy: -Math.random() * 0.18 - 0.04, tw: Math.random() * Math.PI * 2 }));
    };
    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        if (!reduced) { p.x += p.vx * p.z; p.y += p.vy * p.z; if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; } if (p.x < -4) p.x = w + 4; if (p.x > w + 4) p.x = -4; }
        const a = (0.25 + 0.45 * p.z) * (0.6 + 0.4 * Math.sin(t / 900 + p.tw));
        const r = 0.6 + p.z * 1.4;
        ctx.beginPath(); ctx.fillStyle = `rgba(${color},${a.toFixed(3)})`; ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        if (p.z > 0.85) { ctx.beginPath(); ctx.fillStyle = `rgba(${color},${(a * 0.18).toFixed(3)})`; ctx.arc(p.x, p.y, r * 4, 0, Math.PI * 2); ctx.fill(); }
      }
    };
    const loop = (t: number) => { draw(t); if (visible && !reduced) raf = requestAnimationFrame(loop); };
    resize(); draw(0);
    const ro = new ResizeObserver(() => { resize(); draw(0); }); ro.observe(c);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting && document.visibilityState === 'visible'; cancelAnimationFrame(raf); if (visible && !reduced) raf = requestAnimationFrame(loop); }); io.observe(c);
    const vis = () => { visible = document.visibilityState === 'visible'; cancelAnimationFrame(raf); if (visible && !reduced) raf = requestAnimationFrame(loop); };
    document.addEventListener('visibilitychange', vis);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [density, color]);
  return <canvas ref={ref} aria-hidden className={cn('pointer-events-none absolute inset-0 h-full w-full', className)} />;
}

/** Soft cinematic light pools — big blurred gradients that slowly drift. */
/**
 * Mounts heavy children (WebGL scenes) only while they are within `margin` of the viewport and
 * unmounts them once scrolled well away, so phones never hold several GPU contexts at once.
 */
export function WhenNear({ children, className, margin = '600px' }: { children: ReactNode; className?: string; margin?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    if (typeof IntersectionObserver === 'undefined') { setNear(true); return; }
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    io.observe(el); return () => io.disconnect();
  }, [margin]);
  return <div ref={ref} className={cn('absolute inset-0', className)}>{near ? children : null}</div>;
}

export function LightField({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      <div className="absolute -left-[10%] top-[10%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(57,255,122,.10),transparent)] blur-2xl animate-float max-sm:animate-none" />
      <div className="absolute -right-[8%] top-[35%] h-[620px] w-[620px] rounded-full bg-[radial-gradient(closest-side,rgba(140,149,146,.14),transparent)] blur-2xl animate-float max-sm:animate-none [animation-delay:-3s]" />
      <div className="absolute bottom-[-20%] left-[30%] h-[480px] w-[480px] rounded-full bg-[radial-gradient(closest-side,rgba(57,255,122,.06),transparent)] blur-2xl animate-float max-sm:animate-none [animation-delay:-5s]" />
    </div>
  );
}

// ---------------------------------------------------------------- floating devices

/** A floating 3D laptop + phone + tablet showing live websites. Follows the pointer; floats on its own. */
export function DeviceShowcase({ laptop, phone, tablet, className }: { laptop: ReactNode; phone?: ReactNode; tablet?: ReactNode; className?: string }) {
  const [inView, setInView] = useState(false);
  const inViewRef = useRef(false); inViewRef.current = inView;
  const tilt = (x: number, y: number) => `rotateX(${14 - y * 5}deg) rotateY(${-16 + x * 9}deg)`;
  const { ref: rig, pos } = usePointerTransform<HTMLDivElement>(tilt, 1, () => inViewRef.current);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.15 }); io.observe(el); return () => io.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn('relative mx-auto aspect-[16/10] w-full max-w-[980px] select-none [perspective:1600px]', className)} aria-hidden>
      {/* floor reflection & glow */}
      <div className="absolute inset-x-[8%] bottom-[2%] h-[18%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(57,255,122,.22),transparent)] blur-2xl" />
      <div ref={rig} className={cn('absolute inset-0 [transform-style:preserve-3d] transition-transform duration-[1200ms] ease-out', inView ? 'opacity-100' : 'opacity-0 [transform:translateY(30px)]')} style={{ transform: inView ? tilt(pos.current.x, pos.current.y) : undefined, transitionProperty: 'opacity' }}>
        {/* Laptop */}
        <div className="absolute left-[12%] top-[6%] w-[70%] animate-float max-sm:animate-none [transform-style:preserve-3d]">
          <div className="relative [transform-style:preserve-3d]">
            {/* lid */}
            <div className="relative origin-bottom rounded-[14px] p-[1.6%] [transform:rotateX(-4deg)]" style={{ background: 'linear-gradient(160deg,#3A423F 0%,#1A1F1D 45%,#0A0D0C 100%)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.18), 0 40px 80px -30px rgba(0,0,0,.8)' }}>
              <div className="relative aspect-[16/10] overflow-hidden rounded-[8px] bg-black ring-1 ring-black">
                <div className="absolute inset-0">{laptop}</div>
                {/* screen glass reflection */}
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(255,255,255,.16)_0%,rgba(255,255,255,0)_32%,rgba(255,255,255,0)_70%,rgba(255,255,255,.05)_100%)]" />
              </div>
              <span className="absolute left-1/2 top-[0.6%] h-[3px] w-[3px] -translate-x-1/2 rounded-full bg-black/80 ring-1 ring-white/10" />
            </div>
            {/* base */}
            <div className="relative mx-[-6%] h-[18px] rounded-b-[18px] rounded-t-[4px] [transform:translateZ(0)]" style={{ background: 'linear-gradient(180deg,#C9D0CD 0%,#8C9592 35%,#4B5551 100%)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.6), 0 30px 50px -20px rgba(0,0,0,.9)' }}>
              <span className="absolute left-1/2 top-0 h-[6px] w-[16%] -translate-x-1/2 rounded-b-lg bg-black/25" />
            </div>
          </div>
        </div>
        {/* Tablet */}
        {tablet && (
          <div className="absolute right-[1%] top-[24%] w-[22%] animate-float max-sm:animate-none [animation-delay:-2.5s] [transform:translateZ(60px)_rotateY(-8deg)]">
            <div className="rounded-[16px] p-[5%]" style={{ background: 'linear-gradient(150deg,#4B5551,#111513)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.18), 0 30px 60px -20px rgba(0,0,0,.85)' }}>
              <div className="relative aspect-[3/4] overflow-hidden rounded-[9px] bg-black">{tablet}<div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,.14),transparent_40%)]" /></div>
            </div>
          </div>
        )}
        {/* Phone */}
        {phone && (
          <div className="absolute bottom-[8%] left-[2%] w-[15%] animate-float max-sm:animate-none [animation-delay:-4s] [transform:translateZ(90px)_rotateY(10deg)]">
            <div className="rounded-[18px] p-[6%]" style={{ background: 'linear-gradient(150deg,#6B7470,#151A18)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22), 0 30px 60px -18px rgba(0,0,0,.9)' }}>
              <div className="relative aspect-[9/19] overflow-hidden rounded-[13px] bg-black">{phone}<span className="absolute left-1/2 top-[2.5%] h-[3.5%] w-[34%] -translate-x-1/2 rounded-full bg-black" /><div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,rgba(255,255,255,.16),transparent_45%)]" /></div>
            </div>
          </div>
        )}
        {/* Floating status chips */}
        <div className="absolute right-[10%] top-[2%] animate-float max-sm:animate-none [animation-delay:-1s] [transform:translateZ(120px)]">
          <div className="glass flex items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-medium text-ink shadow-lift dark:text-white"><span className="h-1.5 w-1.5 rounded-full bg-venom shadow-[0_0_10px_rgba(57,255,122,.9)]" />Published · SSL active</div>
        </div>
        <div className="absolute bottom-[14%] right-[20%] animate-float max-sm:animate-none [animation-delay:-3.5s] [transform:translateZ(140px)]">
          <div className="glass rounded-xl px-3 py-2 text-[11px] text-ink shadow-lift dark:text-white"><div className="t-eyebrow text-[9px] text-ink-faint dark:text-stealth-300">AI quality check</div><div className="mt-0.5 font-medium">13 of 13 passed</div></div>
        </div>
      </div>
    </div>
  );
}

/** Animates a number up from 0 when visible. Plain text when reduced motion is on. */
export function CountUp({ value, className }: { value: string; className?: string }) {
  const num = parseInt(value.replace(/\D/g, ''), 10);
  const prefix = value.match(/^\D*/)?.[0] ?? '';
  const [n, setN] = useState<number | null>(null);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current; if (!el || !num || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setN(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return; io.disconnect();
      const t0 = performance.now(); const step = (t: number) => { const k = Math.min(1, (t - t0) / 1200); setN(Math.round(num * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el); return () => io.disconnect();
  }, [num]);
  return <span ref={ref} className={className}>{n === null || !num ? value : `${prefix}${n}`}</span>;
}
