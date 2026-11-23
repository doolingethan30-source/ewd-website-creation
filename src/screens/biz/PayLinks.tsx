'use client';
import { ArrowLeft, Bell, Check, CheckCircle2, Copy, Delete, ExternalLink, Eye, Link2, MessageCircle, Plus, QrCode, RotateCcw, Send, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { PAYLINK_MAX, PAYLINK_MIN, payLinkMessage, payLinkState, payLinkUrl, whatsappHref } from '@/core/biz/paylinks';
import type { BizRecord, PayLink } from '@/core/biz/types';
import { repo } from '@/data';
import { useNav } from '@/lib/nav';
import { cn, confirmDialog, toast } from '@/ui/kit';
import { siteHost } from '../dashboard';
import { PayPage } from '../pay-page';
import { useHub, useRecords } from './ui';

type Rec = BizRecord<PayLink>;
const TINTS = ['#9BE7B6', '#F6C177', '#9CC9F5', '#E9A7C3', '#C7B8F5', '#F2A58E'];
const tint = (s: string) => TINTS[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % TINTS.length];
const initials = (s: string) => s.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('') || 'R';
const grp = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
/** "R2 850.00" with non-breaking thousands, for ZAR; other currencies fall back to the hub formatter. */
const rands = (n: number) => 'R' + grp(n.toFixed(2).split('.')[0]!) + '.' + n.toFixed(2).split('.')[1];
const time = (iso: string) => new Date(iso).toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit' });
const dayOf = (iso: string) => {
  const d = new Date(iso); const t = new Date(); const y = new Date(Date.now() - 864e5);
  if (d.toDateString() === t.toDateString()) return 'Today';
  if (d.toDateString() === y.toDateString()) return 'Yesterday';
  return 'Earlier';
};
const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-ZA', { day: 'numeric', month: 'short' });

function useCountUp(target: number) {
  const [v, setV] = useState(0);
  const first = useRef(true);
  useEffect(() => {
    if (!first.current || typeof window === 'undefined' || matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(target); return; }
    first.current = false;
    let raf = 0; const t0 = performance.now();
    const step = (n: number) => { const p = Math.min(1, (n - t0) / 900); setV(target * (1 - (1 - p) ** 3)); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  return v;
}

function BigMoney({ value, className }: { value: number; className?: string }) {
  const [r, c] = value.toFixed(2).split('.');
  return <span className={cn('inline-flex items-start tabular-nums', className)}><span className="mr-1 mt-[.3em] text-[.42em] font-normal tracking-normal text-ink-muted dark:text-stealth-300">R</span>{grp(r!)}<span className="mt-[.24em] text-[.42em] tracking-[-.02em] text-ink-faint dark:text-stealth-400">.{c}</span></span>;
}

/** Bottom sheet on phones, centred dialog on larger screens. */
function Sheet({ open, onClose, children, label }: { open: boolean; onClose: () => void; children: React.ReactNode; label: string }) {
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={label}>
      <button aria-label="Close" className="absolute inset-0 bg-stealth/50 motion-safe:animate-[pl-fade_.2s_ease-out] dark:bg-black/60" onClick={onClose} />
      <div className="relative max-h-[90dvh] w-full overflow-y-auto rounded-t-[28px] bg-white px-5 pb-[calc(20px+env(safe-area-inset-bottom))] pt-2.5 shadow-pop motion-safe:animate-[pl-up_.35s_cubic-bezier(.2,.8,.2,1)] md:max-w-[440px] md:rounded-[24px] md:pt-5 dark:bg-stealth-850">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-black/15 md:hidden dark:bg-white/15" />
        {children}
      </div>
      <style>{'@keyframes pl-fade{from{opacity:0}}@keyframes pl-up{from{transform:translateY(40px);opacity:0}}'}</style>
    </div>
  );
}

const pillBtn = 'inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-line px-3.5 text-[14.5px] font-medium transition hover:bg-salt active:scale-[.98] dark:border-white/[.13] dark:hover:bg-white/[.05]';
const primaryBtn = 'inline-flex h-14 items-center justify-center gap-2.5 rounded-full bg-venom px-7 text-[16px] font-semibold text-stealth shadow-[inset_0_1px_0_rgba(255,255,255,.4)] transition hover:bg-venom-300 active:scale-[.97] disabled:pointer-events-none disabled:opacity-40';
const waBtn = 'inline-flex h-14 items-center justify-center gap-2.5 rounded-full bg-[#25D366] px-7 text-[16px] font-semibold text-white transition hover:bg-[#3BE07A] active:scale-[.98]';

export function PayLinksTab() {
  const { site, fmt } = useHub();
  const nav = useNav();
  const recs = useRecords<PayLink>('paylink');
  const [payfast, setPayfast] = useState<boolean | null | undefined>(undefined);
  const [composer, setComposer] = useState<{ amount?: string; description?: string; customerName?: string; customerPhone?: string; step?: 'amount' | 'details' } | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [tab, setTab] = useState<'all' | 'open' | 'paid'>('all');
  useEffect(() => { repo.bizOp(site.id, 'payments_get').then((r) => setPayfast(!!r?.payfast?.connected)).catch(() => setPayfast(null)); }, [site.id]);

  const isDemo = repo.mode === 'demo';
  const published = site.status === 'published';
  const base = `https://${siteHost(site)}`;
  const items = recs.items ?? [];
  const money = (n: number, cur: string) => (cur === 'ZAR' ? rands(n).replace(/\.00$/, '') : fmt(n));
  const month = new Date(); month.setDate(1); month.setHours(0, 0, 0, 0);
  const paid = items.filter((r) => r.data.status === 'paid');
  const received = paid.filter((r) => new Date(r.data.paidAt ?? r.updatedAt) >= month).reduce((n, r) => n + r.data.amount, 0);
  const waiting = items.filter((r) => payLinkState(r.data) === 'open');
  const waitingTotal = waiting.reduce((n, r) => n + r.data.amount, 0);
  const shown = items
    .filter((r) => tab === 'all' || (tab === 'open' ? payLinkState(r.data) === 'open' : r.data.status === 'paid'))
    .sort((a, b) => (b.data.paidAt ?? b.createdAt).localeCompare(a.data.paidAt ?? a.createdAt));
  const groups = (['Today', 'Yesterday', 'Earlier'] as const).map((d) => [d, shown.filter((r) => dayOf(r.data.paidAt ?? r.createdAt) === d)] as const).filter(([, a]) => a.length);
  const counted = useCountUp(received);
  const blocked = !published ? 'publish' : payfast === false ? 'payfast' : null;
  const current = items.find((r) => r.id === detail) ?? null;

  return (
    <div className="mx-auto max-w-[640px] pb-28 md:pb-10" data-testid="paylinks">
      <section>
        <div className="text-[14px] text-ink-muted dark:text-stealth-300">Received this month</div>
        <div className="mt-2 text-[52px] font-light leading-none tracking-[-.045em] text-ink sm:text-[60px] dark:text-white" data-testid="paylinks-received"><BigMoney value={counted} /></div>
      </section>

      {blocked === 'publish' && (
        <div className="mt-6 rounded-[22px] border border-line bg-white p-5 dark:border-white/[.08] dark:bg-stealth-900">
          <b className="block text-[17px] font-semibold text-ink dark:text-white">Publish your website first</b>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-muted dark:text-stealth-300">Your customer pays on your website, so it needs to be live before you can send pay links.</p>
          <button className={cn(pillBtn, 'mt-4')} onClick={() => nav.navigate(`/editor/${site.id}`)}>Open the editor</button>
        </div>
      )}
      {blocked === 'payfast' && (
        <div className="mt-6 rounded-[22px] border border-line bg-white p-5 dark:border-white/[.08] dark:bg-stealth-900" data-testid="paylinks-connect">
          <b className="block text-[17px] font-semibold text-ink dark:text-white">Connect PayFast to start</b>
          <p className="mt-1.5 text-[14px] leading-relaxed text-ink-muted dark:text-stealth-300">Money from pay links goes straight into your own PayFast account. Setup takes about two minutes.</p>
          <button className={cn(primaryBtn, 'mt-4 h-12 text-[15px]')} onClick={() => nav.navigate(`/dashboard/sites/${site.id}/store`)}><Link2 className="h-[18px] w-[18px]" />Connect PayFast</button>
        </div>
      )}

      {waiting.length > 0 && (
        <div className="mt-6 flex items-center justify-between gap-3 rounded-[22px] border border-line bg-white py-3 pl-4 pr-3 dark:border-white/[.08] dark:bg-stealth-900">
          <span className="text-[14px] text-ink-soft dark:text-stealth-200"><b className="font-semibold text-amber-700 dark:text-amber-400">{money(waitingTotal, waiting[0]!.data.currency)}</b> waiting on {waiting.length} link{waiting.length > 1 ? 's' : ''}</span>
          <button className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full bg-salt-200 px-3.5 text-[13.5px] font-medium transition hover:bg-salt-300 active:scale-95 dark:bg-white/[.08] dark:hover:bg-white/[.12]" onClick={() => setDetail(waiting[0]!.id)}><Bell className="h-[15px] w-[15px]" />Remind</button>
        </div>
      )}

      <div className="mt-6 hidden md:block">
        <button className={primaryBtn} disabled={!!blocked || payfast === undefined} onClick={() => setComposer({ step: 'amount' })} data-testid="paylink-new"><Plus className="h-5 w-5" />Request payment</button>
      </div>

      {recs.items === null ? (
        <div className="mt-10 space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-14 animate-pulse rounded-2xl bg-black/[.04] dark:bg-white/[.04]" />)}</div>
      ) : items.length === 0 ? (
        !blocked && (
          <div className="mt-8 rounded-[22px] border border-dashed border-line-strong px-6 py-8 text-center dark:border-white/[.13]">
            <span className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-full bg-venom/15 text-venom-700 dark:text-venom"><Send className="h-6 w-6" /></span>
            <b className="block text-[17px] font-semibold text-ink dark:text-white">Your first pay link</b>
            <p className="mx-auto mt-2 max-w-[32ch] text-[14px] leading-relaxed text-ink-muted dark:text-stealth-300">Enter an amount, send it on WhatsApp, and your customer pays with card, Instant EFT or SnapScan.</p>
          </div>
        )
      ) : (
        <>
          <div className="mb-1 mt-10 flex items-center justify-between">
            <h3 className="text-[18px] font-semibold tracking-[-.02em] text-ink dark:text-white">Activity</h3>
            <div className="inline-flex gap-0.5 rounded-full bg-salt-200 p-[3px] dark:bg-white/[.06]" role="group" aria-label="Filter">
              {([['all', 'All'], ['open', 'Waiting'], ['paid', 'Paid']] as const).map(([v, l]) => <button key={v} aria-pressed={tab === v} onClick={() => setTab(v)} className={cn('h-[30px] rounded-full px-3 text-[13px] transition', tab === v ? 'bg-ink text-white dark:bg-white dark:text-stealth' : 'text-ink-muted dark:text-stealth-300')}>{l}</button>)}
            </div>
          </div>
          {groups.length === 0 && <p className="mt-6 text-[14px] text-ink-faint">Nothing {tab === 'open' ? 'waiting' : 'paid'} right now.</p>}
          {groups.map(([d, list]) => (
            <div key={d}>
              <div className="mb-1 mt-6 text-[13px] text-ink-faint dark:text-stealth-400">{d}</div>
              {list.map((r) => {
                const st = payLinkState(r.data);
                const who = r.data.customerName || r.data.description;
                const when = st === 'paid' ? `paid ${d === 'Earlier' ? shortDate(r.data.paidAt!) : time(r.data.paidAt!)}` : st === 'open' ? `sent ${d === 'Earlier' ? shortDate(r.createdAt) : time(r.createdAt)}` : st === 'expired' ? 'expired' : 'cancelled';
                return (
                  <button key={r.id} onClick={() => setDetail(r.id)} className="flex w-full items-center gap-3.5 rounded-2xl py-3 text-left transition active:opacity-60" data-testid="paylink-row">
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[14px] font-semibold text-stealth" style={{ background: tint(who) }}>{initials(who)}</span>
                    <span className="flex min-w-0 flex-1 flex-col"><b className="truncate text-[15px] font-medium text-ink dark:text-white">{r.data.description}</b><span className="mt-0.5 truncate text-[13px] text-ink-faint dark:text-stealth-400">{r.data.customerName ? `${r.data.customerName}, ` : ''}{when}</span></span>
                    <span className="flex shrink-0 flex-col items-end"><b className={cn('text-[15px] font-medium tabular-nums', st === 'paid' ? 'text-venom-700 dark:text-venom' : 'text-ink dark:text-white')}>{st === 'paid' ? '+' : ''}{money(r.data.amount, r.data.currency)}</b>{st !== 'paid' && <span className={cn('mt-0.5 text-[12.5px]', st === 'open' ? 'text-amber-700 dark:text-amber-400' : 'text-ink-faint')}>{st === 'open' ? 'Waiting' : st === 'expired' ? 'Expired' : 'Cancelled'}</span>}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </>
      )}

      {/* Phone: the main action sits where the thumb is. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-salt-50 via-salt-50/90 to-transparent px-5 pb-[calc(18px+env(safe-area-inset-bottom))] pt-10 md:hidden dark:from-stealth dark:via-stealth/90">
        <button className={cn(primaryBtn, 'pointer-events-auto w-full')} disabled={!!blocked || payfast === undefined} onClick={() => setComposer({ step: 'amount' })} data-testid="paylink-new-mobile"><Plus className="h-5 w-5" />Request payment</button>
      </div>

      {composer && <Composer key={JSON.stringify(composer)} initial={composer} base={base} siteName={site.name} siteId={site.id} money={money}
        onClose={() => setComposer(null)} onCreated={() => recs.reload()} onPreview={(code) => (isDemo ? setPreview(code) : window.open(payLinkUrl(base, code), '_blank', 'noopener'))} />}

      <Sheet open={!!current} onClose={() => setDetail(null)} label="Pay link details">
        {current && <Detail rec={current} base={base} siteName={site.name} money={money}
          onPreview={() => (isDemo ? setPreview(current.data.code) : window.open(payLinkUrl(base, current.data.code), '_blank', 'noopener'))}
          onAgain={() => { setDetail(null); setComposer({ step: 'details', amount: String(current.data.amount), description: current.data.description, customerName: current.data.customerName, customerPhone: current.data.customerPhone }); }}
          onCancel={async () => {
            if (!(await confirmDialog({ title: 'Cancel this pay link?', body: 'The link will stop accepting payments. You can always send a new one.', confirmLabel: 'Cancel link', danger: true }))) return;
            try { await repo.bizOp(site.id, 'paylink_cancel', { id: current.id }); toast('Link cancelled'); setDetail(null); recs.reload(); } catch (e: any) { toast.error(e.message); }
          }} />}
      </Sheet>

      {preview && (
        <div className="fixed inset-0 z-[80] overflow-y-auto bg-[#F4F5F4]" role="dialog" aria-modal="true" aria-label="Customer view">
          <PayPage siteId={site.id} code={preview} theme={site.theme} onPaid={() => recs.reload()} />
          <button onClick={() => { setPreview(null); recs.reload(); }} className="fixed bottom-[calc(18px+env(safe-area-inset-bottom))] left-1/2 inline-flex h-11 -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-stealth px-5 text-[13.5px] font-medium text-white shadow-pop"><ArrowLeft className="h-4 w-4" />Back to pay links</button>
        </div>
      )}
    </div>
  );
}

function Detail({ rec, base, siteName, money, onPreview, onAgain, onCancel }: { rec: Rec; base: string; siteName: string; money: (n: number, c: string) => string; onPreview: () => void; onAgain: () => void; onCancel: () => void }) {
  const l = rec.data; const st = payLinkState(l); const url = payLinkUrl(base, l.code);
  const who = l.customerName || l.description;
  const copy = () => navigator.clipboard?.writeText(url).then(() => toast('Link copied'), () => toast.error('Could not copy. Press and hold the link to copy it.'));
  const steps = [
    { on: true, t: 'Link created', s: `${shortDate(rec.createdAt)}, ${time(rec.createdAt)}` },
    { on: !!l.openedAt || st === 'paid', t: 'Opened by customer', s: l.openedAt ? `${shortDate(l.openedAt)}, ${time(l.openedAt)}` : 'Not yet' },
    { on: st === 'paid', t: 'Paid', s: st === 'paid' ? `${shortDate(l.paidAt!)}, ${time(l.paidAt!)}` : st === 'expired' ? 'Link expired' : st === 'cancelled' ? 'Link cancelled' : 'Waiting' },
  ];
  return (
    <div data-testid="paylink-detail">
      <div className="flex items-center gap-3.5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[14px] font-semibold text-stealth" style={{ background: tint(who) }}>{initials(who)}</span>
        <span className="min-w-0"><b className="block truncate text-[17px] font-semibold text-ink dark:text-white">{l.description}</b><span className="block truncate text-[13px] text-ink-faint">{l.customerName || 'No customer added'}</span></span>
      </div>
      <div className="mt-5 text-[46px] font-light leading-none tracking-[-.045em] text-ink dark:text-white"><BigMoney value={l.amount} /></div>
      <span className={cn('mt-3 inline-flex rounded-full px-3 py-1.5 text-[13.5px] font-medium', st === 'paid' ? 'bg-venom/15 text-venom-700 dark:text-venom' : st === 'open' ? 'bg-amber-500/15 text-amber-700 dark:text-amber-400' : 'bg-salt-200 text-ink-muted dark:bg-white/[.06] dark:text-stealth-300')}>{st === 'paid' ? 'Paid' : st === 'open' ? 'Waiting for payment' : st === 'expired' ? 'Expired' : 'Cancelled'}</span>
      <ol className="relative mb-2 mt-6 pl-6 before:absolute before:bottom-2 before:left-[5px] before:top-1.5 before:w-0.5 before:bg-line dark:before:bg-white/[.12]">
        {steps.map((x) => <li key={x.t} className="relative pb-4 text-[14.5px] text-ink dark:text-white"><span className={cn('absolute -left-6 top-1 h-3 w-3 rounded-full border-2', x.on ? 'border-venom-600 bg-venom-600 dark:border-venom dark:bg-venom' : 'border-line-strong bg-white dark:border-white/[.2] dark:bg-stealth-850')} />{x.t}<small className="block text-[12.5px] text-ink-faint">{x.s}</small></li>)}
      </ol>
      <dl className="rounded-[18px] bg-salt-100 px-4 py-1 text-[14px] dark:bg-white/[.04]">
        <div className="flex justify-between gap-3 py-3"><dt className="text-ink-muted dark:text-stealth-300">Link</dt><dd className="truncate font-mono text-[12.5px]">{url.replace('https://', '')}</dd></div>
        {l.expiresAt && st === 'open' && <div className="flex justify-between gap-3 border-t border-line py-3 dark:border-white/[.07]"><dt className="text-ink-muted dark:text-stealth-300">Expires</dt><dd>{shortDate(l.expiresAt)}, {time(l.expiresAt)}</dd></div>}
        {l.customerPhone && <div className="flex justify-between gap-3 border-t border-line py-3 dark:border-white/[.07]"><dt className="text-ink-muted dark:text-stealth-300">WhatsApp</dt><dd>{l.customerPhone}</dd></div>}
        {st === 'paid' && <div className="flex justify-between gap-3 border-t border-line py-3 dark:border-white/[.07]"><dt className="text-ink-muted dark:text-stealth-300">{l.provider === 'demo' ? 'Demo reference' : 'PayFast reference'}</dt><dd className="font-mono text-[12.5px]">{l.ref}</dd></div>}
        {st === 'paid' && l.payerEmail && <div className="flex justify-between gap-3 border-t border-line py-3 dark:border-white/[.07]"><dt className="text-ink-muted dark:text-stealth-300">Receipt sent to</dt><dd className="truncate">{l.payerEmail}</dd></div>}
      </dl>
      {st === 'open' ? (
        <>
          <a className={cn(waBtn, 'mt-4 w-full')} href={whatsappHref(l.customerPhone, payLinkMessage(l, url, siteName, true))} target="_blank" rel="noopener noreferrer" data-testid="paylink-remind"><MessageCircle className="h-5 w-5" />Send a reminder</a>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5"><button className={pillBtn} onClick={copy}><Copy className="h-[18px] w-[18px]" />Copy link</button><button className={pillBtn} onClick={onPreview}><Eye className="h-[18px] w-[18px]" />Customer view</button></div>
          <button className={cn(pillBtn, 'mt-2.5 w-full text-red-600 dark:text-red-400')} onClick={onCancel}>Cancel link</button>
        </>
      ) : st === 'paid' ? (
        <button className={cn(pillBtn, 'mt-4 w-full')} onClick={onPreview}><ExternalLink className="h-[18px] w-[18px]" />Open receipt page</button>
      ) : (
        <button className={cn(primaryBtn, 'mt-4 w-full')} onClick={onAgain}><RotateCcw className="h-5 w-5" />Send a new link</button>
      )}
    </div>
  );
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'del'] as const;

function Composer({ initial, base, siteName, siteId, money, onClose, onCreated, onPreview }: {
  initial: { amount?: string; description?: string; customerName?: string; customerPhone?: string; step?: 'amount' | 'details' };
  base: string; siteName: string; siteId: string; money: (n: number, c: string) => string; onClose: () => void; onCreated: () => void; onPreview: (code: string) => void;
}) {
  const [step, setStep] = useState<'amount' | 'details' | 'share'>(initial.step ?? 'amount');
  const [amount, setAmount] = useState(initial.amount ?? '');
  const [amountErr, setAmountErr] = useState('');
  const [bump, setBump] = useState(0);
  const [f, setF] = useState({ description: initial.description ?? '', customerName: initial.customerName ?? '', customerPhone: initial.customerPhone ?? '', expires: '7d' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<Rec | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(false);
  const num = parseFloat(amount || '0');

  const key = useCallback((k: string) => {
    setAmountErr('');
    setAmount((v) => {
      if (k === 'del') return v.slice(0, -1);
      if (k === '.') return v.includes('.') ? v : (v || '0') + '.';
      if (v.includes('.') && v.split('.')[1]!.length >= 2) return v;
      if (v.replace('.', '').length >= 6) return v;
      return (v === '0' ? '' : v) + k;
    });
    setBump((b) => b + 1);
  }, []);
  const next = useCallback(() => {
    if (!num || num < PAYLINK_MIN) return setAmountErr(`Enter at least R${PAYLINK_MIN}`);
    if (num > PAYLINK_MAX) return setAmountErr(`Pay links go up to R${grp(String(PAYLINK_MAX))}`);
    setStep('details');
  }, [num]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose();
      if (step !== 'amount' || (e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (/^[0-9]$/.test(e.key)) key(e.key);
      else if (e.key === '.' || e.key === ',') key('.');
      else if (e.key === 'Backspace') key('del');
      else if (e.key === 'Enter') next();
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, [step, key, next, onClose]);
  useEffect(() => { document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);

  const create = async () => {
    if (!f.description.trim()) return setErr('Add a short description so your customer knows what it is for.');
    setBusy(true); setErr('');
    try {
      const r = await repo.bizOp(siteId, 'paylink_create', { amount: num, description: f.description, customerName: f.customerName, customerPhone: f.customerPhone, expires: f.expires }) as Rec;
      setMade(r); setStep('share'); onCreated();
      import('qrcode-generator').then(({ default: qrcode }) => { const q = qrcode(0, 'M'); q.addData(payLinkUrl(base, r.data.code)); q.make(); setQr(q.createDataURL(8, 0)); }).catch(() => {});
    } catch (e: any) { setErr(e?.message ?? 'Could not create the link.'); }
    finally { setBusy(false); }
  };

  const url = made ? payLinkUrl(base, made.data.code) : '';
  const message = made ? payLinkMessage(made.data, url, siteName) : '';
  const [r, c] = (amount || '0').split('.');
  const field = 'h-[52px] w-full rounded-[14px] border border-line-strong bg-white px-4 text-[15.5px] outline-none transition placeholder:text-ink-faint focus:border-venom-600 focus:ring-4 focus:ring-venom/20 dark:border-white/[.13] dark:bg-stealth-900 dark:focus:border-venom';

  return (
    <div className="fixed inset-0 z-[75] flex items-stretch justify-center md:items-center md:bg-stealth/50 md:p-6 dark:md:bg-black/60" role="dialog" aria-modal="true" aria-label="Request payment">
      <div className="flex h-full w-full flex-col bg-salt-50 text-ink motion-safe:animate-[pl-in_.4s_cubic-bezier(.2,.8,.2,1)] md:h-[min(780px,92dvh)] md:max-w-[420px] md:overflow-hidden md:rounded-[28px] md:shadow-pop dark:bg-stealth dark:text-white">
        <style>{'@keyframes pl-in{from{transform:translateY(60px);opacity:0}}@keyframes pl-pop{from{transform:scale(.93)}}@keyframes pl-shake{20%{transform:translateX(-7px)}60%{transform:translateX(7px)}}'}</style>
        <div className="flex h-[58px] shrink-0 items-center justify-between px-2 pt-[env(safe-area-inset-top)]">
          <button className="grid h-11 w-11 place-items-center rounded-[14px] text-ink-muted transition hover:bg-black/[.05] active:scale-90 dark:text-stealth-300 dark:hover:bg-white/[.06]" aria-label={step === 'details' ? 'Back' : 'Close'} onClick={() => (step === 'details' ? setStep('amount') : onClose())}>{step === 'details' ? <ArrowLeft className="h-5 w-5" /> : <X className="h-5 w-5" />}</button>
          <b className="text-[15px] font-semibold">{step === 'share' ? 'Ready to send' : 'Request payment'}</b>
          <span className="w-11" />
        </div>
        <div className="flex shrink-0 justify-center gap-1.5 pb-1" aria-hidden>{(['amount', 'details', 'share'] as const).map((s) => <i key={s} className={cn('h-1 rounded-full transition-all', step === s ? 'w-8 bg-ink dark:bg-white' : 'w-5 bg-black/15 dark:bg-white/15')} />)}</div>

        {step === 'amount' && (
          <>
            <div className="flex min-h-0 flex-1 flex-col px-5 pb-2">
              <div className="flex flex-1 flex-col items-center justify-center">
                <div key={bump} className={cn('flex items-start text-[72px] font-light leading-none tracking-[-.05em] tabular-nums motion-safe:animate-[pl-pop_.2s_cubic-bezier(.34,1.4,.64,1)]', !amount && 'text-ink-faint dark:text-stealth-400', amountErr && 'motion-safe:animate-[pl-shake_.35s]')} aria-live="polite" data-testid="paylink-amount">
                  <span className="mr-1.5 mt-3 text-[30px] font-normal tracking-normal text-ink-muted dark:text-stealth-300">R</span>{grp(r!)}{amount.includes('.') ? '.' + (c ?? '') : ''}
                </div>
                <div className={cn('mt-4 h-5 text-[13.5px]', amountErr ? 'text-red-600 dark:text-red-400' : 'text-ink-faint dark:text-stealth-400')}>{amountErr || `Minimum R${PAYLINK_MIN}`}</div>
              </div>
              <div className="mb-4 flex justify-center gap-2">{[100, 250, 500, 1000].map((q) => <button key={q} onClick={() => { setAmount(String(q)); setAmountErr(''); setBump((b) => b + 1); }} className="h-9 rounded-full bg-salt-200 px-3.5 text-[13.5px] font-medium transition hover:bg-salt-300 active:scale-95 dark:bg-white/[.07] dark:hover:bg-white/[.11]">R{grp(String(q))}</button>)}</div>
              <div className="grid grid-cols-3 gap-2">{KEYS.map((k) => <button key={k} onClick={() => key(k)} aria-label={k === 'del' ? 'Delete' : k} className="grid h-16 place-items-center rounded-full text-[28px] font-normal transition hover:bg-black/[.04] active:scale-[.94] active:bg-black/[.07] dark:hover:bg-white/[.05] dark:active:bg-white/[.09]">{k === 'del' ? <Delete className="h-6 w-6" /> : k}</button>)}</div>
            </div>
            <div className="shrink-0 px-5 pb-[calc(18px+env(safe-area-inset-bottom))] pt-3"><button className={cn(primaryBtn, 'w-full')} onClick={next} data-testid="paylink-continue">Continue</button></div>
          </>
        )}

        {step === 'details' && (
          <>
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-4">
              <button onClick={() => setStep('amount')} className="mx-auto mb-5 mt-2 inline-flex items-baseline gap-2 rounded-full bg-salt-200 px-4 py-2.5 text-[28px] font-light tracking-[-.03em] tabular-nums dark:bg-white/[.07]">{money(num, 'ZAR')}<small className="text-[13px] font-normal tracking-normal text-ink-muted dark:text-stealth-300">Edit</small></button>
              <label className="block"><span className="mb-2 block text-[13px] font-medium text-ink-soft dark:text-stealth-200">What is it for?</span>
                <input autoFocus className={field} value={f.description} maxLength={80} placeholder="e.g. Birthday cake deposit" onChange={(e) => { setF({ ...f, description: e.target.value }); setErr(''); }} onKeyDown={(e) => e.key === 'Enter' && create()} data-testid="paylink-description" />
                <small className="mt-1.5 block text-[12.5px] text-ink-faint">Your customer sees this when they pay.</small>
              </label>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <label className="block"><span className="mb-2 block text-[13px] font-medium text-ink-soft dark:text-stealth-200">Customer</span><input className={field} value={f.customerName} maxLength={80} placeholder="Optional" autoComplete="off" onChange={(e) => setF({ ...f, customerName: e.target.value })} /></label>
                <label className="block"><span className="mb-2 block text-[13px] font-medium text-ink-soft dark:text-stealth-200">WhatsApp</span><input className={field} value={f.customerPhone} maxLength={30} inputMode="tel" placeholder="Optional" autoComplete="off" onChange={(e) => setF({ ...f, customerPhone: e.target.value })} /></label>
              </div>
              <div className="mt-4"><span className="mb-2 block text-[13px] font-medium text-ink-soft dark:text-stealth-200">Link expires</span>
                <div className="flex gap-2">{([['24h', '24 hours'], ['7d', '7 days'], ['never', 'Never']] as const).map(([v, l]) => <button key={v} aria-pressed={f.expires === v} onClick={() => setF({ ...f, expires: v })} className={cn('h-11 flex-1 rounded-full border text-[13.5px] transition', f.expires === v ? 'border-ink bg-ink text-white dark:border-white dark:bg-white dark:text-stealth' : 'border-line-strong text-ink-muted dark:border-white/[.13] dark:text-stealth-300')}>{l}</button>)}</div>
              </div>
              {err && <p className="mt-4 text-[13.5px] text-red-600 dark:text-red-400" role="alert">{err}</p>}
            </div>
            <div className="shrink-0 px-5 pb-[calc(18px+env(safe-area-inset-bottom))] pt-3"><button className={cn(primaryBtn, 'w-full')} onClick={create} disabled={busy} data-testid="paylink-create">{busy ? 'Creating…' : 'Create link'}</button></div>
          </>
        )}

        {step === 'share' && made && (
          <>
            <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pb-4">
              <div className="mb-3.5 mt-1 flex items-center justify-center gap-2 text-[14px] font-medium text-venom-700 dark:text-venom"><CheckCircle2 className="h-[18px] w-[18px]" />Link created</div>
              <div className="relative h-[320px] shrink-0">
                {/* The payment ticket. Tap the QR icon to show a code customers in the shop can scan. */}
                <div className={cn('absolute inset-0 flex flex-col overflow-hidden rounded-[24px] bg-stealth p-6 text-white transition duration-300 dark:bg-salt-100 dark:text-stealth', showQr && 'pointer-events-none scale-[.96] opacity-0')}>
                  <div className="flex items-center gap-2.5 text-[14px] font-medium"><span className="grid h-8 w-8 place-items-center rounded-full bg-venom text-[13px] font-semibold text-stealth">{siteName.trim()[0]?.toUpperCase()}</span>{siteName}</div>
                  <div className="mt-6 text-[15px] opacity-60">{made.data.description}</div>
                  <div className="mt-2 text-[50px] font-light leading-none tracking-[-.045em]"><BigMoney value={made.data.amount} className="[&>span]:!text-current [&>span]:opacity-55" /></div>
                  {made.data.customerName && <div className="mt-2.5 text-[14px] opacity-60">For {made.data.customerName}</div>}
                  <div className="relative -mx-6 mt-auto h-px" aria-hidden><div className="absolute inset-x-0 top-0 border-t border-dashed border-current opacity-25" /><span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-salt-50 dark:bg-stealth" /><span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-salt-50 dark:bg-stealth" /></div>
                  <div className="flex items-center justify-between gap-2 pt-4">
                    <span className="truncate font-mono text-[12.5px] opacity-80">{url.replace('https://', '')}</span>
                    <span className="flex gap-2">
                      <button aria-label="Copy link" className="grid h-10 w-10 place-items-center rounded-full bg-current/10 transition active:scale-90 [background:rgba(127,127,127,.18)]" onClick={() => navigator.clipboard?.writeText(url).then(() => toast('Link copied'), () => {})}><Copy className="h-[17px] w-[17px]" /></button>
                      <button aria-label="Show QR code" className="grid h-10 w-10 place-items-center rounded-full transition active:scale-90 [background:rgba(127,127,127,.18)]" onClick={() => setShowQr(true)} data-testid="paylink-qr"><QrCode className="h-[17px] w-[17px]" /></button>
                    </span>
                  </div>
                </div>
                <div className={cn('absolute inset-0 flex flex-col items-center justify-center gap-3.5 rounded-[24px] bg-stealth p-6 text-white transition duration-300 dark:bg-salt-100 dark:text-stealth', !showQr && 'pointer-events-none scale-[.96] opacity-0')}>
                  {qr ? <img src={qr} alt={`QR code for ${url}`} className="h-[190px] w-[190px] rounded-2xl bg-white p-3" /> : <div className="h-[190px] w-[190px] animate-pulse rounded-2xl bg-white/20" />}
                  <p className="text-center text-[13.5px] opacity-70">Customers in the shop can scan this to pay {money(made.data.amount, made.data.currency)}</p>
                  <button className="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-medium [background:rgba(127,127,127,.18)]" onClick={() => setShowQr(false)}><RotateCcw className="h-[15px] w-[15px]" />Show link</button>
                </div>
              </div>
              <div className="mt-4 rounded-[18px] border border-line bg-white px-4 py-3.5 text-[14px] leading-relaxed text-ink-soft dark:border-white/[.08] dark:bg-stealth-900 dark:text-stealth-200">
                <span className="mb-1.5 block text-[12.5px] text-ink-faint">Message we write for you</span>
                <span className="whitespace-pre-line break-words">{message}</span>
              </div>
            </div>
            <div className="shrink-0 px-5 pb-[calc(18px+env(safe-area-inset-bottom))] pt-3">
              <a className={cn(waBtn, 'w-full')} href={whatsappHref(made.data.customerPhone, message)} target="_blank" rel="noopener noreferrer" data-testid="paylink-whatsapp"><MessageCircle className="h-5 w-5" />Send on WhatsApp</a>
              <div className="mt-2.5 grid grid-cols-2 gap-2.5"><button className={pillBtn} onClick={() => onPreview(made.data.code)}><Eye className="h-[18px] w-[18px]" />Customer view</button><button className={pillBtn} onClick={onClose}><Check className="h-[18px] w-[18px]" />Done</button></div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
