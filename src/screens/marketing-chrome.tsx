'use client';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from '@/lib/nav';
import { Logo, ThemeToggle, useSession } from '@/ui/brand';
import { Button, cn } from '@/ui/kit';

// Marketing header and footer in their own module, so help, legal and docs pages don't download the home page.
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
