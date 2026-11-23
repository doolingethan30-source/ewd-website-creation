'use client';
import { ArrowRight, CalendarCheck, LayoutGrid, Megaphone, ShoppingBag, Sparkles, Zap } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Coffee, ShoppingCart } from 'lucide-react';
import { Link } from '@/lib/nav';
import { VenomRibbon } from '@/three/VenomRibbon';
import { CountUp, Reveal, Tilt, usePointerTransform, WhenNear } from '@/ui/fx';
import { cn } from '@/ui/kit';
import coffeeAsset from '@/assets/brew-house-coffee.jpg';
const coffeeSrc: string = typeof coffeeAsset === 'string' ? coffeeAsset : (coffeeAsset as { src: string }).src;
import { TemplateThumb } from './templates';

/** The hero centrepiece: a glossy laptop running a live EWD site, wrapped in a 3D Venom ribbon. */
export function HeroLaptop({ templateId = 'brew-house' }: { templateId?: string }) {
  const tilt = (x: number, y: number) => `rotateX(${8 - y * 4}deg) rotateY(${-18 + x * 8}deg) rotateZ(1.5deg)`;
  const { ref: rig } = usePointerTransform<HTMLDivElement>(tilt);
  return (
    <div className="relative mx-auto w-full max-w-[600px] [perspective:1800px]" aria-hidden>
      {/* the ribbon sits behind and around the laptop */}
      <WhenNear className="pointer-events-none z-0"><VenomRibbon className="pointer-events-none absolute -inset-x-[38%] -inset-y-[48%] z-0" /></WhenNear>
      <div className="absolute inset-x-[6%] bottom-[-6%] z-0 h-[22%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(57,255,122,.35),transparent)] blur-2xl" />
      <div
        ref={rig}
        className="relative z-10 [transform-style:preserve-3d] transition-transform duration-300 ease-out"
        style={{ transform: tilt(0, 0) }}
      >
        <div className="animate-float max-sm:animate-none [transform-style:preserve-3d]">
          {/* lid */}
          <div className="relative rounded-[18px] p-[1.8%]" style={{ background: 'linear-gradient(155deg,#4B5551 0%,#1A1F1D 40%,#050706 100%)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.22), inset 0 0 0 1px rgba(255,255,255,.05), 0 50px 90px -40px rgba(0,0,0,.95)' }}>
            <div className="relative aspect-[16/10] overflow-hidden rounded-[10px] bg-black">
              {templateId === 'brew-house' ? <BrewHouseScreen /> : <TemplateThumb id={templateId} ratio={0.625} className="!absolute inset-0 !bg-black" />}
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(118deg,rgba(255,255,255,.18)_0%,rgba(255,255,255,.04)_28%,transparent_42%,transparent_78%,rgba(255,255,255,.06)_100%)]" />
            </div>
            <span className="absolute left-1/2 top-[0.7%] h-1 w-1 -translate-x-1/2 rounded-full bg-black ring-1 ring-white/10" />
          </div>
          {/* hinge + base */}
          <div className="relative mx-[-7%] -mt-px h-[14px] rounded-b-[22px] rounded-t-[3px]" style={{ background: 'linear-gradient(180deg,#E6EAE8 0%,#9BA5A1 30%,#4B5551 80%,#2C3431 100%)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.75), 0 24px 40px -14px rgba(0,0,0,.9), 0 0 40px -6px rgba(57,255,122,.35)' }}>
            <span className="absolute left-1/2 top-0 h-[5px] w-[15%] -translate-x-1/2 rounded-b-md bg-black/30" />
          </div>
        </div>
      </div>
    </div>
  );
}

export const HERO_FEATURES: [typeof Zap, string][] = [[Zap, 'AI creation'], [LayoutGrid, 'Drag & drop'], [ShoppingBag, 'Online store'], [CalendarCheck, 'Bookings'], [Megaphone, 'Marketing']];

export function FeatureRow({ className }: { className?: string }) {
  return (
    <ul className={cn('flex flex-wrap gap-x-6 gap-y-3 text-[13px] text-stealth-200', className)}>
      {HERO_FEATURES.map(([I, l]) => <li key={l} className="flex items-center gap-2"><I className="h-4 w-4 text-venom drop-shadow-[0_0_8px_rgba(57,255,122,.5)]" strokeWidth={2} />{l}</li>)}
    </ul>
  );
}

function Laurel({ flip }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 24 56" className={cn('h-12 w-5 shrink-0 text-venom drop-shadow-[0_0_6px_rgba(57,255,122,.45)]', flip && '-scale-x-100')} aria-hidden>
      <path d="M18 54C8 44 5 30 9 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      {[8, 16, 24, 32, 40, 47].map((y, i) => (
        <g key={y}>
          <ellipse cx={i < 5 ? 6.5 + i * 0.4 : 11} cy={y} rx="2.4" ry="4.4" transform={`rotate(-38 ${6.5 + i * 0.4} ${y})`} fill="currentColor" opacity={0.95 - i * 0.06} />
          <ellipse cx={i < 5 ? 12.5 + i * 0.6 : 15} cy={y + 2} rx="2.1" ry="4" transform={`rotate(32 ${12.5 + i * 0.6} ${y + 2})`} fill="currentColor" opacity={0.75 - i * 0.05} />
        </g>
      ))}
    </svg>
  );
}

