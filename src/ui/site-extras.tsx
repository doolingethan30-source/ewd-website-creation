'use client';
import { MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNav } from '@/lib/nav';
import { getConsent, isPlatformHost, loadTrackers, setConsent, trackPageView, trackingConfigured } from '@/lib/track';
import { SUPPORT_WHATSAPP } from '@/screens/help';
import { LiveCount, useLivePing } from './live-count';
import { cn } from './kit';

/** Screens where floating extras would get in the way. */
const QUIET = [/^\/editor/, /^\/new/, /^\/s\//, /^\/admin/, /^\/dashboard\/pay/];

/** Cookie consent for ad tracking, page-view tracking and the WhatsApp help button. App only, never on customer sites. */
export function SiteExtras() {
  const { path } = useNav();
  const [platform, setPlatform] = useState(false);
  const [ask, setAsk] = useState(false);
  useEffect(() => { const p = isPlatformHost(); setPlatform(p); if (p && trackingConfigured && getConsent() === null) setAsk(true); if (p) loadTrackers(); }, []);
  useEffect(() => { if (platform) trackPageView(); }, [platform, path]);
  useLivePing(platform);
  if (!platform) return null;
  const quiet = QUIET.some((r) => r.test(path));
  const inApp = path.startsWith('/dashboard') || path.startsWith('/admin');
  const liveHidden = /^\/(editor|new|s\/)/.test(path);
  const choose = (v: 'yes' | 'no') => { setConsent(v); setAsk(false); if (v === 'yes') trackPageView(); };
  return (
    <>
      {!liveHidden && <LiveCount inApp={inApp} />}
      {ask && (
        <div role="dialog" aria-label="Cookies" data-testid="cookie-banner" className={cn('fixed left-4 right-4 z-[180] mx-auto max-w-md rounded-2xl p-4 text-[13.5px] leading-snug text-ink-soft lg:left-4 lg:right-auto lg:mx-0', 'lg-glass-strong', inApp ? 'bottom-[92px] lg:bottom-4' : 'bottom-4')}>
          <p>We use cookies to see which of our ads bring people to EWD. Nothing you build or type is shared. <Link href="/privacy" className="font-medium text-ink underline underline-offset-2">Privacy</Link></p>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => choose('yes')} className="lg-btn-primary flex-1 rounded-full px-4 py-2 text-[13.5px] font-semibold text-white">Accept</button>
            <button type="button" onClick={() => choose('no')} className="lg-btn-secondary flex-1 rounded-full px-4 py-2 text-[13.5px] font-semibold text-ink">No thanks</button>
          </div>
        </div>
      )}
      {SUPPORT_WHATSAPP && !quiet && !ask && (
        <a
          href={`https://wa.me/${SUPPORT_WHATSAPP}?text=${encodeURIComponent('Hi EWD, I need help with my website.')}`}
          target="_blank" rel="noopener noreferrer" aria-label="Chat with EWD on WhatsApp" data-testid="whatsapp-help"
          className={cn('group fixed right-4 z-[170] h-12 items-center gap-2 rounded-full bg-[#25D366] pl-3.5 pr-3.5 text-[14px] font-semibold text-white shadow-[0_10px_30px_-8px_rgba(37,211,102,.6)] transition-transform active:scale-95 sm:pr-4', inApp ? 'hidden bottom-5 lg:flex' : 'flex bottom-5')}
        >
          <MessageCircle className="h-5 w-5" strokeWidth={2.2} aria-hidden />
          <span className="hidden sm:inline">Need help?</span>
        </a>
      )}
    </>
  );
}
