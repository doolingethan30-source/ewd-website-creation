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
  const links = [['Templates', '/templates'], ['Pricing', '/pricing'], ['Help', '/help']];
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
    ['Resources', [['Help centre', '/help'], ['Sign in', '/login'], ['Create an account', '/signup']]],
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

export { MinimalLanding as LandingScreen } from './landing-minimal';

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

