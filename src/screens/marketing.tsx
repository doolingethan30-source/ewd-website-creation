'use client';
import { ArrowRight, PlayCircle, CalendarCheck, Check, ChevronDown, Layers, Mail, Menu, Monitor, ShieldCheck, ShoppingBag, Smartphone, Sparkles, Tablet, Ticket, Users, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { buildSiteFromPreset } from '@/core/factory';
import { PLANS, PLAN_ORDER } from '@/core/plans';
import { PRESETS } from '@/core/presets';
import { BUILTIN_TEMPLATES } from '@/core/templates';
import { TemplateThumb } from './templates';
import type { Site } from '@/core/types';
import { Link, useNav } from '@/lib/nav';
import { repo } from '@/data';
import { SiteRenderer, findPage } from '@/render/SiteRenderer';
import { FlowWave } from '@/three/FlowWave';
import { Logo, LogoMark, ThemeToggle, useSession } from '@/ui/brand';
import { BRAND_WAVE, DeviceShowcase, LightField, Particles, Reveal, Tilt, WhenNear } from '@/ui/fx';
import { TitaniumCore } from '@/three/TitaniumCore';
import { FeatureRow, HeroLaptop, StatsRow, FeatureCards } from './landing-hero';
import { Badge, Button, Segmented, cn } from '@/ui/kit';

export function MarketingNav({ dark }: { dark?: boolean }) {
  const user = useSession((s) => s.user);
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => { const f = () => setScrolled(window.scrollY > 24); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  const links = [['Templates', '/templates'], ['Pricing', '/pricing'], ['Setup guide', '/docs/setup']];
  const onDark = dark && !scrolled && !open;
  const member = user && !user.isGuest;
  return (
    <header className={cn('fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-300', onDark ? 'border-b border-transparent' : 'border-b border-line bg-salt/80 backdrop-blur-xl backdrop-saturate-150 max-sm:bg-salt/95 dark:border-white/[.06] dark:bg-stealth/75 dark:max-sm:bg-stealth/95')}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-5 sm:px-8">
        <Link href="/" className={onDark ? 'text-white [&_span_span]:!text-stealth-200' : 'text-ink dark:text-white'}><Logo /></Link>
        <nav className="hidden items-center gap-0.5 md:flex" aria-label="Main">
          {links.map(([l, h]) => <Link key={h} href={h} className={cn('rounded-md px-3 py-1.5 text-[13.5px] font-medium transition-colors', onDark ? 'text-denim-200 hover:text-white' : 'text-ink-muted hover:text-ink dark:text-denim-200 dark:hover:text-white')}>{l}</Link>)}
        </nav>
        <div className="ml-auto hidden items-center gap-1.5 md:flex">
          <ThemeToggle className={onDark ? '!text-denim-200 hover:!bg-white/10 hover:!text-white' : ''} />
          {!member && <Link href="/login" className={cn('rounded-md px-3 py-1.5 text-[13.5px] font-medium transition-colors', onDark ? 'text-denim-100 hover:text-white' : 'text-ink-soft hover:text-ink dark:text-denim-100 dark:hover:text-white')}>Sign in</Link>}
          <Link href={member ? '/dashboard' : user ? '/dashboard' : '/new'}>
            <Button size="sm" variant="accent" className="!h-9 !rounded-full !px-4 font-semibold shadow-glow">{member ? 'Dashboard' : user ? 'Continue building' : 'Start for free'}<ArrowRight className="h-3.5 w-3.5" /></Button>
          </Link>
        </div>
        <button className={cn('ml-auto rounded-md p-1.5 md:hidden', onDark ? 'text-white' : 'text-ink dark:text-white')} onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
      </div>
      {open && (
        <div className="border-t border-line bg-salt px-5 pb-6 pt-2 dark:border-line-dark dark:bg-denim-950 md:hidden">
          {links.map(([l, h]) => <Link key={h} href={h} className="flex items-center justify-between border-b border-line py-3.5 text-[15px] font-medium text-ink dark:border-line-dark dark:text-salt" onClick={() => setOpen(false)}>{l}<ArrowRight className="h-4 w-4 text-ink-faint" /></Link>)}
          <div className="mt-5 grid grid-cols-2 gap-2"><Link href={member ? '/dashboard' : '/login'}><Button variant="secondary" className="w-full">{member ? 'Dashboard' : 'Sign in'}</Button></Link><Link href={user ? '/dashboard' : '/new'}><Button variant="accent" className="w-full !rounded-full font-semibold">{user ? 'Continue building' : 'Start for free'}</Button></Link></div>
        </div>
      )}
    </header>
  );
}

export function MarketingFooter() {
  const cols: [string, [string, string][]][] = [
    ['Product', [['Templates', '/templates'], ['AI website builder', '/new'], ['Pricing', '/pricing']]],
    ['Resources', [['Setup guide', '/docs/setup'], ['Sign in', '/login'], ['Create an account', '/signup']]],
    ['Company', [['EWD Digital', 'https://ewdmarketing.co.za'], ['hello@ewdmarketing.co.za', 'mailto:hello@ewdmarketing.co.za'], ['Terms of Service', '/terms'], ['Privacy Policy', '/privacy']]],
  ];
  return (
    <footer className="border-t border-line bg-salt dark:border-line-dark dark:bg-denim-950">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-5 pb-12 pt-16 sm:px-8 md:grid-cols-[1.6fr_1fr_1fr_1fr]">
        <div>
          <Logo className="text-ink dark:text-white" />
          <p className="mt-4 max-w-xs text-[13.5px] leading-relaxed text-ink-muted dark:text-denim-300">The website platform for South African businesses, creators and agencies — and everyone else with something to build.</p>
        </div>
        {cols.map(([h, ls]) => (
          <div key={h}>
            <h4 className="t-label mb-4 dark:text-denim-300">{h}</h4>
            <ul className="space-y-2.5 text-[13.5px]">{ls.map(([l, href]) => <li key={l}><Link href={href} className="text-ink-soft transition-colors hover:text-ink dark:text-denim-200 dark:hover:text-white">{l}</Link></li>)}</ul>
          </div>
        ))}
      </div>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-6 text-xs text-ink-faint dark:border-line-dark sm:px-8">
        <span>© {new Date().getFullYear()} EWD Website Creation</span>
        <span className="t-eyebrow text-[10.5px]">Built in Kimberley, South Africa</span>
      </div>
    </footer>
  );
}

/** Real site render, scaled down — used for template thumbnails & showcases. */
export function SiteThumb({ site, scale = 0.32, height = 300, className, pageIndex = 0 }: { site: Site; scale?: number; height?: number; className?: string; pageIndex?: number }) {
  return (
    <div className={cn('relative overflow-hidden bg-white', className)} style={{ height, contain: 'layout paint' }}>
      <div className="pointer-events-none absolute left-0 top-0 origin-top-left overflow-hidden" style={{ width: 1280, height: Math.ceil(height / scale) + 2, transform: `scale(${scale})`, contain: 'strict' }} aria-hidden>
        <SiteRenderer site={site} page={{ ...site.pages[pageIndex], blocks: site.pages[pageIndex].blocks.slice(0, Math.ceil(height / scale / 500) + 1) }} editable={false} thumbnail currentPath={site.pages[pageIndex].path} />
      </div>
    </div>
  );
}

function useInView<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [v, setV] = useState(false);
  useEffect(() => { const el = ref.current; if (!el) return; const io = new IntersectionObserver(([e]) => e.isIntersecting && (setV(true), io.disconnect()), { threshold: 0.15 }); io.observe(el); return () => io.disconnect(); }, []);
  return [ref, v] as const;
}

const FEATURED_TEMPLATES = BUILTIN_TEMPLATES.filter((t) => t.featured).sort((a, b) => b.popularity - a.popularity).slice(0, 6);

const EXAMPLES = ['A boutique guesthouse in Kimberley called "The Carrington"', 'A youth church ministry with livestreams and small groups', 'A wedding photographer in Cape Town', 'An online store selling handmade leather goods'];

function ContinueCard() {
  const user = useSession((s) => s.user);
  const [site, setSite] = useState<{ id: string; name: string } | null>(null);
  useEffect(() => { if (!user) return; repo.listSites().then((l) => l[0] && setSite({ id: l[0].id, name: l[0].name })).catch(() => {}); }, [user]);
  if (!user || !site) return null;
  return (
    <div className="mx-auto mt-6 flex max-w-[560px] items-center gap-3 rounded-xl border border-white/12 bg-denim-950/70 p-2 pl-4 text-left" data-testid="continue-card">
      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-kumquat" />
      <div className="min-w-0 flex-1"><div className="text-xs text-denim-300">{user.isGuest ? 'Welcome back — your project is waiting' : 'Pick up where you left off'}</div><div className="truncate text-[14px] font-medium text-white">{site.name}</div></div>
      <Link href={`/editor/${site.id}`}><Button size="sm" type="button" className="!bg-white !text-denim-950 hover:!bg-salt">Continue</Button></Link>
    </div>
  );
}

function SectionIntro({ eyebrow, title, body, align = 'left', className }: { eyebrow: string; title: ReactNode; body?: ReactNode; align?: 'left' | 'center'; className?: string }) {
  return (
    <Reveal className={cn(align === 'center' ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl', className)}>
      <div className="t-eyebrow text-venom-ink">{eyebrow}</div>
      <h2 className="mt-4 text-[34px] font-semibold leading-[1.06] tracking-[-.04em] text-chrome sm:text-[46px]">{title}</h2>
      {body && <p className={cn('mt-5 text-[17px] leading-relaxed text-ink-muted dark:text-denim-300', align === 'center' && 'mx-auto max-w-xl')}>{body}</p>}
    </Reveal>
  );
}

/** Product vignette: the visual editor, drawn with real UI components (not a screenshot). */
function EditorVignette({ site }: { site: Site }) {
  return (
    <div className="overflow-hidden rounded-xl bg-denim-950 text-left ring-1 ring-white/10" aria-hidden>
      <div className="flex h-11 items-center gap-3 border-b border-white/[.08] px-4">
        <div className="flex gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-white/15" /><span className="h-2.5 w-2.5 rounded-full bg-white/15" /><span className="h-2.5 w-2.5 rounded-full bg-white/15" /></div>
        <span className="ml-2 text-[12px] font-medium text-white">{site.name}</span><span className="t-eyebrow text-[10px] text-denim-300">Home</span>
        <div className="mx-auto hidden items-center gap-0.5 rounded-md bg-white/[.06] p-0.5 sm:flex">{[Monitor, Tablet, Smartphone].map((I, k) => <span key={k} className={cn('flex h-6 w-7 items-center justify-center rounded', k === 0 ? 'bg-white/[.14] text-white' : 'text-denim-300')}><I className="h-3.5 w-3.5" /></span>)}</div>
        <span className="ml-auto rounded-md bg-kumquat px-2.5 py-1 text-[11px] font-medium text-stealth sm:ml-0">Publish</span>
      </div>
      <div className="grid grid-cols-[168px_1fr_208px] max-lg:grid-cols-[1fr]">
        <div className="hidden border-r border-white/[.08] p-3 lg:block">
          <div className="t-eyebrow mb-2 px-1.5 text-[10px] text-denim-300">Layers</div>
          {['Navigation', 'Hero', 'Features', 'Image + text', 'Stats', 'Testimonials', 'Call to action', 'Footer'].map((l, k) => <div key={l} className={cn('flex items-center gap-2 rounded-md px-1.5 py-1.5 text-[12px]', k === 1 ? 'bg-white/[.08] text-white' : 'text-denim-300')}><span className={cn('h-1 w-1 rounded-full', k === 1 ? 'bg-kumquat' : 'bg-white/20')} />{l}</div>)}
        </div>
        <div className="relative bg-white">
          <div className="pointer-events-none absolute inset-x-5 top-[56px] z-10 h-[220px] rounded-sm outline outline-[1.5px] outline-kumquat"><span className="absolute -top-[18px] left-0 rounded-t-sm bg-kumquat px-1.5 py-px text-[10px] font-medium text-stealth">Hero</span></div>
          <SiteThumb site={site} scale={0.52} height={400} />
        </div>
        <div className="hidden space-y-4 border-l border-white/[.08] p-4 lg:block">
          <div className="t-eyebrow text-[10px] text-denim-300">Hero · Content</div>
          {['Headline', 'Subheadline'].map((l, k) => <div key={l}><div className="mb-1.5 text-[11px] text-denim-300">{l}</div><div className="rounded-md border border-white/10 bg-white/[.03] px-2 py-1.5 text-[11px] text-denim-100">{k ? 'Comfortable rooms, generous breakfasts…' : 'Your quiet place to stay'}</div></div>)}
          <div><div className="mb-1.5 text-[11px] text-denim-300">Layout</div><div className="grid grid-cols-3 gap-1">{['Split', 'Cover', 'Framed'].map((l, k) => <span key={l} className={cn('rounded-md border px-1 py-1 text-center text-[10.5px]', k === 1 ? 'border-white/30 bg-white/10 text-white' : 'border-white/10 text-denim-300')}>{l}</span>)}</div></div>
          <div className="rounded-lg border border-white/10 p-2.5 text-[11.5px] leading-snug text-denim-100"><div className="mb-1 flex items-center gap-1.5 text-[10.5px] text-denim-300"><Sparkles className="h-3 w-3 text-kumquat" />Ask AI</div>Make the headline warmer and add a booking button</div>
        </div>
      </div>
    </div>
  );
}

const CAPABILITIES: [typeof Sparkles, string, string][] = [
  [Sparkles, 'AI art direction', 'Six design directions with type, palette, rhythm and motion — never a generic layout.'],
  [Layers, 'Professional editor', 'Inline editing, drag and drop, responsive overrides, motion, global styles and custom code.'],
  [ShoppingBag, 'Online store', 'Variants, stock, discounts, gift cards, shipping, digital products and order management.'],
  [CalendarCheck, 'Bookings', 'Appointments, classes, tables and rooms — with deposits, reminders and self-service changes.'],
  [Users, 'CRM & invoicing', 'Contacts, timelines, pipeline, quotes, invoices and loyalty points in one place.'],
  [Mail, 'Marketing automation', 'Campaigns and no-code workflows triggered by orders, forms, carts and bookings.'],
  [Ticket, 'Events, courses & members', 'Ticketing, RSVPs, members-only pages and courses with progress tracking.'],
  [ShieldCheck, 'Domains, SEO & SSL', 'Custom domains, structured data, sitemaps, accessibility checks and analytics.'],
];

export function LandingScreen() {
  const nav = useNav();
  const [prompt, setPrompt] = useState('');
  const [ph, setPh] = useState(0);
  useEffect(() => { const t = setInterval(() => setPh((p) => (p + 1) % EXAMPLES.length), 3200); return () => clearInterval(t); }, []);
  const go = (p = prompt) => {
    try { if (p.trim()) sessionStorage.setItem('ewd:pending-prompt', p.trim()); } catch { /* ignore */ }
    nav.navigate('/new');
  };
  const showcase = useMemo(() => PRESETS.slice(0, 6).map((p) => buildSiteFromPreset(p, { name: p.defaultName, ownerId: 'x', location: 'Kimberley' })), []);
  const [active, setActive] = useState(1);

  return (
    <div className="bg-salt text-ink dark:bg-stealth dark:text-salt">
      <MarketingNav dark />
      {/* HERO — FlowWave stays exactly as it was; the split layout, laptop and ribbon sit on top of it. */}
      <section className="grain relative isolate overflow-hidden bg-stealth pb-14 pt-28 text-white sm:pt-32 lg:pb-20">
        <WhenNear><FlowWave className="opacity-90" colors={BRAND_WAVE} /></WhenNear>
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(10,13,12,.94)_0%,rgba(10,13,12,.72)_42%,rgba(10,13,12,.35)_100%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-stealth" />
        <Particles className="opacity-70" density={0.7} />
        <div className="relative mx-auto grid max-w-[1280px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-[1.28fr_1fr] lg:gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-venom/35 bg-white/[.04] px-3.5 py-1.5 text-[13px] font-medium text-white shadow-[0_0_24px_-8px_rgba(57,255,122,.6)] backdrop-blur animate-fade-up">
              <Sparkles className="h-3.5 w-3.5 text-venom" />AI website platform<span className="text-white/30">·</span><span className="text-stealth-200">Made in South Africa</span>
            </div>
            <h1 className="mt-7 text-[44px] font-bold leading-[1.04] tracking-[-.045em] animate-fade-up sm:text-[60px] lg:whitespace-nowrap lg:text-[54px] xl:text-[64px]" style={{ animationDelay: '60ms' }}>
              <span className="text-chrome-light">Describe it. We build it.</span><br />
              <em className="pr-2 font-bold italic text-venom [text-shadow:0_0_42px_rgba(57,255,122,.35)]">You own it.</em>
            </h1>
            <p className="mt-6 max-w-[540px] text-[17px] leading-relaxed text-stealth-200 animate-fade-up sm:text-[18px]" style={{ animationDelay: '120ms' }}>
              EWD turns one sentence into a complete multi-page website — then gives you a professional editor to make every detail yours.
            </p>
            <form onSubmit={(e) => { e.preventDefault(); go(); }} className="mt-8 max-w-[600px] animate-fade-up" style={{ animationDelay: '180ms' }}>
              <div className="flex flex-col gap-1.5 rounded-[22px] border border-white/[.12] bg-stealth/70 p-1.5 shadow-metal backdrop-blur-xl transition focus-within:border-venom/50 focus-within:shadow-[0_0_0_4px_rgba(57,255,122,.12)] sm:flex-row sm:rounded-full">
                <label className="flex flex-1 items-center gap-3 px-4">
                  <Sparkles className="h-4 w-4 shrink-0 text-venom" />
                  <input value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={EXAMPLES[ph]} className="h-11 w-full bg-transparent text-[15px] text-white placeholder:text-stealth-300 focus:outline-none" aria-label="Describe your website" />
                </label>
                <Button variant="accent" size="lg" type="submit" className="!rounded-full !px-6 font-semibold shadow-glow">Generate my site <ArrowRight className="h-4 w-4" /></Button>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-1 gap-y-1 text-[13px]">
                <span className="mr-1.5 text-stealth-300">Try</span>
                {['Restaurant', 'Church', 'Guesthouse', 'Online store', 'Agency'].map((t, k) => <span key={t} className="flex items-center gap-1">{k > 0 && <span className="text-white/20">·</span>}<button type="button" onClick={() => go(`A ${t.toLowerCase()} website`)} className="rounded px-1 text-stealth-100 underline decoration-white/0 underline-offset-4 transition hover:text-venom hover:decoration-venom/40">{t}</button></span>)}
                <a href="#how" className="ml-auto inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-1.5 text-[13px] font-medium text-white transition hover:border-white/40 hover:bg-white/5"><PlayCircle className="h-4 w-4" />See how it works</a>
              </div>
              <ContinueCard />
            </form>
            <FeatureRow className="mt-9 animate-fade-up [animation-delay:240ms]" />
          </div>
          <div className="relative animate-fade-up [animation-delay:200ms] lg:pl-4"><HeroLaptop /></div>
        </div>
        <div className="relative mx-auto mt-16 max-w-[1200px] px-5 sm:px-8 lg:mt-20"><StatsRow /></div>
        <div className="relative mx-auto mt-14 max-w-[1280px] px-5 sm:px-8"><FeatureCards /></div>
      </section>

      {/* EDITOR SHOWCASE */}
      <section className="relative isolate overflow-hidden bg-stealth pb-28 pt-10 text-white">
        <LightField />
        <div className="relative mx-auto max-w-[1120px] px-5 sm:px-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
            <div><div className="t-eyebrow text-venom">The editor</div><h2 className="mt-3 text-[30px] font-semibold tracking-[-.035em] text-chrome-light sm:text-[40px]">Every detail, yours to shape.</h2></div>
            <div className="hidden gap-0.5 rounded-full border border-white/10 bg-white/[.04] p-1 sm:flex">{showcase.slice(0, 4).map((s, i) => <button key={s.id} onClick={() => setActive(i)} className={cn('rounded-full px-3 py-1 text-[12px] transition-colors', active === i ? 'bg-venom font-medium text-stealth' : 'text-stealth-200 hover:text-white')}>{s.name}</button>)}</div>
          </div>
          <Reveal><Tilt max={3} glare={false} className="rounded-2xl"><div className="rounded-2xl p-px shadow-metal" style={{ background: 'linear-gradient(140deg,rgba(57,255,122,.45),rgba(140,149,146,.25) 30%,rgba(255,255,255,.06) 60%,rgba(57,255,122,.25))' }}><EditorVignette site={showcase[active]} /></div></Tilt></Reveal>
        </div>
      </section>

      {/* HOW IT WORKS — with the interactive 3D badge */}
      <section id="how" className="relative mx-auto grid max-w-[1200px] scroll-mt-24 items-center gap-10 px-5 py-28 sm:px-8 lg:grid-cols-[1fr_1.05fr]">
        <div>
          <SectionIntro eyebrow="How it works" title={<>From a sentence to a business, online.</>} body="Most website builders hand you a blank canvas. EWD starts with a finished, considered site — then gets out of your way." />
          <div className="relative mt-6 h-[300px] sm:h-[360px]">
            <div className="absolute inset-[12%] rounded-full bg-[radial-gradient(closest-side,rgba(57,255,122,.18),transparent)] blur-2xl" />
            <WhenNear margin="300px"><TitaniumCore className="absolute inset-0" fallback={<div className="flex h-full items-center justify-center"><LogoMark size={180} /></div>} /></WhenNear>
            <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 text-[11px] text-ink-faint dark:text-stealth-400">Drag to spin</span>
          </div>
        </div>
        <ol className="space-y-3">
          {[['01', 'Describe', 'Tell EWD about your business in plain language, or start from one of 54 professionally designed templates.'], ['02', 'Refine', 'Edit text in place, rearrange sections, adjust every breakpoint — or ask the AI to do it for you.'], ['03', 'Publish', 'Go live on a free EWD address in seconds. Connect your own domain with automatic SSL whenever you’re ready.']].map(([n, t, d], k) => (
            <Reveal key={n} delay={k * 90} as="li">
              <Tilt max={4} className="metal rounded-2xl">
                <div className="grid grid-cols-[56px_1fr] gap-4 p-6">
                  <span className="t-num flex h-11 w-11 items-center justify-center rounded-xl border border-venom/30 bg-venom/10 font-mono text-[13px] font-semibold text-venom-ink">{n}</span>
                  <div><h3 className="t-heading text-[18px] text-ink dark:text-white">{t}</h3><p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted dark:text-stealth-300">{d}</p></div>
                </div>
              </Tilt>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* EVERY SCREEN — floating laptop, tablet and phone */}
      <section className="relative isolate overflow-hidden border-y border-line bg-white py-24 dark:border-line-dark dark:bg-stealth-900">
        <LightField />
        <div className="relative mx-auto max-w-[1200px] px-5 sm:px-8">
          <SectionIntro align="center" eyebrow="Responsive by design" title="Perfect on every screen." body="Every site is checked at phone, tablet and desktop sizes before you see it — and you can fine-tune each one." />
          <div className="mt-6"><DeviceShowcase laptop={<TemplateThumb id={FEATURED_TEMPLATES[0]?.id ?? 'morning-ritual'} ratio={0.625} className="!absolute inset-0" />} tablet={<TemplateThumb id={FEATURED_TEMPLATES[1]?.id ?? 'smoke-salt'} ratio={1.333} className="!absolute inset-0" />} phone={<TemplateThumb id={FEATURED_TEMPLATES[2]?.id ?? 'verde-kitchen'} ratio={2.11} className="!absolute inset-0" />} /></div>
        </div>
      </section>

      {/* SHOWCASE ROWS */}
      <section className="border-b border-line dark:border-line-dark">
        <div className="mx-auto max-w-[1200px] divide-y divide-line px-5 dark:divide-line-dark sm:px-8">
          <div className="grid items-center gap-14 py-24 lg:grid-cols-2">
            <SectionIntro eyebrow="Design" title={<>Art-directed by AI. <span className="text-venom-ink">Refined by you.</span></>} body="Every site is composed with a deliberate type pairing, palette, rhythm and motion — the decisions a design studio makes, applied to your business in seconds." />
            <Reveal className="relative h-[300px] sm:h-[380px] lg:[perspective:1400px]">
              {FEATURED_TEMPLATES.slice(0, 3).map((t, k) => (
                // Flat on phones/tablets (3D layers here crashed iOS); tilted stack on desktop only.
                <div key={t.id} className="absolute w-[70%] transition-transform duration-700 lg:[transform:var(--t3d)] lg:hover:z-20 lg:hover:[transform:translateZ(60px)_rotateY(0deg)]" style={{ left: `${k * 15}%`, top: `${k * 15}%`, zIndex: k + 1, ['--t3d' as string]: `rotateY(-14deg) rotateX(6deg) translateZ(${k * 20}px)` }}>
                  <div className={cn('sheen overflow-hidden rounded-xl border border-line bg-white dark:border-white/10', k === 2 ? 'shadow-pop' : 'shadow-lift')}><TemplateThumb id={t.id} /></div>
                </div>
              ))}
            </Reveal>
          </div>
          <div className="grid items-center gap-14 py-24 lg:grid-cols-2">
            <Reveal className="order-2 lg:order-1">
              <Tilt max={4} className="metal rounded-2xl p-5" >
                <div aria-hidden>
                  <div className="mb-4 flex items-center justify-between"><span className="t-label">Hero · Layout & style</span><span className="flex gap-0.5 rounded-md bg-stealth-900/[.05] p-0.5 dark:bg-white/[.06]">{[Monitor, Tablet, Smartphone].map((I, k) => <span key={k} className={cn('flex h-6 w-7 items-center justify-center rounded', k === 2 ? 'bg-white text-ink shadow-card dark:bg-white/15 dark:text-white' : 'text-ink-faint')}><I className="h-3.5 w-3.5" /></span>)}</span></div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {[['Heading font', 'Instrument Serif'], ['Body font', 'Geist'], ['Spacing', 'Generous'], ['Entrance', 'Fade up']].map(([l, v]) => <div key={l}><div className="mb-1.5 text-xs text-ink-muted dark:text-stealth-300">{l}</div><div className="flex h-8 items-center justify-between rounded-lg border border-line bg-white px-2.5 text-[13px] text-ink dark:border-line-dark dark:bg-white/5 dark:text-salt">{v}<ChevronDown className="h-3.5 w-3.5 text-ink-faint" /></div></div>)}
                  </div>
                  <div className="mt-4 grid grid-cols-5 gap-1.5">{['#0A0D0C', '#1A1F1D', '#8C9592', '#F3F5F4', '#39FF7A'].map((c) => <span key={c} className="h-8 rounded-md ring-1 ring-black/10 dark:ring-white/10" style={{ background: c }} />)}</div>
                  <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-xs text-ink-muted dark:border-line-dark dark:text-stealth-300"><span>Mobile override · Hidden on phones</span><span className="inline-flex h-[18px] w-8 items-center rounded-full bg-venom px-0.5"><span className="ml-auto h-3.5 w-3.5 rounded-full bg-white" /></span></div>
                </div>
              </Tilt>
            </Reveal>
            <SectionIntro className="order-1 lg:order-2" eyebrow="Editor" title={<>A visual editor built for real work.</>} body="Inline editing, layers, responsive overrides, global styles, motion and version history. Powerful enough for agencies, calm enough for first-timers." />
          </div>
          <div className="grid items-center gap-14 py-24 lg:grid-cols-2">
            <SectionIntro eyebrow="Business" title={<>Run the business behind the website.</>} body="Sell products, take bookings, manage customers, send invoices and automate marketing — all from the same place your website lives." />
            <Reveal>
              <div className="grid gap-3 sm:grid-cols-2" aria-hidden>
                <Tilt max={4} className="metal rounded-2xl p-4 sm:col-span-2">
                  <div className="flex items-baseline justify-between"><span className="t-label">Revenue · 30 days</span><span className="text-xs font-medium text-venom-ink">+18.4%</span></div>
                  <div className="t-num mt-2 text-[28px] font-semibold tracking-tight text-ink dark:text-white">R48 920</div>
                  <svg viewBox="0 0 300 60" className="mt-3 h-14 w-full"><defs><linearGradient id="rev" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#39FF7A" stopOpacity=".35" /><stop offset="1" stopColor="#39FF7A" stopOpacity="0" /></linearGradient></defs><path d="M0 48 L25 44 L50 46 L75 36 L100 38 L125 30 L150 33 L175 24 L200 26 L225 18 L250 20 L275 10 L300 12 L300 60 L0 60Z" fill="url(#rev)" /><path d="M0 48 L25 44 L50 46 L75 36 L100 38 L125 30 L150 33 L175 24 L200 26 L225 18 L250 20 L275 10 L300 12" fill="none" strokeWidth="2" className="stroke-venom-700 dark:stroke-venom" /></svg>
                  <div className="mt-1 text-[10.5px] text-ink-faint">Sample dashboard</div>
                </Tilt>
                <Tilt max={5} className="metal rounded-2xl p-4">
                  <span className="t-label">Today’s bookings</span>
                  {[['09:00', 'Cut & blow-dry'], ['11:30', 'Balayage'], ['14:00', 'Gel manicure']].map(([t, n]) => <div key={t} className="mt-3 flex items-center gap-3 text-[13px]"><span className="t-num w-11 font-mono text-xs text-ink-faint">{t}</span><span className="text-ink dark:text-salt">{n}</span></div>)}
                </Tilt>
                <Tilt max={5} className="metal rounded-2xl p-4">
                  <span className="t-label">Latest order</span>
                  <div className="mt-3 text-[13px] text-ink dark:text-salt">#1042 · Linen Shirt × 2</div>
                  <div className="mt-1 flex items-center justify-between text-xs text-ink-muted"><span>Paid · PayFast</span><Badge tone="success" dot>Ready</Badge></div>
                </Tilt>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* CAPABILITIES */}
      <section className="relative isolate mx-auto max-w-[1200px] px-5 py-28 sm:px-8">
        <SectionIntro eyebrow="Capabilities" title="Everything included. Nothing bolted on." body="Every AI-built site stays fully editable — and every business tool works on day one." />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map(([Icon, t, d], k) => (
            <Reveal key={t} delay={(k % 4) * 70}>
              <Tilt max={6} className="metal h-full rounded-2xl">
                <div className="sheen h-full rounded-2xl p-6">
                  <span className="tilt-pop flex h-10 w-10 items-center justify-center rounded-xl border border-venom/25 bg-venom/10"><Icon className="h-[18px] w-[18px] text-venom-ink" strokeWidth={1.9} /></span>
                  <h3 className="mt-5 text-[15px] font-semibold tracking-[-.01em] text-ink dark:text-white">{t}</h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted dark:text-stealth-300">{d}</p>
                </div>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </section>

      {/* TEMPLATES */}
      <section className="border-t border-line bg-white py-28 dark:border-line-dark dark:bg-stealth-900">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionIntro eyebrow="Templates" title="Start from something considered." body="54 complete websites across 18 industries — each with its own type, palette and composition." />
            <Link href="/templates"><Button variant="secondary" className="!rounded-full">Browse all templates <ArrowRight className="h-4 w-4" /></Button></Link>
          </div>
          <div className="mt-14 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED_TEMPLATES.map((t, i) => (
              <Reveal key={t.id} delay={(i % 3) * 70}>
                <Link href={`/templates/${t.id}`} className="group block">
                  <Tilt max={6} className="rounded-xl"><div className="sheen overflow-hidden rounded-xl border border-line shadow-card transition-shadow group-hover:shadow-pop dark:border-white/10 dark:group-hover:border-venom/30"><TemplateThumb id={t.id} /></div></Tilt>
                  <div className="mt-3.5 flex items-baseline justify-between gap-3"><span className="text-[15px] font-medium text-ink transition-colors group-hover:text-venom-ink dark:text-white">{t.name}</span><span className="text-[13px] text-ink-faint">{t.category}</span></div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <PricingTable />

      {/* CTA */}
      <section className="grain relative isolate overflow-hidden bg-stealth py-28 text-center text-white">
        <WhenNear><FlowWave className="opacity-50" interactive={false} colors={BRAND_WAVE} /></WhenNear>
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_70%_at_50%_50%,rgba(57,255,122,.10),transparent)]" />
        <Particles density={0.5} />
        <div className="relative mx-auto max-w-2xl px-5">
          <LogoMark size={64} className="mx-auto shadow-glow" />
          <div className="t-eyebrow mt-6 text-venom">Get started</div>
          <h2 className="mt-5 text-[40px] font-bold leading-[1.04] tracking-[-.04em] text-chrome-light sm:text-[60px]">Your website is one sentence away.</h2>
          <p className="mt-5 text-[17px] text-stealth-200">Free to start. No credit card. Publish today.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3"><Button variant="accent" size="lg" className="!rounded-full font-semibold shadow-glow" onClick={() => go('')}>Start building — no sign-up needed <ArrowRight className="h-4 w-4" /></Button><Link href="/templates"><Button size="lg" variant="secondary" className="!rounded-full !border-white/20 !bg-transparent !text-white hover:!bg-white/10">See templates</Button></Link></div>
        </div>
      </section>
      <MarketingFooter />
    </div>
  );
}

export function PricingTable({ standalone }: { standalone?: boolean }) {
  const [annual, setAnnual] = useState(true);
  const user = useSession((s) => s.user);
  return (
    <section className={cn('mx-auto max-w-[1200px] px-5 sm:px-8', standalone ? 'pb-28 pt-36' : 'py-28')}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <div className="t-eyebrow text-venom-ink">Pricing</div>
          <h2 className="t-display mt-4 text-[40px] text-chrome sm:text-[54px]">Simple plans that grow with you.</h2>
          <p className="mt-4 text-[16px] text-ink-muted dark:text-denim-300">Pay in rand with PayFast — card, Instant EFT or SnapScan. Cancel any time — you’re never charged without choosing a plan.</p>
        </div>
        <Segmented label="Billing period" value={annual ? 'year' : 'month'} onChange={(v) => setAnnual(v === 'year')} options={[{ value: 'month', label: 'Monthly' }, { value: 'year', label: <>Annual <span className="text-ink-faint">· 2 months free</span></> }]} />
      </div>
      <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {PLAN_ORDER.map((id, k) => {
          const p = PLANS[id];
          const price = annual ? Math.round((p.priceZAR * 10) / 12) : p.priceZAR;
          const card = (
            <div className={cn('relative flex h-full flex-col rounded-[18px] p-7', p.featured ? 'bg-white dark:bg-[linear-gradient(170deg,#1A201E_0%,#0A0D0C_70%)]' : 'metal')}>
              {p.featured && <div aria-hidden className="pointer-events-none absolute inset-x-6 top-0 h-24 rounded-b-full bg-[radial-gradient(closest-side,rgba(57,255,122,.22),transparent)] blur-xl" />}
              <div className="relative flex items-center justify-between gap-2"><h3 className="text-[16px] font-semibold text-ink dark:text-white">{p.name}</h3>{p.featured && <span className="rounded-full bg-venom px-2.5 py-0.5 text-[11px] font-semibold text-stealth shadow-glow">Most popular</span>}</div>
              <p className="relative mt-1.5 min-h-[40px] text-[13px] leading-snug text-ink-muted dark:text-stealth-300">{p.tagline}</p>
              <div className="relative mt-6 flex items-baseline gap-1"><span className="t-display t-num text-[50px] text-ink dark:text-white">R{price}</span><span className="text-[13px] text-ink-faint">/month</span></div>
              <p className="relative h-4 text-xs text-ink-faint">{p.priceZAR > 0 && annual ? `R${(p.priceZAR * 10).toLocaleString('en-ZA')} billed yearly` : p.priceZAR > 0 ? `≈ $${p.priceUSD} USD` : 'Free forever'}</p>
              <Link href={user && !user.isGuest ? '/dashboard/billing' : id === 'free' ? '/new' : '/signup'} className="relative mt-6"><Button className={cn('w-full !rounded-full font-semibold', p.featured && 'shadow-glow')} variant={p.featured ? 'accent' : 'secondary'}>{id === 'free' ? 'Start free' : `Choose ${p.name}`}</Button></Link>
              <ul className="relative mt-7 flex-1 space-y-3 border-t border-line pt-6 text-[13.5px] dark:border-white/[.08]">{p.features.map((f) => <li key={f} className="flex gap-2.5 text-ink-soft dark:text-stealth-100"><Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-venom-ink" strokeWidth={2.75} />{f}</li>)}</ul>
            </div>
          );
          return (
            <Reveal key={id} delay={k * 80} className="h-full">
              <Tilt max={5} className="h-full rounded-[18px]">
                {p.featured ? <div className="h-full rounded-[19px] p-px shadow-[0_30px_80px_-30px_rgba(57,255,122,.45)]" style={{ background: 'linear-gradient(160deg,#39FF7A,rgba(57,255,122,.15) 45%,rgba(140,149,146,.35))' }}>{card}</div> : card}
              </Tilt>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

export function PricingScreen() {
  return <div className="relative isolate min-h-screen overflow-hidden bg-salt text-ink dark:bg-stealth dark:text-salt"><LightField className="opacity-70" /><MarketingNav /><PricingTable standalone /><MarketingFooter /></div>;
}

