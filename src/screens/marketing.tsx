'use client';
import { ArrowRight, CalendarCheck, Check, ChevronDown, Layers, Mail, Menu, Monitor, ShieldCheck, ShoppingBag, Smartphone, Sparkles, Tablet, Ticket, Users, X } from 'lucide-react';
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
import { Logo, ThemeToggle, useSession } from '@/ui/brand';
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
    <header className={cn('fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-300', onDark ? 'border-b border-transparent' : 'border-b border-line bg-salt/90 backdrop-blur-md dark:border-line-dark dark:bg-denim-950/90')}>
      <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-8 px-5 sm:px-8">
        <Link href="/" className={onDark ? 'text-white [&_rect]:!fill-salt [&_path]:!text-denim-900 [&_span_span]:!text-denim-200' : 'text-ink dark:text-white'}><Logo /></Link>
        <nav className="hidden items-center gap-0.5 md:flex" aria-label="Main">
          {links.map(([l, h]) => <Link key={h} href={h} className={cn('rounded-md px-3 py-1.5 text-[13.5px] font-medium transition-colors', onDark ? 'text-denim-200 hover:text-white' : 'text-ink-muted hover:text-ink dark:text-denim-200 dark:hover:text-white')}>{l}</Link>)}
        </nav>
        <div className="ml-auto hidden items-center gap-1.5 md:flex">
          <ThemeToggle className={onDark ? '!text-denim-200 hover:!bg-white/10 hover:!text-white' : ''} />
          {!member && <Link href="/login" className={cn('rounded-md px-3 py-1.5 text-[13.5px] font-medium transition-colors', onDark ? 'text-denim-100 hover:text-white' : 'text-ink-soft hover:text-ink dark:text-denim-100 dark:hover:text-white')}>Sign in</Link>}
          <Link href={member ? '/dashboard' : user ? '/dashboard' : '/new'}>
            <Button size="sm" className={onDark ? '!bg-white !text-denim-950 hover:!bg-salt !shadow-none' : ''}>{member ? 'Dashboard' : user ? 'Continue building' : 'Start building'}<ArrowRight className="h-3.5 w-3.5" /></Button>
          </Link>
        </div>
        <button className={cn('ml-auto rounded-md p-1.5 md:hidden', onDark ? 'text-white' : 'text-ink dark:text-white')} onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
      </div>
      {open && (
        <div className="border-t border-line bg-salt px-5 pb-6 pt-2 dark:border-line-dark dark:bg-denim-950 md:hidden">
          {links.map(([l, h]) => <Link key={h} href={h} className="flex items-center justify-between border-b border-line py-3.5 text-[15px] font-medium text-ink dark:border-line-dark dark:text-salt" onClick={() => setOpen(false)}>{l}<ArrowRight className="h-4 w-4 text-ink-faint" /></Link>)}
          <div className="mt-5 grid grid-cols-2 gap-2"><Link href={member ? '/dashboard' : '/login'}><Button variant="secondary" className="w-full">{member ? 'Dashboard' : 'Sign in'}</Button></Link><Link href={user ? '/dashboard' : '/new'}><Button className="w-full">{user ? 'Continue building' : 'Start building'}</Button></Link></div>
        </div>
      )}
    </header>
  );
}

