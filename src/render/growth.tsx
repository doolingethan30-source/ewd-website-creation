'use client';
/** Live-site growth features: pop-ups and installed apps (tracking tags, chat buttons). */
import { useEffect, useMemo, useState } from 'react';
import { installScriptApps, whatsappLink } from '@/core/apps';
import { biz } from '@/core/biz/defaults';
import type { Popup } from '@/core/biz/types';
import { moduleOn } from '@/core/modules';
import { chatLive } from '@/core/biz/chat';
import { useR } from './core';
import { markSeen, popupEligible } from './popup-rules';
export { popupEligible } from './popup-rules';

/** Shows at most one pop-up per page view, honouring trigger, targeting and frequency. */
export function SitePopups({ preview }: { preview?: Popup | null }) {
  const { site, currentPath, editable, thumbnail, onSiteAction } = useR();
  const popups = biz(site).popups;
  const [open, setOpen] = useState<Popup | null>(null);
  useEffect(() => { if (preview !== undefined) setOpen(preview); }, [preview]);
  // A pop-up belongs to the page it opened on.
  useEffect(() => { if (preview === undefined) setOpen(null); }, [currentPath, preview]);
  useEffect(() => {
    if (editable || thumbnail || preview !== undefined || !moduleOn(site, 'popups')) return;
    const mobile = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 720px)').matches;
    const p = popups.find((x) => popupEligible(x, site.id, currentPath, mobile, typeof localStorage !== 'undefined' ? localStorage : null));
    if (!p) return;
    let done = false;
    const show = () => { if (done) return; done = true; setOpen(p); markSeen(site.id, p); cleanup(); };
    const timers: number[] = [];
    const onScroll = () => { const h = document.documentElement; if ((h.scrollTop + innerHeight) / h.scrollHeight * 100 >= p.scrollPercent) show(); };
    const onExit = (e: MouseEvent) => { if (e.clientY <= 0) show(); };
    const cleanup = () => { timers.forEach(clearTimeout); removeEventListener('scroll', onScroll); document.removeEventListener('mouseout', onExit); };
    if (p.trigger === 'load') timers.push(window.setTimeout(show, 600));
    if (p.trigger === 'delay') timers.push(window.setTimeout(show, Math.max(0, p.delaySeconds) * 1000));
    if (p.trigger === 'scroll') addEventListener('scroll', onScroll, { passive: true });
    if (p.trigger === 'exit') { document.addEventListener('mouseout', onExit); if (mobile) timers.push(window.setTimeout(show, 15000)); }
    return cleanup;
  }, [site.id, currentPath, editable, thumbnail, popups, preview]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!open) return null;
  return <PopupView p={open} onClose={() => setOpen(null)} onSubscribe={onSiteAction ? (email) => onSiteAction('subscribe', { email, tag: open.tag || 'popup' }) : undefined} />;
}

export function PopupView({ p, onClose, onSubscribe }: { p: Popup; onClose: () => void; onSubscribe?: (email: string) => Promise<any> }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return (
    <div className={`ewd-pop ewd-pop-${p.layout}`} onClick={p.layout === 'center' ? onClose : undefined} data-testid="site-popup">
      <div className="ewd-pop-card" role="dialog" aria-modal={p.layout === 'center'} aria-label={p.heading || p.name} onClick={(e) => e.stopPropagation()}>
        <button className="ewd-x ewd-pop-x" aria-label="Close" onClick={onClose}>×</button>
        {p.image && <img className="ewd-pop-img" src={p.image} alt="" />}
        <div className="ewd-pop-body">
          {p.heading && <h3 className="ewd-h3">{p.heading}</h3>}
          {p.body && <p className="ewd-muted" style={{ whiteSpace: 'pre-line' }}>{p.body}</p>}
          {p.action === 'link' && p.buttonLabel && <a className="ewd-btn ewd-btn-primary" href={p.buttonHref || '#'} onClick={onClose}>{p.buttonLabel}</a>}
          {p.action === 'coupon' && p.coupon && (
            <div className="ewd-pop-coupon">
              <code>{p.coupon}</code>
              <button className="ewd-btn ewd-btn-secondary" onClick={() => { navigator.clipboard?.writeText(p.coupon).catch(() => {}); setCopied(true); }}>{copied ? 'Copied ✓' : 'Copy code'}</button>
            </div>
          )}
          {p.action === 'newsletter' && (state === 'done' ? <div className="ewd-success">{p.successMessage || 'Thanks — you’re subscribed!'}</div> : (
            <form className="ewd-pop-form" onSubmit={async (e) => {
              e.preventDefault();
              if (!onSubscribe) { setErr('Sign-ups work on your published site.'); setState('error'); return; }
              setState('busy');
              try { await onSubscribe(email); setState('done'); } catch (x: any) { setErr(x?.message ?? 'Something went wrong.'); setState('error'); }
            }}>
              <input type="email" required placeholder="you@example.com" aria-label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="ewd-btn ewd-btn-primary" disabled={state === 'busy'}>{state === 'busy' ? '…' : p.buttonLabel || 'Subscribe'}</button>
            </form>
          ))}
          {state === 'error' && <p className="ewd-low" role="alert">{err}</p>}
        </div>
      </div>
    </div>
  );
}

/** Loads installed tracking/chat apps on the live site and renders the WhatsApp button. */
export function AppsRuntime() {
  const { site, editable, thumbnail, onSiteAction } = useR();
  const apps = biz(site).apps;
  const live = !editable && !thumbnail && !!onSiteAction && moduleOn(site, 'apps');
  const sig = useMemo(() => JSON.stringify(apps), [apps]);
  useEffect(() => { if (live) installScriptApps(apps); }, [live, sig]); // eslint-disable-line react-hooks/exhaustive-deps
  // The AI chat offers WhatsApp itself, so its floating button replaces this one.
  const wa = live && !chatLive(site) ? whatsappLink(apps) : null;
  if (!wa) return null;
  return (
    <a className="ewd-wa" href={wa} target="_blank" rel="noopener noreferrer" aria-label="Chat with us on WhatsApp" data-testid="whatsapp-button">
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden fill="#fff"><path d="M16 3C9 3 3.3 8.6 3.3 15.6c0 2.4.7 4.7 1.9 6.7L3 29l6.9-2.1c1.9 1 4 1.6 6.1 1.6 7 0 12.7-5.7 12.7-12.6S23 3 16 3zm0 23.1c-1.9 0-3.8-.5-5.4-1.5l-.4-.2-4.1 1.2 1.2-4-.3-.4a10.4 10.4 0 0 1-1.6-5.6C5.4 9.8 10.2 5.1 16 5.1s10.6 4.7 10.6 10.5S21.8 26.1 16 26.1zm5.8-7.8c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-4.3-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.5l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1 2.1 3.2 5.1 4.5c1.9.8 2.6.9 3.6.7.6-.1 1.9-.8 2.1-1.5.3-.7.3-1.4.2-1.5-.1-.1-.3-.2-.6-.3z" /></svg>
    </a>
  );
}
