'use client';
import { ChevronDown, LifeBuoy, Mail, MessageCircle, Search, X } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { env } from '@/lib/env';
import { Link } from '@/lib/nav';
import { cn } from '@/ui/kit';
import { MarketingFooter, MarketingNav } from './marketing-chrome';

export const SUPPORT_EMAIL = 'hello@ewdmarketing.co.za';
/** Optional WhatsApp support number in international format without "+", e.g. 27821234567 (NEXT_PUBLIC_SUPPORT_WHATSAPP). */
export const SUPPORT_WHATSAPP = (process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || '').replace(/\D/g, '');

interface Article { id: string; q: string; a: ReactNode; keywords: string }
interface Topic { id: string; title: string; articles: Article[] }

const steps = (...s: ReactNode[]) => <ol className="list-decimal space-y-1.5 pl-5">{s.map((x, i) => <li key={i}>{x}</li>)}</ol>;

const TOPICS: Topic[] = [
  { id: 'start', title: 'Getting started', articles: [
    { id: 'ai', q: 'How do I create a website with AI?', keywords: 'generate build new ai prompt describe', a: <>{steps(<>Click <b>New website</b> in your dashboard.</>, <>Describe your business in a sentence — what you do, where you are and what you need (e.g. <i>“A hair salon in Kimberley with online bookings”</i>).</>, <>Click <b>Generate website</b>. EWD writes every page, picks a design and checks it on phone, tablet and desktop.</>, <>When it opens in the editor, check the details and replace anything that isn’t right.</>)}<p className="mt-2">Generating a website uses AI credits from your monthly allowance. If something goes wrong part-way, press Retry — you won’t be charged twice.</p></> },
    { id: 'template', q: 'Can I start from a template instead?', keywords: 'template design theme pick choose', a: <>{steps(<>Go to <Link href="/templates">Templates</Link> and click <b>Preview</b> on any design.</>, <>Click <b>Use this template</b>, type your business name and town, and click <b>Use this template</b> again.</>, <>Templates contain example text, reviews, numbers and logos — replace them with your own real information before you publish. EWD reminds you if any are left.</>)}</> },
    { id: 'edit', q: 'How do I change text, photos and colours?', keywords: 'edit change text image photo colour color font section', a: <>{steps(<>Open your site with <b>Edit</b>.</>, <><b>Text:</b> click any heading or paragraph and type.</>, <><b>Photos:</b> click an image to replace it with one from your Media library or your computer.</>, <><b>Sections:</b> use <b>Add</b> on the left to add sections; drag to reorder.</>, <><b>Colours and fonts:</b> open the <b>Theme</b> panel.</>, <>Made a mistake? Press <b>Ctrl + Z</b> (undo). Your work saves automatically.</>)}</> },
    { id: 'publish', q: 'How do I publish my website?', keywords: 'publish live online go live address url', a: <>{steps(<>In the editor, click <b>Publish</b> (top right).</>, <>Choose your free address — <span className="font-mono text-[13px]">yourname.{env.rootDomain}</span>.</>, <>Click <b>Publish</b>. Your site is live with HTTPS straight away.</>)}<p className="mt-2">After changes, click <b>Publish</b> again to update the live site. The Free plan includes 1 published website.</p></> },
    { id: 'mobile', q: 'Does my website work on phones?', keywords: 'mobile phone tablet responsive', a: <>Yes — every site is built to work on phones, tablets and computers. In the editor, use the phone and tablet icons at the top to preview each size and adjust anything that should look different on mobile.</> },
  ] },
  { id: 'domains', title: 'Domains', articles: [
    { id: 'connect', q: 'How do I connect my own domain (e.g. mybusiness.co.za)?', keywords: 'domain connect dns godaddy afrihost own address co.za', a: <>{steps(<>Custom domains need a paid plan. Make sure your site is published.</>, <>Go to <Link href="/dashboard/domains">Domains</Link>, choose your site and type your domain.</>, <>EWD detects where your domain is registered (GoDaddy, Afrihost, Domains.co.za, Cloudflare and others) and shows you exactly which records to add, step by step.</>, <>Add the records at your domain company, then click <b>I’ve added them — check now</b>.</>)}<p className="mt-2">DNS changes can take a few minutes — sometimes a few hours — to show up. Your SSL certificate (the padlock) is issued automatically once the records are correct.</p></> },
    { id: 'buy', q: 'Can I buy a domain through EWD?', keywords: 'buy register purchase domain', a: <>Not yet — that’s coming soon. For now, register your domain with any South African registrar (for example GoDaddy, Afrihost or Domains.co.za) and connect it with the steps above.</> },
    { id: 'ssl', q: 'It says “SSL provisioning” — is something wrong?', keywords: 'ssl https padlock certificate provisioning pending', a: <>No. It means your records are correct and your security certificate is being issued. This usually finishes within a few minutes. EWD keeps checking automatically — you can leave the page; nothing else is needed from you.</> },
  ] },
  { id: 'selling', title: 'Payments, shop & bookings', articles: [
    { id: 'payfast', q: 'How do customers pay me on my website?', keywords: 'payfast payments online card pay checkout money', a: <>{steps(<>Create a free PayFast account at payfast.io (you’ll need to verify your business).</>, <>In EWD, open your site’s <b>Business hub → Store → Settings</b>.</>, <>Under <b>Online payments</b>, enter your PayFast Merchant ID, Merchant Key and passphrase, then click <b>Connect PayFast</b>.</>)}<p className="mt-2">Payments for orders, booking deposits and event tickets go <b>straight into your own PayFast account</b> — EWD never holds your money. Until you connect PayFast, customers can still order and book; they see your checkout note and you mark orders as paid when you receive EFT or cash.</p></> },
    { id: 'products', q: 'How do I add products to my shop?', keywords: 'shop store product sell inventory stock price', a: <>Open <b>Business hub → Store → Products & inventory</b> and click <b>Add product</b>. Add a name, price, photos and stock. Add a <b>Products</b> section to a page in the editor to show them on your site. Orders appear under <b>Orders</b>.</> },
    { id: 'bookings', q: 'How do I take bookings and appointments?', keywords: 'booking appointment calendar schedule reservation service staff', a: <>{steps(<>Open <b>Business hub → Bookings → Services, classes & rooms</b> and add what people can book (with duration, price and optional deposit).</>, <>Set your opening times under <b>Staff & hours</b> and your rules (notice, cancellations) under <b>Booking rules</b>.</>, <>Add a <b>Booking</b> section to your website in the editor and publish.</>)}<p className="mt-2">New bookings appear under <b>Bookings</b>, and both you and your customer get a confirmation email.</p></> },
    { id: 'events', q: 'Can I sell event tickets?', keywords: 'event ticket rsvp sell', a: <>Yes. Open <b>Business hub → Events</b>, create your event and ticket types, then add an <b>Events</b> section to your site. Free RSVPs work straight away; paid tickets use your connected PayFast account.</> },
  ] },
  { id: 'billing', title: 'Plans & billing', articles: [
    { id: 'plans', q: 'What do the plans include?', keywords: 'plan price pricing starter pro business free cost', a: <>See the <Link href="/pricing">pricing page</Link> for everything each plan includes. Free lets you build and publish one website. Paid plans let you build more websites (10, 15 or 25) and put your plan on one of them at a time (two on Business): your own domain, no EWD banner, more AI credits, a shop and more. Pay monthly or for 1, 2 or 3 years; new accounts get 50% off their first payment in their first 48 hours.</> },
    { id: 'upgrade', q: 'How do I upgrade?', keywords: 'upgrade pay subscribe plan payfast', a: <>Go to <Link href="/dashboard/billing">Billing</Link>, choose Monthly or Annual and click the plan you want. You pay securely on PayFast and your plan switches on as soon as the payment goes through.</> },
    { id: 'cancel', q: 'How do I cancel?', keywords: 'cancel stop subscription downgrade refund', a: <>Cancel any time from the link in your PayFast receipt email or your PayFast account. You keep your paid features until the end of the period you’ve paid for; then your account moves to the Free plan. Your websites are kept. See our <Link href="/terms">Terms</Link> for refunds.</> },
    { id: 'credits', q: 'What are AI credits?', keywords: 'ai credits limit run out monthly', a: <>AI credits are used when EWD writes or changes content for you (generating a site, AI edits, translations). Each plan includes a monthly allowance that resets every month. If you run out, AI features pause until the next month or until you upgrade — you’re never charged extra automatically. Failed AI requests don’t use credits.</> },
  ] },
  { id: 'account', title: 'Account & team', articles: [
    { id: 'forms', q: 'Where do messages from my contact form go?', keywords: 'form contact enquiry message inbox email', a: <>Every message is saved in <Link href="/dashboard/forms">Forms</Link> and added to your site’s <b>Customers & CRM</b>, so you never lose a lead.</> },
    { id: 'team', q: 'Can my staff help manage the website?', keywords: 'team staff member invite role', a: <>Yes. Go to <Link href="/dashboard/team">Team</Link>, enter their email and choose a role. Staff can manage orders and bookings without being able to change billing.</> },
    { id: 'seo', q: 'How do I get found on Google?', keywords: 'seo google search found ranking', a: <>Open <b>Business hub → SEO</b> for a checklist of improvements (page titles, descriptions, image text). Your site automatically has a sitemap. Connecting your own domain and adding your business to Google Business Profile helps a lot.</> },
    { id: 'delete', q: 'How do I delete my account?', keywords: 'delete close remove account data privacy', a: <>Go to <Link href="/dashboard/settings">Settings</Link> → <b>Delete account</b>. This permanently removes your websites and data. Download any backups you need first. See our <Link href="/privacy">Privacy Policy</Link> for how we handle your data.</> },
  ] },
];