export function MarketingFooter() {
  const cols: [string, [string, string][]][] = [
    ['Product', [['Templates', '/templates'], ['AI website builder', '/new'], ['Pricing', '/pricing']]],
    ['Resources', [['Setup guide', '/docs/setup'], ['Sign in', '/login'], ['Create an account', '/signup']]],
    ['Company', [['EWD Digital', 'https://ewdmarketing.co.za'], ['hello@ewdmarketing.co.za', 'mailto:hello@ewdmarketing.co.za']]],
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
    <div className={cn('relative overflow-hidden bg-white', className)} style={{ height }}>
      <div className="pointer-events-none absolute left-0 top-0 origin-top-left" style={{ width: 1280, transform: `scale(${scale})` }} aria-hidden>
        <SiteRenderer site={site} page={site.pages[pageIndex]} editable={false} thumbnail currentPath={site.pages[pageIndex].path} />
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
function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const [ref, v] = useInView<HTMLDivElement>();
  return <div ref={ref} className={cn('transition-all duration-700 ease-out', v ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0', className)} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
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
      <div className="t-eyebrow text-ink-faint dark:text-denim-300">{eyebrow}</div>
      <h2 className="t-display mt-4 text-[40px] text-ink dark:text-white sm:text-[52px]">{title}</h2>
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
        <span className="ml-auto rounded-md bg-kumquat px-2.5 py-1 text-[11px] font-medium text-white sm:ml-0">Publish</span>
      </div>
      <div className="grid grid-cols-[168px_1fr_208px] max-lg:grid-cols-[1fr]">
        <div className="hidden border-r border-white/[.08] p-3 lg:block">
          <div className="t-eyebrow mb-2 px-1.5 text-[10px] text-denim-300">Layers</div>
          {['Navigation', 'Hero', 'Features', 'Image + text', 'Stats', 'Testimonials', 'Call to action', 'Footer'].map((l, k) => <div key={l} className={cn('flex items-center gap-2 rounded-md px-1.5 py-1.5 text-[12px]', k === 1 ? 'bg-white/[.08] text-white' : 'text-denim-300')}><span className={cn('h-1 w-1 rounded-full', k === 1 ? 'bg-kumquat' : 'bg-white/20')} />{l}</div>)}
        </div>
        <div className="relative bg-white">
          <div className="pointer-events-none absolute inset-x-5 top-[56px] z-10 h-[220px] rounded-sm outline outline-[1.5px] outline-kumquat"><span className="absolute -top-[18px] left-0 rounded-t-sm bg-kumquat px-1.5 py-px text-[10px] font-medium text-white">Hero</span></div>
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
    <div className="bg-salt text-ink dark:bg-denim-950 dark:text-salt">
      <MarketingNav dark />
      {/* HERO — the FlowWave background and its overlay are intentionally unchanged. */}
      <section className="relative isolate overflow-hidden bg-denim-900 pb-28 pt-36 text-white sm:pt-44">
        <FlowWave className="opacity-90" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(80%_60%_at_50%_0%,rgba(11,23,38,.0),rgba(11,23,38,.85))]" />
        <div className="relative mx-auto max-w-[1200px] px-5 text-center sm:px-8">
          <div className="t-eyebrow mx-auto flex w-fit items-center gap-3 text-denim-200 animate-fade-up">
            <span className="h-px w-8 bg-white/25" />AI website platform<span className="hidden text-white/30 sm:inline">/</span><span className="hidden text-denim-300 sm:inline">Made in South Africa</span><span className="h-px w-8 bg-white/25" />
          </div>
          <h1 className="t-display mx-auto mt-8 max-w-[900px] text-[52px] text-white animate-fade-up sm:text-[84px] lg:text-[96px]" style={{ animationDelay: '60ms' }}>
            Describe it. We build it.<br /><em className="text-denim-100">You own it.</em>
          </h1>
          <p className="mx-auto mt-7 max-w-[560px] text-[17px] leading-relaxed text-denim-200 animate-fade-up sm:text-[18px]" style={{ animationDelay: '120ms' }}>
            EWD turns one sentence into a complete multi-page website — then gives you a professional editor to make every detail yours.
          </p>
          <form onSubmit={(e) => { e.preventDefault(); go(); }} className="mx-auto mt-10 max-w-[640px] animate-fade-up" style={{ animationDelay: '180ms' }}>
            <div className="flex flex-col gap-1.5 rounded-xl bg-denim-950/85 p-1.5 ring-1 ring-white/[.14] transition-shadow focus-within:ring-white/30 sm:flex-row">
              <label className="flex flex-1 items-center gap-3 px-3.5">
                <span className="t-eyebrow shrink-0 text-[10.5px] text-denim-300">Prompt</span>
                <span className="h-4 w-px bg-white/15" />
                <input value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={EXAMPLES[ph]} className="h-11 w-full bg-transparent text-[15px] text-white placeholder:text-denim-300/80 focus:outline-none" aria-label="Describe your website" />
              </label>
              <Button variant="accent" size="lg" type="submit" className="sm:w-auto">Generate my site <ArrowRight className="h-4 w-4" /></Button>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-1 gap-y-1 text-[13px]">
              <span className="mr-1.5 text-denim-300">Try</span>
              {['Restaurant', 'Church', 'Guesthouse', 'Online store', 'Agency'].map((t, k) => <span key={t} className="flex items-center gap-1">{k > 0 && <span className="text-white/20">·</span>}<button type="button" onClick={() => go(`A ${t.toLowerCase()} website`)} className="rounded px-1 text-denim-100 underline decoration-white/0 underline-offset-4 transition hover:text-white hover:decoration-white/40">{t}</button></span>)}
            </div>
            <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-2 text-[12.5px] text-denim-300">
              {['No sign-up needed to start', 'Free plan, no card', 'Publish to yourname.ewdmarketing.co.za'].map((t) => <li key={t} className="flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-denim-200" />{t}</li>)}
            </ul>
            <ContinueCard />
          </form>
        </div>
        <Reveal className="relative mx-auto mt-20 max-w-[1120px] px-5 sm:px-8">
          <div className="mb-3 flex items-center justify-between gap-3 text-[12px] text-denim-300">
            <span className="t-eyebrow text-[10.5px]">The editor</span>
            <div className="hidden gap-0.5 rounded-lg bg-white/[.06] p-0.5 sm:flex">{showcase.slice(0, 4).map((s, i) => <button key={s.id} onClick={() => setActive(i)} className={cn('rounded-md px-2.5 py-1 text-[12px] transition-colors', active === i ? 'bg-white/[.14] text-white' : 'text-denim-300 hover:text-white')}>{s.name}</button>)}</div>
          </div>
          <EditorVignette site={showcase[active]} />
        </Reveal>
      </section>

      {/* PROOF */}
      <section className="border-b border-line dark:border-line-dark">
        <div className="mx-auto grid max-w-[1200px] grid-cols-2 px-5 sm:px-8 lg:grid-cols-4">
          {[['54', 'Art-directed templates'], ['30', 'Editable section types'], ['18', 'Industries covered'], ['R0', 'To build and publish']].map(([v, l], k) => (
            <div key={l} className={cn('py-10', k % 2 ? 'pl-6 sm:pl-10' : 'pr-6', k > 0 && 'lg:border-l lg:border-line lg:pl-10 dark:lg:border-line-dark', k % 2 === 1 && 'border-l border-line dark:border-line-dark', k > 1 && 'border-t border-line dark:border-line-dark lg:border-t-0')}>
              <div className="t-display t-num text-[44px] text-ink dark:text-white">{v}</div>
              <div className="mt-1 text-[13.5px] text-ink-muted dark:text-denim-300">{l}</div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto grid max-w-[1200px] gap-14 px-5 py-28 sm:px-8 lg:grid-cols-[1fr_1.1fr]">
        <SectionIntro eyebrow="How it works" title={<>From a sentence to a business, online.</>} body="Most website builders hand you a blank canvas. EWD starts with a finished, considered site — then gets out of your way." />
        <ol className="border-t border-line dark:border-line-dark">
          {[['01', 'Describe', 'Tell EWD about your business in plain language, or start from one of 54 professionally designed templates.'], ['02', 'Refine', 'Edit text in place, rearrange sections, adjust every breakpoint — or ask the AI to do it for you.'], ['03', 'Publish', 'Go live on a free EWD address in seconds. Connect your own domain with automatic SSL whenever you’re ready.']].map(([n, t, d], k) => (
            <Reveal key={n} delay={k * 80}>
              <li className="grid grid-cols-[56px_1fr] gap-4 border-b border-line py-7 dark:border-line-dark">
                <span className="t-eyebrow pt-1 text-ink-faint">{n}</span>
                <div><h3 className="t-heading text-[18px] text-ink dark:text-white">{t}</h3><p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted dark:text-denim-300">{d}</p></div>
              </li>
            </Reveal>
          ))}
        </ol>
      </section>

      {/* SHOWCASE ROWS */}
      <section className="border-y border-line bg-white dark:border-line-dark dark:bg-denim-900">
        <div className="mx-auto max-w-[1200px] divide-y divide-line px-5 dark:divide-line-dark sm:px-8">
          <div className="grid items-center gap-14 py-24 lg:grid-cols-2">
            <SectionIntro eyebrow="Design" title={<>Art-directed by AI. <em className="text-ink-muted dark:text-denim-300">Refined by you.</em></>} body="Every site is composed with a deliberate type pairing, palette, rhythm and motion — the decisions a design studio makes, applied to your business in seconds." />
            <Reveal className="relative h-[380px]">
              {FEATURED_TEMPLATES.slice(0, 3).map((t, k) => (
                <div key={t.id} className={cn('absolute w-[70%] overflow-hidden rounded-xl border border-line bg-white dark:border-line-dark', k === 2 ? 'shadow-pop' : 'shadow-lift')} style={{ left: `${k * 15}%`, top: `${k * 15}%`, zIndex: k + 1, opacity: k === 2 ? 1 : 0.92 }}>
                  <TemplateThumb id={t.id} />
                </div>
              ))}
            </Reveal>
          </div>
          <div className="grid items-center gap-14 py-24 lg:grid-cols-2">
            <Reveal className="order-2 lg:order-1">
              <div className="rounded-xl border border-line bg-salt-50 p-5 dark:border-line-dark dark:bg-white/[.03]" aria-hidden>
                <div className="mb-4 flex items-center justify-between"><span className="t-label">Hero · Layout & style</span><span className="flex gap-0.5 rounded-md bg-denim-900/[.05] p-0.5 dark:bg-white/[.06]">{[Monitor, Tablet, Smartphone].map((I, k) => <span key={k} className={cn('flex h-6 w-7 items-center justify-center rounded', k === 2 ? 'bg-white text-ink shadow-card dark:bg-white/15 dark:text-white' : 'text-ink-faint')}><I className="h-3.5 w-3.5" /></span>)}</span></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  {[['Heading font', 'Instrument Serif'], ['Body font', 'Geist'], ['Spacing', 'Generous'], ['Entrance', 'Fade up']].map(([l, v]) => <div key={l}><div className="mb-1.5 text-xs text-ink-muted">{l}</div><div className="flex h-8 items-center justify-between rounded-lg border border-line bg-white px-2.5 text-[13px] text-ink dark:border-line-dark dark:bg-white/5 dark:text-salt">{v}<ChevronDown className="h-3.5 w-3.5 text-ink-faint" /></div></div>)}
                </div>
                <div className="mt-4 grid grid-cols-5 gap-1.5">{['#0B1726', '#1E3A5F', '#F5F2EC', '#FFFFFF', '#F7882F'].map((c) => <span key={c} className="h-8 rounded-md ring-1 ring-black/10" style={{ background: c }} />)}</div>
                <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-xs text-ink-muted dark:border-line-dark"><span>Mobile override · Hidden on phones</span><span className="inline-flex h-[18px] w-8 items-center rounded-full bg-denim-900 px-0.5 dark:bg-kumquat"><span className="ml-auto h-3.5 w-3.5 rounded-full bg-white" /></span></div>
              </div>
            </Reveal>
            <SectionIntro className="order-1 lg:order-2" eyebrow="Editor" title={<>A visual editor built for real work.</>} body="Inline editing, layers, responsive overrides, global styles, motion and version history. Powerful enough for agencies, calm enough for first-timers." />
          </div>
          <div className="grid items-center gap-14 py-24 lg:grid-cols-2">
            <SectionIntro eyebrow="Business" title={<>Run the business behind the website.</>} body="Sell products, take bookings, manage customers, send invoices and automate marketing — all from the same place your website lives." />
            <Reveal>
              <div className="grid gap-3 sm:grid-cols-2" aria-hidden>
                <div className="rounded-xl border border-line bg-white p-4 dark:border-line-dark dark:bg-white/[.03] sm:col-span-2">
                  <div className="flex items-baseline justify-between"><span className="t-label">Revenue · 30 days</span><span className="text-xs text-emerald-700 dark:text-emerald-300">+18.4%</span></div>
                  <div className="t-num mt-2 text-[28px] font-semibold tracking-tight text-ink dark:text-white">R48 920</div>
                  <svg viewBox="0 0 300 60" className="mt-3 h-14 w-full"><path d="M0 48 L25 44 L50 46 L75 36 L100 38 L125 30 L150 33 L175 24 L200 26 L225 18 L250 20 L275 10 L300 12" fill="none" stroke="currentColor" strokeWidth="1.75" className="text-denim-600 dark:text-denim-200" /><path d="M0 48 L25 44 L50 46 L75 36 L100 38 L125 30 L150 33 L175 24 L200 26 L225 18 L250 20 L275 10 L300 12 L300 60 L0 60Z" className="fill-denim-600/[.06] dark:fill-white/[.04]" /></svg>
                </div>
                <div className="rounded-xl border border-line bg-white p-4 dark:border-line-dark dark:bg-white/[.03]">
                  <span className="t-label">Today’s bookings</span>
                  {[['09:00', 'Cut & blow-dry'], ['11:30', 'Balayage'], ['14:00', 'Gel manicure']].map(([t, n]) => <div key={t} className="mt-3 flex items-center gap-3 text-[13px]"><span className="t-num w-11 font-mono text-xs text-ink-faint">{t}</span><span className="text-ink dark:text-salt">{n}</span></div>)}
                </div>
                <div className="rounded-xl border border-line bg-white p-4 dark:border-line-dark dark:bg-white/[.03]">
                  <span className="t-label">Latest order</span>
                  <div className="mt-3 text-[13px] text-ink dark:text-salt">#1042 · Linen Shirt × 2</div>
                  <div className="mt-1 flex items-center justify-between text-xs text-ink-muted"><span>Paid · PayFast</span><Badge tone="success" dot>Ready</Badge></div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* CAPABILITIES */}
      <section className="mx-auto max-w-[1200px] px-5 py-28 sm:px-8">
        <SectionIntro eyebrow="Capabilities" title="Everything included. Nothing bolted on." body="Every AI-built site stays fully editable — and every business tool works on day one." />
        <div className="mt-14 grid border-l border-t border-line dark:border-line-dark sm:grid-cols-2 lg:grid-cols-4">
          {CAPABILITIES.map(([Icon, t, d]) => (
            <div key={t} className="border-b border-r border-line p-6 dark:border-line-dark">
              <Icon className="h-[18px] w-[18px] text-ink-soft dark:text-denim-100" strokeWidth={1.75} />
              <h3 className="mt-5 text-[15px] font-semibold tracking-[-.01em] text-ink dark:text-white">{t}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-muted dark:text-denim-300">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TEMPLATES */}
      <section className="border-t border-line bg-white py-28 dark:border-line-dark dark:bg-denim-900">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionIntro eyebrow="Templates" title="Start from something considered." body="54 complete websites across 18 industries — each with its own type, palette and composition." />
            <Link href="/templates"><Button variant="secondary">Browse all templates <ArrowRight className="h-4 w-4" /></Button></Link>
          </div>
          <div className="mt-14 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURED_TEMPLATES.map((t, i) => (
              <Reveal key={t.id} delay={(i % 3) * 70}>
                <Link href={`/templates/${t.id}`} className="group block">
                  <div className="overflow-hidden rounded-xl border border-line transition-shadow group-hover:shadow-lift dark:border-line-dark"><TemplateThumb id={t.id} /></div>
                  <div className="mt-3.5 flex items-baseline justify-between gap-3"><span className="text-[15px] font-medium text-ink dark:text-white">{t.name}</span><span className="text-[13px] text-ink-faint">{t.category}</span></div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <PricingTable />

      {/* CTA */}
      <section className="relative isolate overflow-hidden bg-denim-900 py-24 text-center text-white">
        <FlowWave className="opacity-50" interactive={false} />
        <div className="relative mx-auto max-w-2xl px-5">
          <div className="t-eyebrow text-denim-300">Get started</div>
          <h2 className="t-display mt-5 text-[44px] sm:text-[60px]">Your website is one sentence away.</h2>
          <p className="mt-5 text-[17px] text-denim-200">Free to start. No credit card. Publish today.</p>
          <div className="mt-9 flex flex-wrap justify-center gap-3"><Button variant="accent" size="lg" onClick={() => go('')}>Start building — no sign-up needed <ArrowRight className="h-4 w-4" /></Button><Link href="/templates"><Button size="lg" variant="secondary" className="!border-white/20 !bg-transparent !text-white hover:!bg-white/10">See templates</Button></Link></div>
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
          <div className="t-eyebrow text-ink-faint dark:text-denim-300">Pricing</div>
          <h2 className="t-display mt-4 text-[40px] text-ink dark:text-white sm:text-[52px]">Simple plans that grow with you.</h2>
          <p className="mt-4 text-[16px] text-ink-muted dark:text-denim-300">Pay in rand with PayFast — card, Instant EFT or SnapScan. Cancel any time — you’re never charged without choosing a plan.</p>
        </div>
        <Segmented label="Billing period" value={annual ? 'year' : 'month'} onChange={(v) => setAnnual(v === 'year')} options={[{ value: 'month', label: 'Monthly' }, { value: 'year', label: <>Annual <span className="text-ink-faint">· 2 months free</span></> }]} />
      </div>
      <div className="mt-12 grid overflow-hidden rounded-2xl border border-line bg-white dark:border-line-dark dark:bg-denim-900 md:grid-cols-2 lg:grid-cols-4">
        {PLAN_ORDER.map((id, k) => {
          const p = PLANS[id];
          const price = annual ? Math.round((p.priceZAR * 10) / 12) : p.priceZAR;
          return (
            <div key={id} className={cn('relative flex flex-col p-7', k > 0 && 'border-t border-line dark:border-line-dark md:border-t-0', k % 2 === 1 && 'md:border-l lg:border-l', k === 2 && 'lg:border-l md:border-t lg:border-t-0', k === 3 && 'md:border-t lg:border-t-0', 'border-line dark:border-line-dark', p.featured && 'bg-salt-50 dark:bg-white/[.03]')}>
              {p.featured && <span className="absolute inset-x-0 top-0 h-0.5 bg-kumquat" />}
              <div className="flex items-center justify-between gap-2"><h3 className="text-[15px] font-semibold text-ink dark:text-white">{p.name}</h3>{p.featured && <Badge tone="accent">Most popular</Badge>}</div>
              <p className="mt-1.5 min-h-[40px] text-[13px] leading-snug text-ink-muted dark:text-denim-300">{p.tagline}</p>
              <div className="mt-6 flex items-baseline gap-1"><span className="t-display t-num text-[52px] text-ink dark:text-white">R{price}</span><span className="text-[13px] text-ink-faint">/month</span></div>
              <p className="h-4 text-xs text-ink-faint">{p.priceZAR > 0 && annual ? `R${(p.priceZAR * 10).toLocaleString('en-ZA')} billed yearly` : p.priceZAR > 0 ? `≈ $${p.priceUSD} USD` : 'Free forever'}</p>
              <Link href={user && !user.isGuest ? '/dashboard/billing' : id === 'free' ? '/new' : '/signup'} className="mt-6"><Button className="w-full" variant={p.featured ? 'primary' : 'secondary'}>{id === 'free' ? 'Start free' : `Choose ${p.name}`}</Button></Link>
              <ul className="mt-7 flex-1 space-y-3 border-t border-line pt-6 text-[13.5px] dark:border-line-dark">{p.features.map((f) => <li key={f} className="flex gap-2.5 text-ink-soft dark:text-denim-100"><Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-ink dark:text-white" strokeWidth={2.5} />{f}</li>)}</ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function PricingScreen() {
  return <div className="min-h-screen bg-salt text-ink dark:bg-denim-950 dark:text-salt"><MarketingNav /><PricingTable standalone /><MarketingFooter /></div>;
}

