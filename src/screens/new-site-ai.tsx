'use client';
import { ArrowRight, BedDouble, Briefcase, Building2, CalendarDays, Camera, Check, ChevronDown, Church, Dumbbell, FileText, GraduationCap, ImagePlus, Laptop, Layers, Scissors, ShoppingBag, SlidersHorizontal, Sparkles, Upload, Utensils, X, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AI_COST, limitsFor } from '@/core/plans';
import { DIRECTIONS } from '@/core/design';
import { googleFontsUrl } from '@/core/fonts';
import { EXTRA_FEATURES, NOTES_LIMIT, TONES, WEBSITE_TYPES, type GenHints } from '@/core/gen/hints';
import type { UserProfile as User } from '@/core/types';
import { Link } from '@/lib/nav';
import { Tilt } from '@/ui/fx';
import { cn, toast } from '@/ui/kit';

export interface GenAssets { logo: File | null; photos: File[]; notesName: string | null }
export const NO_ASSETS: GenAssets = { logo: null, photos: [], notesName: null };

const CATEGORIES: { id: string; label: string; icon: LucideIcon; prompts: string[] }[] = [
  { id: 'restaurant', label: 'Restaurant & café', icon: Utensils, prompts: ['A cosy coffee shop in Kimberley called "Kopje Coffee" with a menu, opening hours and a map', 'A family steakhouse in Bloemfontein with a menu, table reservations and weekend specials', 'A bakery in Cape Town selling sourdough and wedding cakes, with online orders'] },
  { id: 'guesthouse', label: 'Guesthouse & stays', icon: BedDouble, prompts: ['A boutique guesthouse in Kimberley called "The Carrington" with 12 rooms and breakfast included', 'A Karoo farm stay with three cottages, a gallery and online enquiries', 'A bush lodge near Kruger with game drives, rooms and rates'] },
  { id: 'church', label: 'Church & ministry', icon: Church, prompts: ['A youth church called "Ignite" with Friday services, small groups and a podcast', 'A community church in Pretoria with service times, sermons, events and online giving', 'A youth ministry with weekly events, a leaders page and a prayer request form'] },
  { id: 'professional', label: 'Professional services', icon: Briefcase, prompts: ['A family law firm in Johannesburg with practice areas, attorney profiles and a consultation form', 'An accounting practice in Durban for small businesses, with services, pricing and a contact form', 'A dental practice in Bloemfontein called "Smile Studio" with services, the team and online bookings'] },
  { id: 'fitness', label: 'Fitness & wellness', icon: Dumbbell, prompts: ['A personal trainer in Durban offering group classes and 1:1 coaching', 'A CrossFit gym in Pretoria with a class timetable, memberships and a free trial form', 'A yoga and pilates studio in Stellenbosch with a schedule and class packages'] },
  { id: 'salon', label: 'Salon & beauty', icon: Scissors, prompts: ['A hair and beauty salon in Sandton with services, prices, a gallery and online bookings', 'A barber shop in Port Elizabeth with a price list, the team and bookings', 'A day spa in the Winelands with treatments, packages and gift vouchers'] },
  { id: 'saas', label: 'Software & startups', icon: Laptop, prompts: ['A project management app for small teams with features, pricing and a sign-up call to action', 'An AI note-taking tool with a product tour, pricing tiers and an FAQ', 'A fintech startup landing page with benefits, security details and a waitlist form'] },
  { id: 'store', label: 'Online store', icon: ShoppingBag, prompts: ['An online store called "Kopje Goods" selling handmade leather and homeware', 'A skincare brand with a product catalogue, ingredients story and online orders', 'A streetwear label with drops, a lookbook and a shop'] },
  { id: 'photography', label: 'Photography & creatives', icon: Camera, prompts: ['A wedding photographer in Cape Town with a portfolio, packages and an enquiry form', 'A freelance videographer with showreel, services and client logos', 'A graphic design studio with selected work, process and contact details'] },
  { id: 'realestate', label: 'Real estate', icon: Building2, prompts: ['An estate agency in Johannesburg with featured listings, agent profiles and a valuation form', 'A property developer with current developments, floor plans and an enquiry form', 'A holiday-rental company in Umhlanga with listings and a booking enquiry'] },
  { id: 'events', label: 'Events', icon: CalendarDays, prompts: ['A two-day music festival with line-up, schedule, tickets and venue information', 'A conference for 300 attendees with speakers, agenda and registration', 'A wedding venue with galleries, packages and a viewing request form'] },
  { id: 'education', label: 'Education', icon: GraduationCap, prompts: ['A private preschool in Bloemfontein with programmes, fees and a tour request form', 'A coding bootcamp with courses, outcomes, instructors and applications', 'A tutoring company with subjects, pricing and online lesson bookings'] },
];