function ArticleItem({ a, open, onToggle }: { a: Article; open: boolean; onToggle: () => void }) {
  return (
    <div className="border-b border-line last:border-0 dark:border-line-dark" id={a.id}>
      <button className="flex w-full items-center justify-between gap-4 py-4 text-left text-[15.5px] font-medium text-ink dark:text-white" aria-expanded={open} onClick={onToggle}>
        {a.q}<ChevronDown className={cn('h-4 w-4 shrink-0 text-ink-faint transition-transform', open && 'rotate-180')} />
      </button>
      {open && <div className="pb-5 text-[15px] leading-relaxed text-ink-muted dark:text-stealth-300 [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-2 dark:[&_a]:text-white">{a.a}</div>}
    </div>
  );
}

export function SupportOptions({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-wrap gap-2', className)}>
      {SUPPORT_WHATSAPP && <a href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent('Hi EWD, I need help with my website.')}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-venom px-4 py-2 text-sm font-semibold text-stealth"><MessageCircle className="h-4 w-4" />WhatsApp us</a>}
      <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Help with my EWD website')}`} className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink dark:border-white/15 dark:bg-white/5 dark:text-white"><Mail className="h-4 w-4" />Email {SUPPORT_EMAIL}</a>
    </div>
  );
}

export function HelpScreen() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const filtered = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return TOPICS;
    return TOPICS.map((t) => ({ ...t, articles: t.articles.filter((a) => words.every((w) => `${a.q} ${a.keywords}`.toLowerCase().includes(w))) })).filter((t) => t.articles.length);
  }, [q]);
  return (
    <div className="min-h-screen bg-salt text-ink dark:bg-denim-950 dark:text-salt">
      <MarketingNav />
      <main className="mx-auto max-w-[860px] px-5 pb-24 pt-32 sm:px-8" data-testid="help-centre">
        <p className="t-eyebrow text-venom-ink">Help centre</p>
        <h1 className="t-display mt-3 text-[40px] leading-tight sm:text-[52px]">How can we help?</h1>
        <div className="relative mt-6">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search — try “domain”, “payfast” or “bookings”" aria-label="Search help" className="h-12 w-full rounded-full border border-line bg-white pl-11 pr-11 text-[15px] outline-none focus:border-venom/60 dark:border-white/10 dark:bg-white/5" />
          {q && <button aria-label="Clear search" onClick={() => setQ('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-ink-faint"><X className="h-4 w-4" /></button>}
        </div>
        {!q && <div className="mt-6 flex flex-wrap gap-2">{TOPICS.map((t) => <a key={t.id} href={`#topic-${t.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`topic-${t.id}`)?.scrollIntoView({ behavior: 'smooth' }); }} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-sm dark:border-white/10 dark:bg-white/5">{t.title}</a>)}</div>}
        <div className="mt-10 space-y-10">
          {filtered.length === 0 && <p className="rounded-2xl border border-line bg-white p-6 text-sm dark:border-white/10 dark:bg-white/5">No answers match “{q}”. Ask us directly below — we’re happy to help.</p>}
          {filtered.map((t) => (
            <section key={t.id} id={`topic-${t.id}`}>
              <h2 className="mb-1 text-[20px] font-semibold">{t.title}</h2>
              <div className="rounded-2xl border border-line bg-white px-5 dark:border-white/10 dark:bg-white/[.03]">
                {t.articles.map((a) => <ArticleItem key={a.id} a={a} open={open === a.id || (!!q && filtered.reduce((n, x) => n + x.articles.length, 0) <= 2)} onToggle={() => setOpen(open === a.id ? null : a.id)} />)}
              </div>
            </section>
          ))}
        </div>
        <div className="mt-14 rounded-3xl border border-line bg-white p-7 dark:border-white/10 dark:bg-white/[.03]">
          <LifeBuoy className="h-6 w-6 text-venom-ink" />
          <h2 className="mt-3 text-[20px] font-semibold">Still stuck?</h2>
          <p className="mt-1 text-[15px] text-ink-muted dark:text-stealth-300">Message us and a real person will help — usually the same working day.</p>
          <SupportOptions className="mt-4" />
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
