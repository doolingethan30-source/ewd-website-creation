'use client';
import { ArrowRight, CalendarCheck, LayoutGrid, Megaphone, ShoppingBag, Sparkles, Zap } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Coffee, ShoppingCart } from 'lucide-react';
import { Link } from '@/lib/nav';
import { VenomRibbon } from '@/three/VenomRibbon';
import { CountUp, Reveal, Tilt, usePointerParallax } from '@/ui/fx';
import { cn } from '@/ui/kit';
import { TemplateThumb } from './templates';

/** The hero centrepiece: a glossy laptop running a live EWD site, wrapped in a 3D Venom ribbon. */
export function HeroLaptop({ templateId = 'brew-house' }: { templateId?: string }) {
  const p = usePointerParallax(1);
  return (
    <div className="relative mx-auto w-full max-w-[600px] [perspective:1800px]" aria-hidden>
      {/* the ribbon sits behind and around the laptop */}
      <VenomRibbon className="pointer-events-none absolute -inset-x-[38%] -inset-y-[48%] z-0" />
      <div className="absolute inset-x-[6%] bottom-[-6%] z-0 h-[22%] rounded-[50%] bg-[radial-gradient(closest-side,rgba(57,255,122,.35),transparent)] blur-2xl" />
      <div
        className="relative z-10 [transform-style:preserve-3d] transition-transform duration-300 ease-out"
        style={{ transform: `rotateX(${8 - p.y * 4}deg) rotateY(${-18 + p.x * 8}deg) rotateZ(1.5deg)` }}
      >
        <div className="animate-float [transform-style:preserve-3d]">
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
          {/* moody café backdrop: warm bokeh, shelves, blurred plant */}
          <div className="absolute inset-0" style={{ background: 'radial-gradient(60% 70% at 78% 40%, #2a2420 0%, #141210 45%, #0b0c0b 80%)' }} />
          <div className="absolute inset-0 opacity-70" style={{ background: 'radial-gradient(circle at 62% 22%, rgba(255,190,120,.22) 0 26px, transparent 60px), radial-gradient(circle at 70% 30%, rgba(255,170,90,.18) 0 18px, transparent 46px), radial-gradient(circle at 56% 38%, rgba(255,200,140,.12) 0 22px, transparent 52px), radial-gradient(circle at 86% 18%, rgba(255,180,110,.16) 0 30px, transparent 70px)', filter: 'blur(6px)' }} />
          <div className="absolute right-[230px] top-[150px] h-[10px] w-[300px] rounded bg-[#3a2f27]/70 blur-[3px]" />
          <div className="absolute right-[250px] top-[250px] h-[10px] w-[260px] rounded bg-[#3a2f27]/60 blur-[3px]" />
          {[0, 1, 2, 3].map((i) => <div key={i} className="absolute rounded-md bg-[#4a3b30]/60 blur-[4px]" style={{ right: 300 + i * 60, top: 100 + (i % 2) * 8, width: 34, height: 48 }} />)}
          {/* plant */}
          <div className="absolute right-[-40px] top-[40px] h-[420px] w-[360px] blur-[2px]">
            {[[-30, 40, 160], [10, 90, 190], [40, 20, 150], [-60, 120, 140], [70, 110, 130], [-10, 170, 150]].map(([r, t, w], i) => (
              <div key={i} className="absolute left-[120px] rounded-[100%_0] " style={{ top: t, width: w, height: w * 0.42, transform: `rotate(${r}deg)`, background: 'linear-gradient(135deg,#3f6b34,#1d3a1c 70%)', opacity: 0.85 }} />
            ))}
          </div>
          {/* wooden table */}
          <div className="absolute inset-x-[-40px] bottom-[-60px] h-[300px]" style={{ background: 'linear-gradient(180deg,#4a3022 0%,#2c1b12 60%,#1a100b 100%)', borderRadius: '50% 50% 0 0 / 30% 30% 0 0', transform: 'perspective(800px) rotateX(18deg)', boxShadow: 'inset 0 30px 60px rgba(0,0,0,.6)' }}>
            <div className="absolute inset-0 opacity-30" style={{ background: 'repeating-linear-gradient(176deg, transparent 0 14px, rgba(0,0,0,.35) 15px 16px)' }} />
          </div>
          {/* left vignette for legibility */}
          <div className="absolute inset-0" style={{ background: 'linear-gradient(90deg, rgba(8,9,9,.95) 0%, rgba(8,9,9,.75) 38%, rgba(8,9,9,0) 62%)' }} />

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

          {/* latte */}
          <svg viewBox="0 0 520 380" className="absolute bottom-[40px] right-[70px] w-[560px]" aria-hidden>
            <defs>
              <radialGradient id="bh-saucer" cx="50%" cy="40%" r="60%"><stop offset="0" stopColor="#d9dcdb" /><stop offset=".7" stopColor="#8f9593" /><stop offset="1" stopColor="#4c5250" /></radialGradient>
              <linearGradient id="bh-cup" x1="0" x2="1"><stop offset="0" stopColor="#5d6361" /><stop offset=".35" stopColor="#b9bfbd" /><stop offset=".6" stopColor="#8a908e" /><stop offset="1" stopColor="#3f4442" /></linearGradient>
              <radialGradient id="bh-crema" cx="50%" cy="50%" r="55%"><stop offset="0" stopColor="#e9c9a2" /><stop offset=".55" stopColor="#c08a5a" /><stop offset=".85" stopColor="#7a4a28" /><stop offset="1" stopColor="#4a2a15" /></radialGradient>
              <filter id="bh-shadow" x="-20%" y="-20%" width="140%" height="160%"><feGaussianBlur stdDeviation="10" /></filter>
            </defs>
            <ellipse cx="260" cy="330" rx="230" ry="38" fill="#000" opacity=".55" filter="url(#bh-shadow)" />
            <ellipse cx="260" cy="300" rx="235" ry="62" fill="url(#bh-saucer)" />
            <ellipse cx="260" cy="292" rx="150" ry="34" fill="#6d7371" opacity=".5" />
            {/* handle */}
            <path d="M398 150 C470 140 480 230 400 250" fill="none" stroke="url(#bh-cup)" strokeWidth="26" strokeLinecap="round" />
            {/* body */}
            <path d="M92 118 Q96 270 180 296 Q260 318 340 296 Q424 270 428 118 Z" fill="url(#bh-cup)" />
            <ellipse cx="260" cy="118" rx="168" ry="44" fill="#d4d9d7" />
            <ellipse cx="260" cy="120" rx="154" ry="37" fill="url(#bh-crema)" />
            {/* latte art: rosetta heart */}
            <path d="M260 96 C230 92 205 108 212 124 C218 138 246 142 260 154 C274 142 302 138 308 124 C315 108 290 92 260 96 Z" fill="#f6e8d6" opacity=".95" />
            <path d="M260 98 L260 152" stroke="#c99a6a" strokeWidth="2" opacity=".6" />
            <path d="M232 112 Q260 120 288 112 M226 122 Q260 132 294 122" fill="none" stroke="#d8b48c" strokeWidth="2" opacity=".7" />
            <path d="M112 130 Q120 250 190 280" fill="none" stroke="#fff" strokeOpacity=".25" strokeWidth="6" strokeLinecap="round" />
          </svg>
        </div>
      )}
    </div>
  );
}
