'use client';
import { ArrowRight, Check, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { money } from '@/core/biz/defaults';
import type { PublicPayLink } from '@/core/biz/paylinks';
import { fontStack, googleFontsUrl } from '@/core/fonts';
import type { SiteTheme } from '@/core/types';
import { repo } from '@/data';

type Theme = Pick<SiteTheme, 'primary' | 'headingFont' | 'bodyFont'>;

/** Readable text colour (near-black or white) for a hex background. */
function onColor(hex: string) {
  const h = hex.replace('#', '');
  const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h.padEnd(6, '0');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#0A0D0C' : '#FFFFFF';
}

/** Send the customer to PayFast (form post) or a redirect URL returned by the server. */
function goPay(p: { redirectUrl?: string; form?: { action: string; fields: Record<string, string> } }) {
  if (p.redirectUrl) { window.location.href = p.redirectUrl; return; }
  if (!p.form) return;
  const f = document.createElement('form');
  f.method = 'POST'; f.action = p.form.action;
  Object.entries(p.form.fields).forEach(([k, v]) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i); });
  document.body.appendChild(f); f.submit();
}

/**
 * The page a customer opens from a pay link (site.co.za/pay/CODE). Works on the live site and,
 * in demo mode, inside the dashboard preview (where "paying" uses the demo stand-in, never real money).
 */