/** True product facts in a laurel row (no invented usage numbers or ratings). */
export function StatsRow() {
  const stats: [string, string][] = [['54', 'Designed templates'], ['30', 'Editable section types'], ['18', 'Industries covered'], ['R0', 'To build & publish']];
  return (
    <div className="grid grid-cols-2 gap-y-8 lg:grid-cols-4 lg:divide-x lg:divide-white/10">
      {stats.map(([v, l], k) => (
        <Reveal key={l} delay={k * 80} className="flex items-center justify-center gap-3">
          <Laurel />
          <div className="text-center">
            <div className="t-num text-[30px] font-semibold leading-none tracking-[-.03em] text-white sm:text-[34px]"><CountUp value={v} /></div>
            <div className="mt-1.5 text-[12.5px] text-stealth-200 sm:text-[13px]">{l}</div>
          </div>
          <Laurel flip />
        </Reveal>
      ))}
    </div>
  );
}

/** Four product pillars — alternating stealth and titanium glass, 3D-lit icons, tilt on hover. */
export function FeatureCards() {
  const cards: [ReactNode, string, string, string][] = [
    [<Icon3D key="ai" icon={Sparkles} />, 'AI website builder', 'Turn one sentence into a complete multi-page website.', '/new'],
    [<Icon3D key="shop" icon={ShoppingBag} />, 'E-commerce', 'Sell products, take payments in rand and grow online.', '/templates'],
    [<Icon3D key="book" icon={CalendarCheck} />, 'Bookings', 'Let customers book services, classes or events easily.', '/templates'],
    [<Icon3D key="mkt" icon={Megaphone} />, 'Marketing', 'Email campaigns, automations and SEO built in.', '/pricing'],
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map(([icon, t, d, href], k) => (
        <Reveal key={t} delay={k * 90}>
          <Tilt className="h-full rounded-2xl" max={6}>
            <Link href={href} className={cn('sheen group flex h-full items-center gap-4 rounded-2xl p-5 transition-colors', k % 2 === 0
              ? 'border border-white/10 bg-[linear-gradient(160deg,rgba(38,45,43,.7),rgba(10,13,12,.9))] shadow-metal hover:border-venom/30'
              : 'border border-white/25 bg-[linear-gradient(160deg,rgba(214,220,217,.22),rgba(140,149,146,.12))] shadow-metal backdrop-blur-md hover:border-venom/40')}>
              <span className="tilt-pop">{icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[16px] font-semibold tracking-[-.01em] text-white">{t}</span>
                <span className="mt-1 block text-[13px] leading-snug text-stealth-200">{d}</span>
              </span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/25 text-white transition group-hover:border-venom group-hover:bg-venom group-hover:text-stealth"><ArrowRight className="h-4 w-4" /></span>
            </Link>
          </Tilt>
        </Reveal>
      ))}
    </div>
  );
}

/** A glossy, lit icon tile (pseudo-3D: layered gradients, specular top, glow). */
export function Icon3D({ icon: I, className }: { icon: typeof Zap; className?: string }) {
  return (
    <span className={cn('relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl', className)} style={{ background: 'linear-gradient(150deg,#6BFF9C 0%,#39FF7A 35%,#0B8A3E 100%)', boxShadow: 'inset 0 1px 0 rgba(255,255,255,.65), inset 0 -6px 12px rgba(6,77,35,.55), 0 10px 24px -8px rgba(57,255,122,.65)' }}>
      <span className="absolute inset-x-2 top-1 h-1/3 rounded-full bg-white/35 blur-[2px]" />
      <I className="relative h-6 w-6 text-stealth" strokeWidth={2.2} />
    </span>
  );
}


/**
 * "Brew House" — the dark café homepage shown on the hero laptop (a showcase design, drawn in code so it stays crisp at any size).
 * Laid out at 1280×800 and scaled to fit the screen.
 */
export function BrewHouseScreen() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / 1280)); ro.observe(el); return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden bg-[#0b0d0c]">
      {scale > 0 && (
        <div className="absolute left-0 top-0 origin-top-left" style={{ width: 1280, height: 800, transform: `scale(${scale})` }}>
          {/* café photo — the cup sits on the right, clear of the headline */}
          <img src={coffeeSrc} alt="" width={1444} height={813} decoding="async" className="absolute max-w-none select-none" style={{ left: -22, top: -6, width: 1444, height: 813 }} draggable={false} />
          {/* left vignette for legibility */}
          <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(8,9,9,.94) 0%, rgba(8,9,9,.78) 34%, rgba(8,9,9,.25) 52%, rgba(8,9,9,0) 60%), linear-gradient(180deg, rgba(8,9,9,.55) 0%, rgba(8,9,9,0) 18%)' }} />

          {/* nav */}
          <div className="absolute inset-x-0 top-0 flex h-[96px] items-center px-[72px] text-white">
            <div className="flex items-center gap-3 text-[26px] font-semibold italic tracking-[-.01em]"><Coffee className="h-9 w-9" strokeWidth={1.8} />Brew House</div>
            <div className="ml-auto flex items-center gap-12 text-[19px] font-medium text-white/90">{['Home', 'Menu', 'About', 'Contact'].map((l) => <span key={l}>{l}</span>)}<ShoppingCart className="ml-4 h-8 w-8 text-[#39FF7A]" strokeWidth={2} /></div>
          </div>

          {/* copy */}
          <div className="absolute left-[72px] top-[230px] w-[760px] text-white">
            <h2 className="text-[78px] font-bold italic leading-[1.02] tracking-[-.03em]" style={{ background: 'linear-gradient(180deg,#fff,#c9cfcc)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent' }}>Modern<br />Coffee Experience</h2>
            <p className="mt-8 text-[24px] italic leading-snug text-white/85">Great coffee, good food<br />and a welcoming atmosphere.</p>
            <span className="mt-10 inline-flex items-center gap-3 rounded-full bg-[#39FF7A] px-9 py-4 text-[22px] font-semibold italic text-[#0A0D0C] shadow-[0_10px_40px_-6px_rgba(57,255,122,.7)]">Order Online <ArrowRight className="h-6 w-6" /></span>
          </div>

        </div>
      )}
    </div>
  );
}