const EXAMPLES = ['A modern dental practice in Bloemfontein called “Smile Studio”, with services, the team and online bookings. Calm and trustworthy.', 'A boutique guesthouse in Kimberley with 12 rooms, breakfast included and a gallery. Warm and elegant.', 'An online store called “Kopje Goods” selling handmade leather and homeware. Clean and minimal.', 'A youth church called “Ignite” with Friday services, small groups and a podcast. Bold and energetic.'];

const PAGE_OPTIONS = [0, 3, 4, 5, 6];
const MAX_TEXT = 1200;

/** Smooth open/close region. Content is inert while closed so it can't be tabbed to. */
function Disclosure({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div className={cn('grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none', open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')} aria-hidden={!open}>
      <div className="min-h-0 overflow-hidden" {...(!open ? { inert: true } : {})}>{children}</div>
    </div>
  );
}

const field = 'text-[11.5px] font-medium uppercase tracking-[.08em] text-ink-faint dark:text-denim-300';
const chip = (on: boolean) => cn('inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 text-[13px] font-medium transition-[background-color,border-color,color,transform,box-shadow] duration-200 active:scale-[.97]', on ? 'border-kumquat-700 bg-kumquat/15 text-ink shadow-[0_0_0_3px_rgba(57,255,122,.12)] dark:border-kumquat dark:bg-kumquat/10 dark:text-white' : 'border-line bg-white text-ink-soft hover:border-line-strong hover:text-ink dark:border-white/10 dark:bg-white/[.03] dark:text-denim-100 dark:hover:border-white/25 dark:hover:text-white');

export function AIComposer({ user, prompt, setPrompt, hints, setHints, assets, setAssets, onGenerate, textareaRef }: {
  user: User; prompt: string; setPrompt: (s: string) => void; hints: GenHints; setHints: (h: GenHints) => void;
  assets: GenAssets; setAssets: (a: GenAssets) => void; onGenerate: () => void; textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const set = (p: Partial<GenHints>) => setHints({ ...hints, ...p });
  const [ex, setEx] = useState(0);
  const [focused, setFocused] = useState(false);
  const [showAssets, setShowAssets] = useState(false);
  const [showAdv, setShowAdv] = useState(false);
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => { if (prompt) return; const t = setInterval(() => setEx((i) => (i + 1) % EXAMPLES.length), 5200); return () => clearInterval(t); }, [prompt]);
  useEffect(() => {
    if (fontsReady) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = googleFontsUrl(Array.from(new Set(DIRECTIONS.map((d) => d.headingFont))));
    l.onload = () => setFontsReady(true); document.head.appendChild(l);
    return () => { l.remove(); };
  }, [fontsReady]);

  const cat = CATEGORIES.find((c) => c.label === hints.category);
  const cost = AI_COST.generateSite;
  const cap = limitsFor(user).aiCreditsPerMonth;
  const left = Math.max(0, cap - user.aiCreditsUsed);
  const after = left - cost;
  // First website on a free account (or as a guest): say so plainly instead of "0 left after".
  const freeTry = (user.isGuest || user.plan === 'free') && user.aiCreditsUsed === 0 && after >= 0;
  const short = prompt.trim().length < 8;
  const pageCap = Math.min(6, limitsFor(user).pagesPerSite);
  const style = DIRECTIONS.find((d) => d.id === hints.style);
  const type = WEBSITE_TYPES.find((t) => t.id === (hints.type ?? 'business'))!;

  const recap: [string, string][] = [];
  if (hints.category) recap.push(['Category', hints.category]);
  if (hints.type) recap.push(['Type', type.label]);
  if (hints.pages) recap.push(['Pages', `${hints.pages}`]);
  if (style) recap.push(['Style', style.name]);
  if (hints.tone) recap.push(['Tone', hints.tone]);
  if (hints.base || hints.accent || hints.dark) recap.push(['Colour', [hints.base, hints.accent, hints.dark && 'dark'].filter(Boolean).join(' · ')]);
  if (hints.include?.length) recap.push(['Includes', hints.include.map((f) => EXTRA_FEATURES.find((e) => e.id === f)?.label).join(', ')]);
  if (assets.logo) recap.push(['Logo', assets.logo.name]);
  if (assets.photos.length) recap.push(['Photos', `${assets.photos.length} to media library`]);
  if (assets.notesName) recap.push(['Notes', assets.notesName]);

  const generateBtn = (className?: string) => (
    <button type="button" onClick={onGenerate} data-testid="generate-btn" className={cn('group relative inline-flex h-12 items-center justify-center gap-2 overflow-hidden rounded-xl bg-kumquat px-6 text-[14.5px] font-semibold text-stealth shadow-[0_0_0_1px_rgba(57,255,122,.55),0_10px_30px_-8px_rgba(57,255,122,.55)] transition duration-200 hover:-translate-y-px hover:bg-kumquat-300 hover:shadow-[0_0_0_1px_rgba(57,255,122,.8),0_14px_36px -8px_rgba(57,255,122,.7)] active:translate-y-0 active:scale-[.98] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-kumquat/40', className)}>
      <span aria-hidden className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/40 opacity-0 transition-all duration-700 group-hover:left-[120%] group-hover:opacity-100 motion-reduce:hidden" />
      <Sparkles className="h-4 w-4" />Generate website<ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
    </button>
  );

  return (
    <div className="mt-10 grid animate-fade-up gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-12">
      <div className="min-w-0 space-y-10 pb-28 lg:pb-0">
        {/* 1 — Describe */}
        <section aria-labelledby="describe-h">
          <div className="mb-3 flex items-baseline justify-between gap-3"><h2 id="describe-h" className="text-[15px] font-semibold tracking-[-.01em]">Describe your website</h2><span className="hidden text-xs text-ink-faint sm:block dark:text-denim-300">Name in quotes · town · pages you need</span></div>
          <div className={cn('relative rounded-2xl border bg-white p-1 transition-[border-color,box-shadow] duration-300 dark:bg-white/[.03]', focused ? 'border-kumquat-700/60 shadow-[0_0_0_4px_rgba(57,255,122,.10),0_18px_40px_-24px_rgba(10,13,12,.35)] dark:border-kumquat/60' : 'border-line shadow-card dark:border-white/10 dark:shadow-none')}>
            <label htmlFor="prompt" className="sr-only">Describe your business and the website you want</label>
            <textarea id="prompt" ref={textareaRef as any} rows={5} autoFocus value={prompt} maxLength={MAX_TEXT} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onChange={(e) => setPrompt(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) onGenerate(); }} className="block min-h-[168px] w-full resize-y rounded-xl bg-transparent px-4 py-3.5 text-[16px] leading-[1.6] text-ink placeholder:text-ink-faint focus:outline-none dark:text-white sm:text-[15.5px]" />
            {!prompt && <div key={ex} aria-hidden className="pointer-events-none absolute inset-x-1 top-1 animate-fade-up px-4 py-3.5 text-[16px] leading-[1.6] text-ink-faint sm:text-[15.5px] dark:text-denim-400"><span className="line-clamp-4">{EXAMPLES[ex]}</span></div>}
            <div className="flex items-center justify-between gap-3 px-3 pb-2 pt-1 text-[11.5px] text-ink-faint dark:text-denim-400"><span className="t-num">{prompt.length}/{MAX_TEXT}</span><span className="hidden sm:block"><kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[10.5px] dark:border-white/15">Ctrl / ⌘</kbd> + <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[10.5px] dark:border-white/15">Enter</kbd> to generate</span></div>
          </div>

          <div className="mt-5">
            <div className={field}>Business category <span className="normal-case tracking-normal text-ink-faint/80">· optional</span></div>
            <div className="-mx-5 mt-2.5 flex snap-x gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&::-webkit-scrollbar]:hidden" role="group" aria-label="Business category">
              {CATEGORIES.map((c) => <button key={c.id} type="button" aria-pressed={cat?.id === c.id} onClick={() => set({ category: cat?.id === c.id ? undefined : c.label })} className={cn(chip(cat?.id === c.id), 'snap-start')}><c.icon className="h-3.5 w-3.5" />{c.label}</button>)}
            </div>
            <Disclosure open={!!cat}>
              <div className="pt-4" data-testid="suggested-prompts">
                <div className={field}>Suggested prompts{cat ? ` · ${cat.label}` : ''}</div>
                <ul className="mt-2 grid gap-2 sm:grid-cols-3">
                  {(cat?.prompts ?? []).map((p, i) => <li key={p}><button type="button" onClick={() => { setPrompt(p); textareaRef?.current?.focus(); }} style={{ animationDelay: `${i * 60}ms` }} className="h-full w-full animate-fade-up rounded-xl border border-line bg-white p-3 text-left text-[13px] leading-snug text-ink-soft transition duration-200 [animation-fill-mode:backwards] hover:-translate-y-0.5 hover:border-kumquat-700/50 hover:text-ink hover:shadow-card dark:border-white/10 dark:bg-white/[.03] dark:text-denim-100 dark:hover:border-kumquat/40 dark:hover:text-white">{p}</button></li>)}
                </ul>
              </div>
            </Disclosure>
          </div>
        </section>

        {/* 2 — Shape it */}
        <section aria-labelledby="shape-h" className="space-y-7 border-t border-line pt-8 dark:border-white/[.07]">
          <div><h2 id="shape-h" className="text-[15px] font-semibold tracking-[-.01em]">Shape it</h2><p className="mt-0.5 text-[13px] text-ink-muted dark:text-denim-300">All optional. Leave anything on Auto and we’ll choose what suits your business.</p></div>

          <div>
            <div className={field}>Website type</div>
            <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Website type">
              {WEBSITE_TYPES.map((t) => <button key={t.id} type="button" title={t.hint} aria-pressed={type.id === t.id} onClick={() => set({ type: t.id === 'business' ? undefined : t.id })} className={chip(type.id === t.id)}>{type.id === t.id && <Check className="h-3.5 w-3.5" />}{t.label}</button>)}
            </div>
            <p className="mt-2 text-[12px] text-ink-faint dark:text-denim-400">{type.hint}.</p>
          </div>

          <div>
            <div className={field}>Number of pages</div>
            <div className="mt-2.5 inline-flex rounded-xl bg-denim-900/[.05] p-0.5 dark:bg-white/[.06]" role="group" aria-label="Number of pages">
              {PAGE_OPTIONS.filter((n) => n === 0 || n <= pageCap).map((n) => { const on = (hints.pages ?? 0) === n; return <button key={n} type="button" aria-pressed={on} onClick={() => set({ pages: n || undefined })} className={cn('h-9 min-w-[3rem] rounded-[10px] px-3.5 text-[13px] font-medium transition-all duration-200', on ? 'bg-white text-ink shadow-[0_1px_2px_rgba(11,23,38,.12)] dark:bg-white/[.14] dark:text-white dark:shadow-none' : 'text-ink-muted hover:text-ink dark:text-denim-300 dark:hover:text-white')}>{n === 0 ? 'Auto' : n}</button>; })}
            </div>
            <p className="mt-2 text-[12px] text-ink-faint dark:text-denim-400">Home and Contact are always included. You can add more pages later.</p>
          </div>

          <div>
            <div className="flex items-center justify-between"><div className={field}>Design style</div>{style && <button type="button" className="text-[12px] font-medium text-ink-muted underline underline-offset-4 hover:text-ink dark:text-denim-300 dark:hover:text-white" onClick={() => set({ style: undefined })}>Let AI choose</button>}</div>
            <ul className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4" role="group" aria-label="Design style">
              {DIRECTIONS.map((d) => { const on = hints.style === d.id; return (
                <li key={d.id}><Tilt max={5} glare={false} className="h-full rounded-xl">
                  <button type="button" aria-pressed={on} onClick={() => set({ style: on ? undefined : d.id })} className={cn('group relative flex h-full w-full flex-col items-start rounded-xl border p-3 text-left transition-[border-color,box-shadow,background-color] duration-200', on ? 'border-kumquat-700 bg-kumquat/[.08] shadow-[0_0_0_3px_rgba(57,255,122,.14)] dark:border-kumquat dark:bg-kumquat/[.07]' : 'border-line bg-white hover:border-line-strong hover:shadow-card dark:border-white/10 dark:bg-white/[.03] dark:hover:border-white/25')}>
                    <span className="flex w-full items-start justify-between"><span className="text-[28px] leading-none text-ink dark:text-white" style={{ fontFamily: `'${d.headingFont}', serif` }}>Aa</span>{on && <span className="flex h-5 w-5 items-center justify-center rounded-full bg-kumquat text-stealth"><Check className="h-3 w-3" /></span>}</span>
                    <span className="mt-2.5 text-[13px] font-semibold leading-tight text-ink dark:text-white">{d.name}</span>
                    <span className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-ink-muted dark:text-denim-300">{d.description}</span>
                  </button>
                </Tilt></li>
              ); })}
            </ul>
          </div>
        </section>

        {/* 3 — Optional extras */}
        <section aria-label="Optional extras" className="space-y-3 border-t border-line pt-8 dark:border-white/[.07]">
          <div>
            <button type="button" aria-expanded={showAssets} onClick={() => setShowAssets(!showAssets)} className="flex w-full items-center justify-between gap-3 rounded-xl py-2 text-left" data-testid="toggle-assets">
              <span className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-denim-900/[.05] text-ink-soft dark:bg-white/[.07] dark:text-denim-100"><ImagePlus className="h-4 w-4" /></span><span><span className="block text-[14px] font-semibold">Brand assets</span><span className="block text-[12.5px] text-ink-muted dark:text-denim-300">Logo, photos and business notes</span></span></span>
              <ChevronDown className={cn('h-4 w-4 text-ink-faint transition-transform duration-300', showAssets && 'rotate-180')} />
            </button>
            <Disclosure open={showAssets}><div className="pb-1 pt-3"><AssetPickers assets={assets} setAssets={setAssets} hints={hints} set={set} /></div></Disclosure>
          </div>
          <div className="border-t border-line pt-3 dark:border-white/[.07]">
            <button type="button" aria-expanded={showAdv} onClick={() => setShowAdv(!showAdv)} className="flex w-full items-center justify-between gap-3 rounded-xl py-2 text-left" data-testid="toggle-advanced">
              <span className="flex items-center gap-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-denim-900/[.05] text-ink-soft dark:bg-white/[.07] dark:text-denim-100"><SlidersHorizontal className="h-4 w-4" /></span><span><span className="block text-[14px] font-semibold">Advanced options</span><span className="block text-[12.5px] text-ink-muted dark:text-denim-300">Brand colours, tone and extra features</span></span></span>
              <ChevronDown className={cn('h-4 w-4 text-ink-faint transition-transform duration-300', showAdv && 'rotate-180')} />
            </button>
            <Disclosure open={showAdv}><div className="space-y-6 pb-1 pt-4">
              <div>
                <div className={field}>Brand colours</div>
                <div className="mt-2.5 flex flex-wrap items-center gap-3">
                  {([['base', 'Primary'], ['accent', 'Accent']] as const).map(([k, l]) => (
                    <label key={k} className="flex h-10 items-center gap-2.5 rounded-xl border border-line bg-white pl-1.5 pr-3 text-[13px] dark:border-white/10 dark:bg-white/[.03]">
                      <span className="relative h-7 w-7 overflow-hidden rounded-lg ring-1 ring-black/10" style={{ background: hints[k] ?? 'repeating-conic-gradient(#d4dad7 0 25%, #fff 0 50%) 50%/10px 10px' }}><input type="color" aria-label={`${l} colour`} value={hints[k] ?? '#39ff7a'} onChange={(e) => set({ [k]: e.target.value })} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" /></span>
                      <span className="text-ink-soft dark:text-denim-100">{l}</span><span className="font-mono text-[11.5px] text-ink-faint">{hints[k] ?? 'Auto'}</span>
                      {hints[k] && <button type="button" aria-label={`Clear ${l} colour`} onClick={(e) => { e.preventDefault(); set({ [k]: undefined }); }} className="-mr-1 rounded p-0.5 text-ink-faint hover:text-ink dark:hover:text-white"><X className="h-3.5 w-3.5" /></button>}
                    </label>
                  ))}
                  <label className="flex h-10 cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-white px-3 text-[13px] text-ink-soft dark:border-white/10 dark:bg-white/[.03] dark:text-denim-100"><input type="checkbox" checked={!!hints.dark} onChange={(e) => set({ dark: e.target.checked || undefined })} className="h-4 w-4 accent-[#1FE064]" />Dark theme</label>
                </div>
              </div>
              <div>
                <div className={field}>Tone of voice</div>
                <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Tone of voice">
                  {TONES.map((t) => <button key={t} type="button" aria-pressed={hints.tone === t} onClick={() => set({ tone: hints.tone === t ? undefined : t })} className={chip(hints.tone === t)}>{t}</button>)}
                </div>
              </div>
              <div>
                <div className={field}>Also include</div>
                <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Also include">
                  {EXTRA_FEATURES.map((f) => { const on = !!hints.include?.includes(f.id); return <button key={f.id} type="button" aria-pressed={on} onClick={() => set({ include: on ? hints.include!.filter((x) => x !== f.id) : [...(hints.include ?? []), f.id] })} className={chip(on)}>{on && <Check className="h-3.5 w-3.5" />}{f.label}</button>; })}
                </div>
              </div>
            </div></Disclosure>
          </div>
        </section>
      </div>

      {/* Summary rail (desktop) */}
      <aside className="hidden lg:block">
        <div className="sticky top-6 space-y-5 rounded-2xl border border-line bg-white p-5 shadow-card dark:border-white/10 dark:bg-[linear-gradient(180deg,#151A18,#0F1312)] dark:shadow-none" data-testid="summary-rail">
          <CreditMeter free={freeTry} cap={cap} used={user.aiCreditsUsed} cost={cost} after={after} left={left} />
          {recap.length > 0 ? (
            <dl className="space-y-2 border-t border-line pt-4 text-[12.5px] dark:border-white/[.07]">{recap.map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="shrink-0 text-ink-faint dark:text-denim-400">{k}</dt><dd className="truncate text-right font-medium text-ink dark:text-white">{v}</dd></div>)}</dl>
          ) : <p className="border-t border-line pt-4 text-[12.5px] leading-relaxed text-ink-muted dark:border-white/[.07] dark:text-denim-300">Add a sentence about your business and press Generate. Everything else is optional.</p>}
          <div>
            {generateBtn('w-full')}
            <p className="mt-2.5 text-center text-[11.5px] text-ink-faint dark:text-denim-400">{short ? 'Add a sentence about your business to continue.' : 'About a minute · fully editable afterwards'}</p>
          </div>
        </div>
      </aside>

      {/* Sticky action bar (mobile & tablet) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-salt px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden dark:border-white/[.08] dark:bg-stealth" data-testid="mobile-bar">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <div className="min-w-0 flex-1 text-[12px] leading-tight">{freeTry ? <><div className="font-semibold text-ink dark:text-white">First website free</div><div className="mt-0.5 truncate text-ink-muted dark:text-denim-300">No card needed</div></> : <><div className="font-semibold text-ink dark:text-white">Uses {cost} credits</div><div className={cn('mt-0.5 truncate', after < 0 ? 'text-amber-600 dark:text-amber-300' : 'text-ink-muted dark:text-denim-300')}>{after < 0 ? `Only ${left} left this month` : `${after} left after`}</div></>}</div>
          {generateBtn('h-11 shrink-0 px-5')}
        </div>
      </div>
    </div>
  );
}

function CreditMeter({ cap, used, cost, after, left, free }: { cap: number; used: number; cost: number; after: number; left: number; free?: boolean }) {
  const usedPct = Math.min(100, (used / Math.max(1, cap)) * 100);
  const thisPct = Math.min(100 - usedPct, (cost / Math.max(1, cap)) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between"><span className={field}>AI credits</span><span className="t-num text-[12px] text-ink-muted dark:text-denim-300">{left} of {cap} left</span></div>
      <div className="mt-2.5 flex h-2 overflow-hidden rounded-full bg-denim-900/[.07] dark:bg-white/[.08]" role="img" aria-label={`${used} of ${cap} credits used this month; this website uses ${cost}`}>
        <div className="h-full bg-denim-900/40 dark:bg-white/35" style={{ width: `${usedPct}%` }} />
        <div className="h-full bg-kumquat transition-[width] duration-500" style={{ width: `${thisPct}%` }} />
      </div>
      <div className="mt-3 flex items-end justify-between">
        <div><div className="t-num text-[26px] font-semibold leading-none tracking-[-.03em]">{cost}</div><div className="mt-1 text-[12px] text-ink-muted dark:text-denim-300">credits for this website</div></div>
        {free ? <div className="text-right"><div className="text-[15px] font-semibold text-emerald-700 dark:text-emerald-300">Free</div><div className="text-[11.5px] text-ink-faint dark:text-denim-400">your first website</div></div> : <div className="text-right"><div className={cn('t-num text-[15px] font-semibold', after < 0 && 'text-amber-600 dark:text-amber-300')}>{Math.max(0, after)}</div><div className="text-[11.5px] text-ink-faint dark:text-denim-400">left after</div></div>}
      </div>
      {after < 0 && <p className="mt-3 rounded-lg bg-amber-500/10 px-3 py-2 text-[12px] leading-snug text-amber-800 dark:text-amber-200" role="alert">You have {left} credits left this month. <Link href="/dashboard/billing" className="font-semibold underline underline-offset-2">Upgrade</Link> or wait for your monthly reset.</p>}
      <p className="mt-3 text-[11.5px] leading-relaxed text-ink-faint dark:text-denim-400">Charged once. Retrying or resuming an interrupted build never costs more.</p>
    </div>
  );
}

const mb = (n: number) => `${Math.round(n / 1048576)} MB`;
const IMG_OK = /^image\/(png|jpe?g|webp|gif|svg\+xml|avif)$/;

function AssetPickers({ assets, setAssets, hints, set }: { assets: GenAssets; setAssets: (a: GenAssets) => void; hints: GenHints; set: (p: Partial<GenHints>) => void }) {
  const logoRef = useRef<HTMLInputElement>(null), photoRef = useRef<HTMLInputElement>(null), noteRef = useRef<HTMLInputElement>(null);
  const logoUrl = useMemo(() => (assets.logo ? URL.createObjectURL(assets.logo) : null), [assets.logo]);
  useEffect(() => () => { if (logoUrl) URL.revokeObjectURL(logoUrl); }, [logoUrl]);
  const photoUrls = useMemo(() => assets.photos.map((f) => URL.createObjectURL(f)), [assets.photos]);
  useEffect(() => () => photoUrls.forEach((u) => URL.revokeObjectURL(u)), [photoUrls]);
  const pickLogo = (f?: File) => { if (!f) return; if (!IMG_OK.test(f.type)) return toast.error('Logo must be a PNG, JPG, WebP, GIF or SVG image.'); if (f.size > 5 * 1048576) return toast.error(`That logo is ${mb(f.size)}. Keep logos under 5 MB.`); setAssets({ ...assets, logo: f }); };
  const pickPhotos = (list: FileList | null) => {
    if (!list?.length) return;
    const ok: File[] = []; const bad: string[] = [];
    Array.from(list).forEach((f) => (IMG_OK.test(f.type) && f.size <= 15 * 1048576 ? ok.push(f) : bad.push(f.name)));
    const room = 8 - assets.photos.length;
    if (bad.length) toast.error(`Skipped ${bad.length} file${bad.length > 1 ? 's' : ''} (images up to 15 MB only): ${bad.slice(0, 2).join(', ')}${bad.length > 2 ? '…' : ''}`);
    if (ok.length > room) toast(`You can add up to 8 photos. Kept the first ${room}.`);
    setAssets({ ...assets, photos: [...assets.photos, ...ok.slice(0, Math.max(0, room))] });
  };
  const pickNotes = async (f?: File) => {
    if (!f) return;
    if (!/\.(txt|md|markdown|csv)$/i.test(f.name) && !f.type.startsWith('text/')) return toast.error('Notes must be a text file (.txt, .md or .csv). For Word or PDF files, copy the text into the description.');
    if (f.size > 200 * 1024) return toast.error('That file is over 200 KB. Paste the key facts into the description instead.');
    try { const txt = (await f.text()).replace(/\0/g, '').trim(); if (!txt) return toast.error('That file is empty.'); set({ notes: txt.slice(0, NOTES_LIMIT) }); setAssets({ ...assets, notesName: f.name }); if (txt.length > NOTES_LIMIT) toast(`Using the first ${NOTES_LIMIT.toLocaleString()} characters of ${f.name}.`); } catch { toast.error('Couldn’t read that file.'); }
  };
  const tile = 'group relative flex min-h-[132px] flex-col rounded-xl border border-dashed border-line-strong bg-white/60 p-3.5 text-left transition-[border-color,background-color,transform] duration-200 hover:border-kumquat-700/60 hover:bg-kumquat/[.04] dark:border-white/15 dark:bg-white/[.02] dark:hover:border-kumquat/50';
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className={tile}>
        <input ref={logoRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" className="sr-only" aria-label="Upload logo" data-testid="logo-input" onChange={(e) => { pickLogo(e.target.files?.[0]); e.target.value = ''; }} />
        <div className="text-[13px] font-semibold">Logo</div><div className="mt-0.5 text-[11.5px] text-ink-muted dark:text-denim-300">Placed in your site’s header. PNG, JPG, SVG · 5 MB</div>
        {assets.logo && logoUrl ? (
          <div className="mt-auto flex items-center gap-2.5 pt-3"><span className="flex h-10 w-14 items-center justify-center overflow-hidden rounded-lg bg-salt-100 ring-1 ring-black/5 dark:bg-white/10"><img src={logoUrl} alt="" className="max-h-full max-w-full object-contain" /></span><span className="min-w-0 flex-1 truncate text-[12px]">{assets.logo.name}</span><button type="button" aria-label="Remove logo" onClick={() => setAssets({ ...assets, logo: null })} className="rounded-md p-1 text-ink-faint hover:text-ink dark:hover:text-white"><X className="h-4 w-4" /></button></div>
        ) : <button type="button" onClick={() => logoRef.current?.click()} className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[12.5px] font-medium text-ink-soft group-hover:text-ink dark:text-denim-100"><Upload className="h-3.5 w-3.5" />Choose logo</button>}
      </div>
      <div className={tile}>
        <input ref={photoRef} type="file" multiple accept="image/png,image/jpeg,image/webp,image/gif,image/avif" className="sr-only" aria-label="Upload photos" data-testid="photos-input" onChange={(e) => { pickPhotos(e.target.files); e.target.value = ''; }} />
        <div className="text-[13px] font-semibold">Photos</div><div className="mt-0.5 text-[11.5px] text-ink-muted dark:text-denim-300">Saved to your Media library, ready to drop into the editor. Up to 8 · 15 MB each</div>
        {assets.photos.length > 0 && <div className="mt-2.5 flex flex-wrap gap-1.5">{assets.photos.map((f, i) => <span key={f.name + i} className="group/p relative h-9 w-9 overflow-hidden rounded-md ring-1 ring-black/10"><img src={photoUrls[i]} alt="" className="h-full w-full object-cover" /><button type="button" aria-label={`Remove ${f.name}`} onClick={() => setAssets({ ...assets, photos: assets.photos.filter((_, j) => j !== i) })} className="absolute inset-0 flex items-center justify-center bg-stealth/70 text-white opacity-0 transition group-hover/p:opacity-100 focus-visible:opacity-100"><X className="h-3.5 w-3.5" /></button></span>)}</div>}
        <button type="button" onClick={() => photoRef.current?.click()} className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[12.5px] font-medium text-ink-soft group-hover:text-ink dark:text-denim-100"><ImagePlus className="h-3.5 w-3.5" />{assets.photos.length ? 'Add more' : 'Choose photos'}</button>
      </div>
      <div className={tile}>
        <input ref={noteRef} type="file" accept=".txt,.md,.markdown,.csv,text/plain,text/markdown,text/csv" className="sr-only" aria-label="Upload business notes" data-testid="notes-input" onChange={(e) => { pickNotes(e.target.files?.[0]); e.target.value = ''; }} />
        <div className="text-[13px] font-semibold">Business notes</div><div className="mt-0.5 text-[11.5px] text-ink-muted dark:text-denim-300">The AI reads the text for facts to use. .txt, .md, .csv · 200 KB</div>
        {assets.notesName ? <div className="mt-auto flex items-center gap-2 pt-3"><FileText className="h-4 w-4 shrink-0 text-ink-faint" /><span className="min-w-0 flex-1 truncate text-[12px]">{assets.notesName}</span><button type="button" aria-label="Remove notes" onClick={() => { set({ notes: undefined }); setAssets({ ...assets, notesName: null }); }} className="rounded-md p-1 text-ink-faint hover:text-ink dark:hover:text-white"><X className="h-4 w-4" /></button></div>
          : <button type="button" onClick={() => noteRef.current?.click()} className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[12.5px] font-medium text-ink-soft group-hover:text-ink dark:text-denim-100"><Layers className="h-3.5 w-3.5" />Choose file</button>}
      </div>
    </div>
  );
}