export function PayPage({ siteId, code, theme, returned = false, onPaid }: { siteId: string; code: string; theme?: Theme; returned?: boolean; onPaid?: () => void }) {
  const [link, setLink] = useState<PublicPayLink | null | undefined>(undefined);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(returned);
  const tries = useRef(0);
  const load = useCallback(async () => {
    try { const l = await repo.siteAction<PublicPayLink>(siteId, 'paylink', { code }); setLink(l); return l; }
    catch (e: any) { setLink(null); setError(e?.message ?? 'This payment link does not exist.'); return null; }
  }, [siteId, code]);
  useEffect(() => { load(); }, [load]);
  // Back from PayFast: the confirmation arrives separately, so check a few times before giving up.
  useEffect(() => {
    if (!checking || !link) return;
    if (link.state !== 'open' || tries.current >= 20) { setChecking(false); return; }
    const t = setTimeout(() => { tries.current += 1; load(); }, 3000);
    return () => clearTimeout(t);
  }, [checking, link, load]);
  useEffect(() => {
    if (!theme) return;
    const fams = Array.from(new Set([theme.headingFont, theme.bodyFont].filter(Boolean)));
    if (!fams.length) return;
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = googleFontsUrl(fams); document.head.appendChild(l);
    return () => { l.remove(); };
  }, [theme]);

  const pay = async () => {
    if (!link) return;
    setBusy(true); setError('');
    try {
      const r = await repo.siteAction<any>(siteId, 'paylink_pay', { code, email: email.trim() });
      if (r?.demo) {
        await repo.siteAction(siteId, 'demo_pay', { kind: 'paylink', id: r.id });
        await load(); onPaid?.(); setBusy(false);
        return;
      }
      goPay(r);
    } catch (e: any) { setError(e?.message ?? 'Something went wrong. Please try again.'); setBusy(false); }
  };

  const accent = theme?.primary || '#14100D';
  const ink = onColor(accent);
  const head = theme?.headingFont ? fontStack(theme.headingFont) : undefined;
  const body = theme?.bodyFont ? fontStack(theme.bodyFont) : undefined;
  const fmt = (n: number) => (link ? money(n, link.currency) : '');
  const amount2 = (n: number) => (link?.currency === 'ZAR' ? 'R' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : fmt(n));

  return (
    <div className="min-h-[100dvh] bg-[#F4F5F4] px-5 pb-16 pt-10 text-[#14171A] sm:pt-16" style={{ fontFamily: body }}>
      <div className="mx-auto w-full max-w-[420px]">
        {link === undefined ? (
          <div className="animate-pulse"><div className="h-12 w-48 rounded-full bg-black/[.06]" /><div className="mt-8 h-[340px] rounded-[26px] bg-black/[.05]" /></div>
        ) : link === null ? (
          <div className="rounded-[26px] bg-white p-8 text-center shadow-[0_30px_60px_-40px_rgba(20,23,26,.5)]">
            <h1 className="text-[22px] font-semibold" style={{ fontFamily: head }}>Link not found</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-black/60">{error || 'This payment link does not exist. Check the link you were sent, or ask the business for a new one.'}</p>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-full text-[19px] font-semibold" style={{ background: accent, color: ink, fontFamily: head }}>{link.siteName.trim()[0]?.toUpperCase()}</span>
              <div className="min-w-0"><div className="truncate text-[20px] font-semibold leading-tight" style={{ fontFamily: head }}>{link.siteName}</div><div className="text-[13px] text-black/50">Payment request</div></div>
            </div>

            {link.state === 'paid' ? (
              <div className="mt-10 text-center" data-testid="pay-done">
                <svg viewBox="0 0 84 84" className="mx-auto h-20 w-20" aria-hidden><circle cx="42" cy="42" r="40" fill="rgba(11,138,62,.08)" stroke="#0B8A3E" strokeWidth="3" /><path d="M27 43l10 10 21-22" fill="none" stroke="#0B8A3E" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="motion-safe:animate-[pl-draw_.5s_.2s_ease-out_both]" style={{ strokeDasharray: 40 }} /></svg>
                <h1 className="mt-6 text-[30px] font-semibold tracking-[-.02em]" style={{ fontFamily: head }}>Payment received</h1>
                <p className="mx-auto mt-2 max-w-[30ch] text-[15px] leading-relaxed text-black/60">Thank you{link.firstName ? `, ${link.firstName}` : ''}. {link.siteName} has been told you paid {fmt(link.amount)} for {link.description}.</p>
                <style>{'@keyframes pl-draw{from{stroke-dashoffset:40}to{stroke-dashoffset:0}}'}</style>
              </div>
            ) : (
              <div className="relative mt-8 overflow-hidden rounded-[26px] bg-white shadow-[0_30px_60px_-40px_rgba(20,23,26,.5)]">
                <div className="px-6 pb-6 pt-7">
                  <div className="text-[14px] text-black/50">{link.firstName ? `For ${link.firstName}` : 'Amount due'}</div>
                  <div className="mt-1 text-[19px] font-medium leading-snug">{link.description}</div>
                  <div className="mt-6 text-[52px] font-semibold leading-none tracking-[-.035em] tabular-nums" style={{ fontFamily: head }}>{amount2(link.amount)}</div>
                </div>
                <div className="relative mx-0 h-px" aria-hidden><div className="absolute inset-x-6 top-0 border-t border-dashed border-black/15" /><span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-[#F4F5F4]" /><span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-[#F4F5F4]" /></div>
                <div className="px-6 pb-6 pt-6">
                  {link.state === 'open' ? (
                    checking ? (
                      <div className="flex items-center gap-3 rounded-2xl bg-black/[.04] px-4 py-4 text-[14.5px]" role="status"><Loader2 className="h-5 w-5 animate-spin" />Confirming your payment with PayFast…</div>
                    ) : link.payable ? (
                      <>
                        <label className="block">
                          <span className="mb-2 block text-[13px] font-medium text-black/70">Email for your receipt <span className="font-normal text-black/45">(optional)</span></span>
                          <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-12 w-full rounded-xl border border-black/15 bg-white px-4 text-[15px] outline-none transition placeholder:text-black/35 focus:border-black/40 focus:ring-4 focus:ring-black/[.06]" />
                        </label>
                        <button onClick={pay} disabled={busy} className="mt-4 flex h-14 w-full items-center justify-center gap-2.5 rounded-full text-[16px] font-semibold transition active:scale-[.98] disabled:opacity-70" style={{ background: accent, color: ink }} data-testid="pay-button">
                          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Lock className="h-[18px] w-[18px]" />}{busy ? 'Opening PayFast…' : `Pay ${amount2(link.amount)}`}{!busy && <ArrowRight className="h-[18px] w-[18px]" />}
                        </button>
                        <p className="mt-3 flex items-start justify-center gap-1.5 text-center text-[12.5px] leading-snug text-black/50"><ShieldCheck className="mt-px h-4 w-4 shrink-0" />{link.demo ? 'Demo mode: no real money is charged.' : 'Secure payment by PayFast. Card, Instant EFT, SnapScan and more.'}</p>
                      </>
                    ) : (
                      <p className="text-[14.5px] leading-relaxed text-black/60">Online payment is not set up yet. Please contact {link.siteName} to pay.</p>
                    )
                  ) : (
                    <p className="text-[14.5px] leading-relaxed text-black/60">This link has {link.state === 'expired' ? 'expired' : 'been cancelled'}. Ask {link.siteName} for a new one.</p>
                  )}
                  {error && <p className="mt-3 text-[13.5px] text-red-600" role="alert">{error}</p>}
                </div>
              </div>
            )}
            {link.state === 'paid' && <div className="mt-6 flex items-center justify-center gap-2 text-[13px] text-black/45"><Check className="h-4 w-4" />Paid securely with PayFast</div>}
          </>
        )}
      </div>
    </div>
  );
}

/** Route wrapper: uses the server-loaded site when available, otherwise loads it (demo mode). */
export function PayPageScreen({ slug, code, initial, returned }: { slug: string; code: string; initial?: { id: string; theme: Theme } | null; returned?: boolean }) {
  const [site, setSite] = useState(initial);
  useEffect(() => {
    if (initial !== undefined) return;
    repo.getPublishedBySlug(slug).then((s) => setSite(s ? { id: s.id, theme: { primary: s.theme.primary, headingFont: s.theme.headingFont, bodyFont: s.theme.bodyFont } } : null)).catch(() => setSite(null));
  }, [slug, initial]);
  if (site === undefined) return <div className="min-h-[100dvh] bg-[#F4F5F4]" />;
  if (site === null) return (
    <div className="grid min-h-[100dvh] place-items-center bg-[#F4F5F4] px-6 text-center text-[#14171A]">
      <div><h1 className="text-[22px] font-semibold">Website not found</h1><p className="mt-2 text-black/60">This website is not published.</p></div>
    </div>
  );
  return <PayPage siteId={site.id} code={code} theme={site.theme} returned={returned} />;
}
