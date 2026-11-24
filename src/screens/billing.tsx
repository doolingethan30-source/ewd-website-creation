'use client';
import { ArrowRight, Check, ChevronDown, Crown, CreditCard, FileText, Minus, Receipt, Repeat, ShieldCheck, Sparkles, X, Zap } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { PLANS, PLAN_ORDER, TERMS, WELCOME_HOURS, checkoutAmounts, collaboratorsText, isLongTerm, limitsFor, sitePlan, termLabel, termLength, type BillingTerm, type Plan, type WelcomeState } from '@/core/plans';
import type { PlanId, Site, UsageSummary } from '@/core/types';
import { repo } from '@/data';
import { env } from '@/lib/env';
import { Link } from '@/lib/nav';
import { useSession } from '@/ui/brand';
import { openSignup } from '@/ui/guest';
import { Button, Modal, Segmented, cn, toast } from '@/ui/kit';
import { DashboardLayout } from './dashboard-layout';
import { siteHost, useSites } from './dashboard';

type Provider = 'payfast' | 'paystack' | 'stripe';
const PROVIDER_NAME: Record<Provider, string> = { payfast: 'PayFast', paystack: 'Paystack', stripe: 'Stripe' };
const R = (n: number) => { const v = Math.round(n * 100) / 100; const [i, d] = (v % 1 ? v.toFixed(2) : String(v)).split('.'); return `R${i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}${d ? '.' + d : ''}`; };
const mbText = (mb: number) => (mb >= 1000 ? `${(mb / 1000).toLocaleString('en-ZA')} GB` : `${mb} MB`);
const num = (n: number) => n.toLocaleString('en-ZA');
const niceTerm = (t?: string) => (t && (TERMS as string[]).includes(t) ? termLabel(t as BillingTerm) : null);
const niceStatus = (s: string) => ({ 'non-renewing': 'Ends at term end', expired: 'Ended', payment_failed: 'Payment failed', active: 'Active', complete: 'Active', completed: 'Active', trialing: 'Trial', past_due: 'Payment overdue', unpaid: 'Payment overdue', cancelled: 'Cancelled', canceled: 'Cancelled', failed: 'Payment failed', incomplete: 'Incomplete' } as Record<string, string>)[s.toLowerCase()] ?? s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
const statusTone = (label: string) => (label === 'Active' || label === 'Trial' ? 'ok' : label === 'Free' || label === 'Guest' ? 'neutral' : 'warn');

const eyebrow = 'text-[11.5px] font-medium uppercase tracking-[.08em] text-ink-faint dark:text-denim-300';

export function BillingScreen() {
  return <DashboardLayout title="Plan & billing"><BillingWorkspace /></DashboardLayout>;
}

function BillingWorkspace() {
  const { user, refresh } = useSession();
  const [provider, setProvider] = useState<Provider>(env.billingProvider);
  const [term, setTerm] = useState<BillingTerm>('month');
  const [welcome, setWelcome] = useState<WelcomeState | null>(null);
  const [autoBusy, setAutoBusy] = useState(false);
  const [busy, setBusy] = useState<PlanId | null>(null);
  const [review, setReview] = useState<PlanId | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [sub, setSub] = useState<Awaited<ReturnType<typeof repo.getSubscription>>>(null);
  const [returned, setReturned] = useState<'success' | 'cancelled' | null>(null);
  const [portalMsg, setPortalMsg] = useState('');
  const [portalBusy, setPortalBusy] = useState(false);
  const plansRef = useRef<HTMLElement>(null);
  const u = user!;
  const guest = !!u.isGuest;
  const paid = !guest && u.plan !== 'free';
  const current = guest ? { ...PLANS.free, name: 'Guest', priceZAR: 0, limits: limitsFor(u) } : PLANS[u.plan];
  const activeProvider: Provider | null = (sub?.provider ?? u.billingProvider ?? null) as Provider | null;

  useEffect(() => { repo.getUsage().then(setUsage).catch(() => {}); }, [u.plan, u.aiCreditsUsed, u.isGuest]);
  useEffect(() => { if (!guest) repo.getSubscription().then(setSub).catch(() => {}); }, [guest, u.plan]);
  useEffect(() => { if (!guest) repo.getWelcome().then(setWelcome).catch(() => setWelcome(null)); else setWelcome(null); }, [guest, u.id, u.welcomeUsedAt]);
  // The welcome offer and 2/3 year plans are paid with PayFast.
  const payfast = provider === 'payfast';
  const terms: BillingTerm[] = payfast ? TERMS : ['month', 'year'];
  useEffect(() => { if (!terms.includes(term)) setTerm('month'); }, [provider]); // eslint-disable-line react-hooks/exhaustive-deps
  const welcomeLive = payfast && !!welcome?.eligible && !paid;
  const welcomeOn = welcomeLive && !!welcome?.claimed;
  const claim = async () => { try { const st = await repo.claimWelcome(); setWelcome(st); if (st.claimed && st.eligible) toast.success('Welcome offer claimed. 50% off your first payment is applied at checkout.'); else toast.error(st.reason ?? 'The offer is not available.'); } catch (e: any) { toast.error(e.message); } };
  const toggleAuto = async (on: boolean) => { setAutoBusy(true); try { await repo.setAutoRenew(on); setSub(await repo.getSubscription()); toast.success(on ? 'Auto-renew is on' : 'Auto-renew is off. Your plan stays until the end of the term.'); } catch (e: any) { toast.error(e.message); } finally { setAutoBusy(false); } };

  // Coming back from the payment provider: show what happened, and pick up the new plan as soon as it lands.
  useEffect(() => {
    const st = new URLSearchParams(window.location.search).get('status');
    if (st !== 'success' && st !== 'cancelled') return;
    setReturned(st);
    try { window.history.replaceState(null, '', window.location.pathname + window.location.hash); } catch { /* ignore */ }
    if (st !== 'success') return;
    let n = 0; const t = setInterval(() => { n++; refresh(); if (n >= 6) clearInterval(t); }, 5000);
    refresh();
    return () => clearInterval(t);
  }, [refresh]);

  const choose = async (plan: PlanId) => {
    if (guest) return openSignup({ reason: 'feature', message: plan === 'free' ? 'Create your free account to save and publish.' : `Create your free account first, then upgrade to ${PLANS[plan].name}. Your project comes with you.`, then: plan === 'free' ? undefined : () => choose(plan) });
    setBusy(plan);
    try {
      const r = await repo.startCheckout(plan, provider, term, plan !== 'free' && welcomeOn);
      if (r.upgraded) { await refresh(); setReview(null); setCancelOpen(false); toast.success(`You're now on ${PLANS[plan].name}. ${repo.mode === 'demo' ? '(Demo — no payment taken)' : ''}`); }
      else if (r.redirectUrl) window.location.href = r.redirectUrl;
      else if (r.form) {
        const f = document.createElement('form');
        f.method = 'POST'; f.action = r.form.action;
        Object.entries(r.form.fields).forEach(([k, v]) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i); });
        document.body.appendChild(f); f.submit();
      }
    } catch (e: any) { toast.error(e.message ?? 'Something went wrong. You haven’t been charged.'); } finally { setBusy(null); }
  };
  const openPortal = async () => {
    setPortalBusy(true); setPortalMsg('');
    try { const r = await repo.openBillingPortal(); if (r.redirectUrl) window.location.href = r.redirectUrl; else setPortalMsg(r.message ?? ''); } catch (e: any) { setPortalMsg(e.message ?? 'Couldn’t open billing. Please try again.'); } finally { setPortalBusy(false); }
  };
  const target = (id: PlanId) => (guest ? 'guest' : id === u.plan ? 'current' : PLAN_ORDER.indexOf(id) > PLAN_ORDER.indexOf(u.plan) ? 'up' : 'down');
  const onPlanClick = (id: PlanId) => { if (guest || id === 'free') { if (!guest && paid) return setCancelOpen(true); return choose(id); } setReview(id); };

  const statusLabel = guest ? 'Guest' : !paid ? 'Free' : sub?.status ? niceStatus(sub.status) : 'Active';
  const tone = statusTone(statusLabel);
  const resets = new Date(new Date(u.aiCreditsPeriodStart).getTime() + 30 * 864e5).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const renews = sub?.renewsAt ? new Date(sub.renewsAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : null;

  return (
    <div>
      <header className="mb-8">
        <div className="t-eyebrow mb-2.5 flex items-center gap-2 text-ink-faint dark:text-denim-300"><span className="h-px w-5 bg-kumquat-700 dark:bg-kumquat" />Account</div>
        <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-.03em] sm:text-[32px]">Plan &amp; billing</h1>
        <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-ink-muted dark:text-denim-300">Your plan, usage and payment details. Upgrade, downgrade or cancel at any time.</p>
      </header>

      {returned === 'success' && <Callout tone="ok" title="Payment received" onClose={() => setReturned(null)}>Your plan updates as soon as {activeProvider ? PROVIDER_NAME[activeProvider] : env.billingProvider === 'paystack' ? 'Paystack' : 'PayFast'} confirms it — usually within a minute. This page refreshes automatically; you can also <button className="font-semibold underline underline-offset-2" onClick={() => refresh()}>check now</button>.</Callout>}
      {returned === 'cancelled' && <Callout tone="neutral" title="Checkout cancelled" onClose={() => setReturned(null)}>Nothing was charged and your plan hasn’t changed. You can choose a plan again whenever you’re ready.</Callout>}

      {welcomeLive && <WelcomeBanner state={welcome!} onClaim={claim} />}

      {/* Overview */}
      <section aria-label="Subscription overview" className="relative mb-10 overflow-hidden rounded-2xl border border-line bg-white shadow-card dark:border-white/[.08] dark:bg-[linear-gradient(180deg,#151A18,#0F1312)] dark:shadow-none" data-testid="billing-overview">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-kumquat/10 blur-[80px]" />
        <div className="relative grid gap-6 p-5 sm:p-7 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5"><span className={eyebrow}>Current plan</span><span className={cn('inline-flex h-5 items-center gap-1.5 rounded-md px-1.5 text-[11px] font-medium ring-1 ring-inset', tone === 'ok' ? 'bg-emerald-600/[.08] text-emerald-800 ring-emerald-700/15 dark:bg-kumquat/10 dark:text-kumquat dark:ring-kumquat/25' : tone === 'warn' ? 'bg-amber-500/10 text-amber-800 ring-amber-600/15 dark:text-amber-200 dark:ring-amber-400/20' : 'bg-denim-900/[.05] text-ink-soft ring-denim-900/[.06] dark:bg-white/[.07] dark:text-denim-100 dark:ring-white/[.06]')}><span className={cn('h-1.5 w-1.5 rounded-full', tone === 'ok' ? 'bg-emerald-500 dark:bg-kumquat' : tone === 'warn' ? 'bg-amber-500' : 'bg-ink-faint')} />{statusLabel}</span></div>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="text-[34px] font-semibold leading-none tracking-[-.03em]">{current.name}</span>{current.priceZAR > 0 && <span className="t-num text-[15px] text-ink-muted dark:text-denim-300">{sub?.renewAmount && sub.term ? `${R(sub.renewAmount)} / ${termLength(sub.term)}` : `${R(current.priceZAR)} / month`}</span>}</div>
            <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-[13px]">
              {paid && activeProvider && <div><dt className="text-ink-faint dark:text-denim-400">Billed through</dt><dd className="mt-0.5 font-medium">{PROVIDER_NAME[activeProvider]}</dd></div>}
              {niceTerm(sub?.term) && <div><dt className="text-ink-faint dark:text-denim-400">Billing</dt><dd className="mt-0.5 font-medium">{niceTerm(sub?.term)}</dd></div>}
              {renews && <div><dt className="text-ink-faint dark:text-denim-400">{sub?.autoRenew === false ? 'Ends' : 'Renews'}</dt><dd className="mt-0.5 font-medium">{renews}</dd></div>}
              {paid && sub?.provider === 'payfast' && sub.autoRenew !== undefined && <div><dt className="text-ink-faint dark:text-denim-400">Auto-renew</dt><dd className="mt-0.5"><button role="switch" aria-checked={sub.autoRenew} disabled={autoBusy || (!sub.autoRenew && !(sub.term && isLongTerm(sub.term)))} onClick={() => toggleAuto(!sub.autoRenew)} className={cn('relative inline-flex h-[18px] w-8 items-center rounded-full transition-colors disabled:opacity-50', sub.autoRenew ? 'bg-denim-900 dark:bg-kumquat' : 'bg-salt-300 dark:bg-white/15')} data-testid="auto-renew"><span className={cn('inline-block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform', sub.autoRenew ? 'translate-x-[16px]' : 'translate-x-0.5')} /></button></dd></div>}
              <div><dt className="text-ink-faint dark:text-denim-400">AI credits reset</dt><dd className="t-num mt-0.5 font-medium">{resets}</dd></div>
              {guest && <div><dt className="text-ink-faint dark:text-denim-400">Saved for</dt><dd className="mt-0.5 font-medium">30 days without an account</dd></div>}
            </dl>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => plansRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{paid ? 'Change plan' : 'See plans'}</Button>
            {paid && <Button variant="secondary" onClick={openPortal} loading={portalBusy} icon={<CreditCard className="h-4 w-4" />}>Manage billing</Button>}
          </div>
        </div>
        {portalMsg && <p className="relative border-t border-line px-5 py-3 text-[13px] text-ink-soft sm:px-7 dark:border-white/[.07] dark:text-denim-100" role="status">{portalMsg}</p>}
      </section>

      <UsageSection usage={usage} guest={guest} plan={u.plan} />

      {paid && <PremiumSites />}

      {/* Plans */}
      <section ref={plansRef} aria-labelledby="plans-h" className="mb-12 scroll-mt-20">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div><h2 id="plans-h" className="text-[18px] font-semibold tracking-[-.02em]">Choose your plan</h2><p className="mt-1 text-[13.5px] text-ink-muted dark:text-denim-300">Prices in rand. Build several websites; your plan goes on {u.plan === 'business' ? 'two of them' : 'one of them'} at a time, and you choose which.</p></div>
          <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
            <Segmented label="Billing period" value={term} onChange={setTerm} options={terms.map((x) => ({ value: x, label: termLabel(x) }))} />
            {env.stripeEnabled && <><span className="text-ink-muted dark:text-denim-300">Pay with</span><Segmented size="sm" label="Payment provider" value={provider} onChange={setProvider} options={[{ value: env.billingProvider, label: env.billingProvider === 'paystack' ? 'Paystack · ZAR' : 'PayFast · ZAR' }, { value: 'stripe', label: 'Card · Stripe' }]} /></>}
          </div>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="plan-cards">
          {PLAN_ORDER.map((id) => {
            const p = PLANS[id]; const t = target(id); const isCurrent = t === 'current';
            return (
              <li key={id} className={cn('relative flex flex-col rounded-2xl border bg-white p-5 transition duration-300 hover:-translate-y-0.5 dark:bg-[linear-gradient(180deg,#151A18,#0F1312)]', p.featured ? 'border-kumquat-700/60 shadow-[0_0_0_1px_rgba(31,224,100,.35),0_24px_50px_-28px_rgba(31,224,100,.5)] dark:border-kumquat/50' : 'border-line shadow-card hover:shadow-pop dark:border-white/[.08] dark:shadow-none', isCurrent && 'ring-2 ring-denim-900/15 dark:ring-white/20')}>
                {p.featured && <span className="absolute -top-2.5 left-5 rounded-full bg-kumquat px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-stealth">Most popular</span>}
                <div className="flex items-center justify-between gap-2"><h3 className="text-[16px] font-semibold">{p.name}</h3>{isCurrent && <span className="rounded-md bg-denim-900/[.06] px-1.5 py-0.5 text-[11px] font-medium text-ink-soft dark:bg-white/10 dark:text-denim-100">Current</span>}</div>
                <p className="mt-1 min-h-[2.5rem] text-[12.5px] leading-snug text-ink-muted dark:text-denim-300">{p.tagline}</p>
                {(() => { const a = checkoutAmounts(id, term, welcomeOn); const off = welcomeOn && p.priceZAR > 0; return (<>
                  <p className="t-num mt-4 h-4 text-[12px] text-ink-faint line-through dark:text-denim-400">{off ? `${R(p.priceZAR)}/mo` : ''}</p>
                  <div className="t-num mt-1 text-[34px] font-semibold leading-none tracking-[-.03em]">{R(off ? p.priceZAR / 2 : p.priceZAR)}<span className="ml-1 text-sm font-normal text-ink-faint">/mo</span></div>
                  <p className="t-num mt-1.5 min-h-[2rem] text-[12px] leading-snug text-ink-faint dark:text-denim-400">{p.priceZAR === 0 ? 'Free forever' : off ? `${R(a.first)} for your first ${termLength(term)}, then ${R(a.renew)}${term === 'month' ? '/month' : ` every ${termLength(term)}`}` : term === 'month' ? 'Billed monthly' : `${R(a.renew)} billed every ${termLength(term)}`}</p>
                  <p className="mt-1 h-5 text-[11.5px] font-medium text-emerald-700 dark:text-kumquat">{off ? `You save ${R(a.saved)} on your first payment` : ''}</p>
                </>); })()}
                <ul className="my-4 flex-1 space-y-2 border-t border-line pt-4 text-[13px] text-ink-soft dark:border-white/[.07] dark:text-denim-100">{p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-kumquat" strokeWidth={2.5} />{f}</li>)}</ul>
                <Button variant={isCurrent ? 'secondary' : p.featured ? 'primary' : 'secondary'} disabled={isCurrent} loading={busy === id} onClick={() => onPlanClick(id)} data-testid={`plan-${id}`}>{isCurrent ? 'Your plan' : guest ? (id === 'free' ? 'Create free account' : `Choose ${p.name}`) : t === 'up' ? `Upgrade to ${p.name}` : id === 'free' ? 'Downgrade to Free' : `Switch to ${p.name}`}</Button>
              </li>
            );
          })}
        </ul>
        <p className="mt-4 flex max-w-3xl items-start gap-2 text-[12px] leading-relaxed text-ink-faint dark:text-denim-400"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />A paid plan starts only when you choose it and confirm payment on {PROVIDER_NAME[provider]}’s secure page. It then renews automatically at the end of each term; we email you 7 days before, and you can turn auto-renew off any time. EWD never sees or stores your card details.{!payfast ? ' 2 and 3 year plans and the welcome offer are paid with PayFast.' : ''}</p>
      </section>

      <Comparison currentId={guest ? null : u.plan} />

      {/* Billing details */}
      <section aria-labelledby="bill-h" className="mb-12">
        <h2 id="bill-h" className="mb-5 text-[18px] font-semibold tracking-[-.02em]">Payment &amp; invoices</h2>
        <div className="grid gap-4 lg:grid-cols-3">
          <InfoCard icon={<CreditCard className="h-4 w-4" />} title="Payment method">
            {paid ? <><p>Your card or bank details are held by {activeProvider ? PROVIDER_NAME[activeProvider] : 'your payment provider'}, not by EWD. Update or replace them there.</p><Button className="mt-4" size="sm" variant="secondary" onClick={openPortal} loading={portalBusy}>Manage payment method</Button></> : <p>No payment method on file. You only add one if you choose a paid plan, and you pay on the provider’s secure page.</p>}
          </InfoCard>
          <InfoCard icon={<Receipt className="h-4 w-4" />} title="Invoices &amp; receipts">
            {paid ? (activeProvider === 'payfast' || !activeProvider ? <p>PayFast emails a receipt to <b className="font-medium text-ink dark:text-white">{u.email}</b> after every payment, and you can find them in your PayFast account.</p> : <><p>Download invoices and receipts for every payment from your {PROVIDER_NAME[activeProvider]} billing page.</p><Button className="mt-4" size="sm" variant="secondary" onClick={openPortal} loading={portalBusy}>Open invoices</Button></>) : <p>You haven’t been billed. Invoices and receipts appear here once you start a paid plan.</p>}
          </InfoCard>
          <InfoCard icon={<FileText className="h-4 w-4" />} title="Billing details">
            {guest ? <p>Create a free account to add your billing details.</p> : <><dl className="space-y-1.5 text-[13px]"><div className="flex justify-between gap-3"><dt className="text-ink-faint dark:text-denim-400">Name</dt><dd className="truncate font-medium text-ink dark:text-white">{u.fullName || '—'}</dd></div><div className="flex justify-between gap-3"><dt className="text-ink-faint dark:text-denim-400">Email</dt><dd className="truncate font-medium text-ink dark:text-white">{u.email}</dd></div></dl><Link href="/dashboard/settings" className="mt-4 inline-flex text-[13px] font-medium text-ink underline underline-offset-4 dark:text-white">Edit in account settings</Link></>}
          </InfoCard>
        </div>
        {portalMsg && <p className="mt-4 rounded-xl border border-line bg-white px-4 py-3 text-[13px] dark:border-white/10 dark:bg-white/[.03]" role="status">{portalMsg}</p>}
      </section>

      {paid && (
        <section aria-labelledby="cancel-h" className="mb-12 rounded-2xl border border-line p-5 sm:p-6 dark:border-white/[.08]">
          <div className="flex flex-wrap items-center justify-between gap-4"><div className="max-w-xl"><h2 id="cancel-h" className="text-[15px] font-semibold">Cancel your subscription</h2><p className="mt-1 text-[13px] leading-relaxed text-ink-muted dark:text-denim-300">Cancelling stops future payments and moves you to the Free plan. Your websites and media stay on your account; anything above the Free plan’s limits pauses until you’re back within them.</p></div><Button variant="secondary" onClick={() => setCancelOpen(true)} data-testid="cancel-open">Cancel subscription</Button></div>
        </section>
      )}

      <Policies provider={provider} />

      {review && <ReviewModal id={review} current={current} term={term} welcome={welcomeOn} provider={provider} usage={usage} busy={busy === review} onClose={() => setReview(null)} onConfirm={() => choose(review)} paid={paid} />}
      {cancelOpen && <CancelModal provider={activeProvider} busy={busy === 'free' || portalBusy} message={portalMsg} onClose={() => setCancelOpen(false)} onPortal={openPortal} onDemoDowngrade={() => choose('free')} />}
    </div>
  );
}

function Callout({ tone, title, children, onClose }: { tone: 'ok' | 'neutral'; title: string; children: ReactNode; onClose: () => void }) {
  return <div role="status" className={cn('mb-6 flex items-start gap-3 rounded-xl border px-4 py-3.5 text-[13.5px]', tone === 'ok' ? 'border-kumquat-700/30 bg-kumquat/10 dark:border-kumquat/30' : 'border-line bg-white dark:border-white/10 dark:bg-white/[.03]')}><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-kumquat" /><div className="min-w-0 flex-1"><div className="font-semibold">{title}</div><div className="mt-0.5 text-ink-soft dark:text-denim-100">{children}</div></div><button onClick={onClose} aria-label="Dismiss" className="rounded p-1 text-ink-faint hover:text-ink dark:hover:text-white"><X className="h-4 w-4" /></button></div>;
}

function InfoCard({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return <div className="flex flex-col rounded-2xl border border-line bg-white p-5 text-[13px] leading-relaxed text-ink-muted shadow-card dark:border-white/[.08] dark:bg-white/[.03] dark:text-denim-300 dark:shadow-none"><div className="mb-3 flex items-center gap-2.5 text-[14px] font-semibold text-ink dark:text-white"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-denim-900/[.05] text-ink-soft dark:bg-white/[.07] dark:text-denim-100">{icon}</span>{title}</div>{children}</div>;
}

function UsageSection({ usage, guest, plan }: { usage: UsageSummary | null; guest: boolean; plan: PlanId }) {
  if (!usage) return <div className="mb-10 h-40 animate-pulse rounded-2xl bg-denim-900/[.04] dark:bg-white/[.04]" aria-hidden />;
  const topVisits = usage.visits.reduce((m, v) => Math.max(m, v.count), 0);
  const rows: { label: string; used: number; limit: number; fmt: (n: number) => string; hint?: string }[] = [
    { label: 'Websites', used: usage.sites, limit: usage.sitesLimit, fmt: num },
    { label: 'Published websites', used: usage.published, limit: usage.publishedLimit, fmt: num, hint: guest ? 'Publishing is free — it just needs an account.' : undefined },
    { label: 'AI credits this month', used: usage.aiUsed, limit: usage.aiLimit, fmt: num, hint: 'When credits run out, AI pauses until next month — no extra charges.' },
    { label: 'Media storage', used: Math.round(usage.storageMB * 10) / 10, limit: usage.storageLimitMB, fmt: (n) => (n >= 1000 ? mbText(n) : `${n} MB`) },
  ];
  if (!guest) rows.push({ label: 'Monthly visits (busiest site)', used: topVisits, limit: usage.visitLimit, fmt: num, hint: 'A fair-use guide, not a hard cap. If a site regularly exceeds it we’ll email you before anything changes.' });
  return (
    <section aria-labelledby="usage-h" className="mb-12" data-testid="usage-meters">
      <div className="mb-5 flex items-end justify-between gap-3"><h2 id="usage-h" className="text-[18px] font-semibold tracking-[-.02em]">Usage</h2>{plan !== 'business' && !guest && rows.some((r) => r.limit > 0 && r.used / r.limit >= 0.9) && <span className="text-[12.5px] text-amber-700 dark:text-amber-300">You’re close to a limit — upgrading raises it.</span>}</div>
      <div className="grid gap-x-10 gap-y-7 rounded-2xl border border-line bg-white p-5 shadow-card sm:p-6 md:grid-cols-2 dark:border-white/[.08] dark:bg-white/[.03] dark:shadow-none">
        {rows.map((r) => {
          const pct = r.limit > 0 ? Math.min(100, Math.round((r.used / r.limit) * 100)) : r.used > 0 ? 100 : 0;
          return (
            <div key={r.label}>
              <div className="flex items-baseline justify-between gap-3 text-[13px]"><span className="font-medium text-ink-soft dark:text-denim-100">{r.label}</span><span className="t-num text-ink-muted dark:text-denim-300">{r.fmt(r.used)} / {r.limit > 0 ? r.fmt(r.limit) : r.limit === 0 ? 'account needed' : '∞'}</span></div>
              <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-denim-900/[.07] dark:bg-white/[.08]" role="progressbar" aria-label={r.label} aria-valuenow={r.used} aria-valuemin={0} aria-valuemax={r.limit || undefined}><div className={cn('h-full rounded-full transition-[width] duration-700 ease-out', pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-amber-500' : 'bg-kumquat-600 dark:bg-kumquat')} style={{ width: `${pct}%` }} /></div>
              {r.hint && <div className="mt-1.5 text-[11.5px] leading-snug text-ink-faint dark:text-denim-400">{r.hint}</div>}
            </div>
          );
        })}
      </div>
    </section>
  );
}

type Row = { label: string; get: (p: Plan) => ReactNode };
const feat = (p: Plan, re: RegExp) => p.features.some((f) => re.test(f));
const yes = <Check className="mx-auto h-4 w-4 text-emerald-600 dark:text-kumquat" strokeWidth={2.5} aria-label="Included" />;
const no = <Minus className="mx-auto h-4 w-4 text-ink-faint/60" aria-label="Not included" />;
const ROWS: { group: string; rows: Row[] }[] = [
  { group: 'Websites', rows: [
    { label: 'Websites', get: (p) => num(p.limits.sites) }, { label: 'Published websites', get: (p) => num(p.limits.publishedSites) }, { label: 'Pages per website', get: (p) => num(p.limits.pagesPerSite) },
    { label: 'Custom domains', get: (p) => (p.limits.customDomains ? num(p.limits.customDomains) : no) }, { label: 'Remove EWD branding', get: (p) => (p.removeBranding ? yes : no) }, { label: 'Custom CSS, JS & code', get: (p) => (p.customCode ? yes : no) },
  ] },
  { group: 'AI & storage', rows: [
    { label: 'AI credits per month', get: (p) => num(p.limits.aiCreditsPerMonth) }, { label: 'Media storage', get: (p) => mbText(p.limits.storageMB) }, { label: 'Version history', get: (p) => `${p.limits.versionHistoryDays} days` },
  ] },
  { group: 'Business tools', rows: [
    { label: 'Store products', get: (p) => (p.limits.products ? num(p.limits.products) : no) }, { label: 'Form submissions per month', get: (p) => num(p.limits.formSubmissionsPerMonth) },
    { label: 'Email campaigns & automations', get: (p) => (feat(p, /email campaigns/i) ? yes : no) }, { label: 'Collaborators (team roles)', get: (p) => (p.limits.collaborators ? collaboratorsText(p.limits.collaborators) : no) }, { label: 'Priority support', get: (p) => (feat(p, /priority support/i) ? yes : no) },
    { label: 'Monthly visits (fair-use guide)', get: (p) => num(p.limits.monthlyVisits) },
  ] },
];

function Comparison({ currentId }: { currentId: PlanId | null }) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-labelledby="cmp-h" className="mb-12">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center justify-between gap-3 rounded-xl py-1 text-left" data-testid="toggle-compare"><h2 id="cmp-h" className="text-[18px] font-semibold tracking-[-.02em]">Compare plans in detail</h2><ChevronDown className={cn('h-5 w-5 text-ink-faint transition-transform duration-300', open && 'rotate-180')} /></button>
      <div className={cn('grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none', open ? 'mt-5 grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')} aria-hidden={!open}>
        <div className="min-h-0 overflow-hidden" {...(!open ? { inert: true } : {})}>
          <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-card dark:border-white/[.08] dark:bg-white/[.03] dark:shadow-none" data-testid="compare-table">
            <table className="w-full min-w-[640px] border-collapse text-[13px]">
              <thead><tr className="border-b border-line dark:border-white/[.08]"><th className="sticky left-0 z-10 bg-white p-4 text-left font-normal text-ink-faint dark:bg-[#10130F]"><span className="sr-only">Feature</span></th>{PLAN_ORDER.map((id) => <th key={id} scope="col" className={cn('p-4 text-center', PLANS[id].featured && 'bg-kumquat/[.07]')}><div className="text-[14px] font-semibold">{PLANS[id].name}</div><div className="t-num text-[12px] font-normal text-ink-muted dark:text-denim-300">{PLANS[id].priceZAR ? `R${PLANS[id].priceZAR}/mo` : 'Free'}{currentId === id ? ' · yours' : ''}</div></th>)}</tr></thead>
              {ROWS.map((g) => (
                <tbody key={g.group}>
                  <tr><th colSpan={5} scope="colgroup" className="bg-denim-900/[.03] px-4 py-2 text-left text-[11px] font-medium uppercase tracking-[.08em] text-ink-faint dark:bg-white/[.03] dark:text-denim-400">{g.group}</th></tr>
                  {g.rows.map((r) => <tr key={r.label} className="border-t border-line dark:border-white/[.06]"><th scope="row" className="sticky left-0 z-10 bg-white p-3.5 pl-4 text-left font-normal text-ink-soft dark:bg-[#10130F] dark:text-denim-100">{r.label}</th>{PLAN_ORDER.map((id) => <td key={id} className={cn('t-num p-3.5 text-center text-ink dark:text-white', PLANS[id].featured && 'bg-kumquat/[.05]')}>{r.get(PLANS[id])}</td>)}</tr>)}
                </tbody>
              ))}
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

function ReviewModal({ id, current, term, welcome, provider, usage, busy, onClose, onConfirm, paid }: { id: PlanId; current: { name: string; limits: Plan['limits']; priceZAR: number }; term: BillingTerm; welcome: boolean; provider: Provider; usage: UsageSummary | null; busy: boolean; onClose: () => void; onConfirm: () => void; paid: boolean }) {
  const p = PLANS[id]; const a = checkoutAmounts(id, term, welcome); const demo = repo.mode === 'demo';
  const diffs: [string, string, string][] = [['Websites', num(current.limits.sites), num(p.limits.sites)], ['Premium websites', num(current.limits.premiumSites), num(p.limits.premiumSites)], ['AI credits / month', num(current.limits.aiCreditsPerMonth), num(p.limits.aiCreditsPerMonth)], ['Media storage', mbText(current.limits.storageMB), mbText(p.limits.storageMB)], ['Pages per site', num(current.limits.pagesPerSite), num(p.limits.pagesPerSite)], ['Collaborators', collaboratorsText(current.limits.collaborators), collaboratorsText(p.limits.collaborators)]];
  const over: string[] = [];
  if (usage) { if (usage.sites > p.limits.sites) over.push(`${usage.sites} websites (this plan includes ${p.limits.sites})`); if (usage.storageMB > p.limits.storageMB) over.push(`${mbText(Math.round(usage.storageMB))} of media (this plan includes ${mbText(p.limits.storageMB)})`); if (usage.published > p.limits.publishedSites) over.push(`${usage.published} published sites (this plan includes ${p.limits.publishedSites})`); }
  const down = PLAN_ORDER.indexOf(id) < PLAN_ORDER.indexOf(PLAN_ORDER.find((x) => PLANS[x].name === current.name) ?? 'free');
  return (
    <Modal open onClose={onClose} title={`${down ? 'Switch to' : 'Upgrade to'} ${p.name}`} footer={<><Button variant="secondary" onClick={onClose}>Not now</Button><Button onClick={onConfirm} loading={busy} data-testid="review-confirm">{demo ? `Switch to ${p.name} (demo)` : `Pay ${R(a.first)} with ${PROVIDER_NAME[provider]}`}<ArrowRight className="ml-1.5 h-4 w-4" /></Button></>}>
      <div data-testid="review-modal">
        <div className="rounded-xl bg-denim-900/[.04] p-4 dark:bg-white/[.05]">
          <div className="t-num space-y-1.5 text-[13.5px]">
            <div className="flex justify-between gap-3"><span className="text-ink-muted dark:text-denim-300">{p.name}, {termLength(term)}</span><span>{R(a.renew)}</span></div>
            {welcome && <div className="flex justify-between gap-3 text-emerald-700 dark:text-kumquat"><span>Welcome offer, 50% off</span><span>−{R(a.saved)}</span></div>}
            <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2 dark:border-white/[.08]"><span className="font-semibold">Total today</span><span className="text-[22px] font-semibold tracking-[-.02em]">{R(a.first)}</span></div>
          </div>
          <p className="mt-2 text-[12px] leading-snug text-ink-faint dark:text-denim-400">VAT included. {demo ? 'Demo mode — no payment is taken.' : `Renews automatically at ${R(a.renew)} every ${termLength(term)}${welcome ? ' (the welcome offer is for your first payment only)' : ''}. We email you 7 days before; turn auto-renew off any time.${isLongTerm(term) ? ' Your card is saved securely with PayFast for the renewal.' : ''}`}</p>
        </div>
        <table className="mt-4 w-full text-[13px]"><thead><tr className="text-left text-[11.5px] uppercase tracking-[.06em] text-ink-faint dark:text-denim-400"><th className="pb-2 font-medium">What changes</th><th className="pb-2 font-medium">{current.name}</th><th className="pb-2 font-medium">{p.name}</th></tr></thead><tbody>{diffs.map(([l, x, y]) => <tr key={l} className="border-t border-line dark:border-white/[.07]"><td className="py-2 text-ink-soft dark:text-denim-100">{l}</td><td className="t-num py-2 text-ink-muted dark:text-denim-300">{x}</td><td className={cn('t-num py-2 font-medium', x !== y ? 'text-ink dark:text-white' : 'text-ink-muted dark:text-denim-300')}>{y}</td></tr>)}</tbody></table>
        {over.length > 0 && <p className="mt-4 rounded-lg bg-amber-500/10 px-3 py-2.5 text-[12.5px] leading-snug text-amber-800 dark:text-amber-200" role="alert">You currently use {over.join(', ')}. You keep everything you have, but can't add more until you're within the plan's limits.</p>}
        {!demo && paid && <p className="mt-4 text-[12px] leading-snug text-ink-faint dark:text-denim-400">{provider === 'paystack' ? 'Your previous Paystack subscription is cancelled automatically when this one starts.' : `This starts a new ${PROVIDER_NAME[provider]} subscription. Turn auto-renew off on your current plan (or cancel it in ${PROVIDER_NAME[provider]}) so you're never billed twice.`}</p>}
      </div>
    </Modal>
  );
}

function WelcomeBanner({ state, onClaim }: { state: WelcomeState; onClaim: () => void }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const ms = Math.max(0, new Date(state.endsAt).getTime() - now);
  const pad = (n: number) => String(n).padStart(2, '0');
  const parts: [string, string][] = [[pad(Math.floor(ms / 3600e3)), 'hours'], [pad(Math.floor((ms % 3600e3) / 60e3)), 'min'], [pad(Math.floor((ms % 60e3) / 1e3)), 'sec']];
  if (ms <= 0) return null;
  return (
    <section aria-label="Welcome offer" className="relative mb-6 flex flex-wrap items-center gap-x-6 gap-y-4 overflow-hidden rounded-2xl bg-stealth px-5 py-4 text-white sm:px-6" data-testid="welcome-banner">
      <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-kumquat/25 blur-[70px]" />
      <div className="relative min-w-0 flex-1">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[.12em] text-kumquat"><Zap className="h-3.5 w-3.5" />{state.claimed ? 'Welcome offer claimed' : 'Welcome offer · new accounts'}</div>
        <div className="mt-1 text-[17px] font-semibold tracking-[-.01em]">{state.claimed ? 'Your 50% off is applied to your first payment' : '50% off your first payment'}</div>
        <p className="mt-0.5 text-[13px] text-white/60">Any plan, any length. Pay within {WELCOME_HOURS} hours of creating your account.</p>
      </div>
      <div className="relative flex gap-1.5" aria-label="Time left" data-testid="welcome-countdown">{parts.map(([v, l]) => <div key={l} className="min-w-[56px] rounded-xl border border-white/10 bg-white/[.06] px-2 py-1.5 text-center"><b className="block font-mono text-[20px] font-medium leading-tight">{v}</b><span className="text-[10.5px] text-white/50">{l}</span></div>)}</div>
      {!state.claimed && <Button onClick={onClaim} className="relative" data-testid="welcome-claim">Claim offer</Button>}
    </section>
  );
}

function PremiumSites() {
  const { user, refresh } = useSession();
  const { sites, reload } = useSites();
  const [pick, setPick] = useState<Site | null>(null);
  const [replace, setReplace] = useState<string>('');
  const [moveDomain, setMoveDomain] = useState(true);
  const [busy, setBusy] = useState(false);
  const u = user!;
  const slots = PLANS[u.plan].limits.premiumSites;
  const mine = (sites ?? []).filter((s) => s.ownerId === u.id);
  const premium = (u.premiumSites ?? []).filter((id) => mine.some((s) => s.id === id)).slice(0, slots);
  const losingId = premium.length >= slots ? (slots === 1 ? premium[0] : replace) : '';
  const losing = mine.find((s) => s.id === losingId);
  const open = (s: Site) => { setPick(s); setReplace(premium[0] ?? ''); setMoveDomain(true); };
  const confirm = async () => {
    if (!pick) return;
    setBusy(true);
    try {
      const r = await repo.setPremiumSite(pick.id, { replace: losingId || undefined, moveDomain: !!losing?.customDomain && moveDomain });
      await refresh(); await reload();
      toast.success(`${pick.name} is now premium${r.movedDomain ? `, with ${r.movedDomain}` : ''}.`);
      setPick(null);
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  if (!sites) return <div className="mb-12 h-40 animate-pulse rounded-2xl bg-denim-900/[.04] dark:bg-white/[.04]" aria-hidden />;
  return (
    <section aria-labelledby="prem-h" className="mb-12" data-testid="premium-sites">
      <div className="mb-5"><h2 id="prem-h" className="text-[18px] font-semibold tracking-[-.02em]">Premium websites</h2><p className="mt-1 text-[13.5px] text-ink-muted dark:text-denim-300">Your {PLANS[u.plan].name} plan goes on {slots === 1 ? 'one website' : `${slots} websites`} at a time: custom domain, no EWD banner and every {PLANS[u.plan].name} feature. Your other websites stay live on the free version. {mine.length} of {PLANS[u.plan].limits.sites} websites used.</p></div>
      <ul className="space-y-2.5">
        {mine.map((s) => { const on = premium.includes(s.id); return (
          <li key={s.id} className={cn('flex flex-wrap items-center gap-4 rounded-2xl border bg-white px-4 py-3.5 dark:bg-white/[.03]', on ? 'border-denim-900 dark:border-kumquat/60' : 'border-line dark:border-white/[.08]')} data-premium={on}>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2"><b className="text-[14.5px] font-semibold">{s.name}</b>{on ? <span className="inline-flex items-center gap-1 rounded-full bg-kumquat px-2 py-0.5 text-[11px] font-semibold text-stealth"><Crown className="h-3 w-3" />Premium</span> : <span className="rounded-full bg-denim-900/[.05] px-2 py-0.5 text-[11px] font-medium text-ink-muted dark:bg-white/[.07] dark:text-denim-300">Free version</span>}{s.status !== 'published' && <span className="text-[11.5px] text-ink-faint">Draft</span>}</div>
              <div className="mt-0.5 truncate font-mono text-[12px] text-ink-muted dark:text-denim-300">{siteHost(s)}</div>
            </div>
            {on ? <span className="text-[12.5px] font-medium text-emerald-700 dark:text-kumquat">{sitePlan(u, s.id) === u.plan ? 'Premium' : ''}</span> : <Button size="sm" variant="secondary" icon={<Repeat className="h-4 w-4" />} onClick={() => open(s)} data-testid={`make-premium-${s.id}`}>{premium.length < slots ? 'Make premium' : 'Move premium here'}</Button>}
          </li>
        ); })}
      </ul>
      {pick && (
        <Modal open onClose={() => setPick(null)} title={`Make ${pick.name} premium?`} footer={<><Button variant="secondary" onClick={() => setPick(null)}>Cancel</Button><Button onClick={confirm} loading={busy} disabled={premium.length >= slots && !losingId} data-testid="premium-confirm">{losing ? 'Move premium' : 'Make premium'}</Button></>}>
          <div className="space-y-4 text-[13.5px] leading-relaxed text-ink-soft dark:text-denim-100">
            {premium.length >= slots && slots > 1 && (
              <div><div className="mb-1.5 text-[12.5px] font-medium text-ink-muted dark:text-denim-300">Which website gives up premium?</div><div className="space-y-1.5">{premium.map((id) => { const s = mine.find((x) => x.id === id)!; return <label key={id} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-line px-3 py-2 dark:border-white/10"><input type="radio" name="replace" checked={replace === id} onChange={() => setReplace(id)} />{s.name}</label>; })}</div></div>
            )}
            <div className="grid gap-2.5 sm:grid-cols-2">
              {losing && <div className="rounded-xl bg-denim-900/[.04] p-3.5 dark:bg-white/[.05]"><div className="text-[11px] font-semibold uppercase tracking-[.06em] text-ink-faint">Becomes free</div><b className="mt-1 block">{losing.name}</b><p className="mt-1 text-[12.5px] text-ink-muted dark:text-denim-300">Shows the EWD banner and paid features switch off straight away.{losing.customDomain ? ` ${losing.customDomain.domain} ${moveDomain && !pick.customDomain ? 'moves to ' + pick.name : 'is disconnected'}.` : ''}</p></div>}
              <div className={cn('rounded-xl bg-kumquat/10 p-3.5', !losing && 'sm:col-span-2')}><div className="text-[11px] font-semibold uppercase tracking-[.06em] text-ink-faint">Becomes premium</div><b className="mt-1 block">{pick.name}</b><p className="mt-1 text-[12.5px] text-ink-muted dark:text-denim-300">Banner removed and {PLANS[u.plan].name} features on.{pick.status === 'published' ? ' It is published again so the change shows now, including any edits you haven’t published yet.' : ''}</p></div>
            </div>
            {losing?.customDomain && !pick.customDomain && <label className="flex cursor-pointer items-center gap-2.5"><input type="checkbox" checked={moveDomain} onChange={(e) => setMoveDomain(e.target.checked)} data-testid="premium-move-domain" />Also move {losing.customDomain.domain} to {pick.name}</label>}
            <p className="text-[12.5px] text-ink-faint">Nothing is deleted. You can move premium again any time.</p>
          </div>
        </Modal>
      )}
    </section>
  );
}

function CancelModal({ provider, busy, message, onClose, onPortal, onDemoDowngrade }: { provider: Provider | null; busy: boolean; message: string; onClose: () => void; onPortal: () => void; onDemoDowngrade: () => void }) {
  const demo = repo.mode === 'demo'; const name = provider ? PROVIDER_NAME[provider] : 'your payment provider';
  return (
    <Modal open onClose={onClose} title="Cancel your subscription" footer={<><Button variant="secondary" onClick={onClose}>Keep my plan</Button>{demo ? <Button variant="danger" onClick={onDemoDowngrade} loading={busy} data-testid="cancel-confirm">Downgrade to Free (demo)</Button> : <Button variant="danger" onClick={onPortal} loading={busy} data-testid="cancel-confirm">Continue to {name}</Button>}</>}>
      <div className="space-y-3 text-[13.5px] leading-relaxed text-ink-soft dark:text-denim-100" data-testid="cancel-modal">
        <p>Subscriptions are managed by {demo ? 'your payment provider' : name}, so cancelling happens there. {demo ? 'In demo mode the change is instant and nothing is charged.' : 'Use the button below, or the link in your latest receipt email.'}</p>
        <ul className="space-y-1.5 text-ink-muted dark:text-denim-300"><li className="flex gap-2"><Check className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-kumquat" />Future payments stop and you move to the Free plan.</li><li className="flex gap-2"><Check className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-kumquat" />Your websites, media and data stay on your account.</li><li className="flex gap-2"><Check className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-kumquat" />Anything above the Free plan’s limits pauses until you’re within them. You can upgrade again any time.</li></ul>
        {message && <p className="rounded-lg bg-denim-900/[.05] px-3 py-2.5 text-[13px] dark:bg-white/[.06]" role="status">{message}</p>}
      </div>
    </Modal>
  );
}

function Policies({ provider }: { provider: Provider }) {
  const items: [string, ReactNode][] = [
    ['When am I charged?', <>When you choose a paid plan and confirm payment on {PROVIDER_NAME[provider]}’s secure page. You can pay monthly, or for 1, 2 or 3 years up front. Every plan renews automatically at the end of its term at the same price; we email you 7 days before and you can turn auto-renew off any time. New accounts get 50% off their first payment if they pay within {WELCOME_HOURS} hours.</>],
    ['How do premium websites work?', <>You can build several websites (10 on Starter, 15 on Pro, 25 on Business). Your plan goes on one of them at a time (two on Business): custom domain, no EWD banner and the plan’s features. The others stay live on their free EWD address. Move premium between websites from this page whenever you like.</>],
    ['What happens if I reach a limit?', <>The feature pauses instead of billing you. AI credits reset monthly and never roll into extra charges; storage, websites and domains are capped by your plan. Visit numbers are a fair-use guide — we’d email you before anything changed.</>],
    ['Are there extra or hidden charges?', <>No. Prices are in South African rand and include VAT where applicable. There are no setup fees or overage fees. A custom domain is a separate yearly service from your registrar.</>],
    ['How do upgrades, downgrades and cancellation work?', <>Upgrade or switch on this page. Cancelling is done with your payment provider (use Manage billing or the link in your receipt email) and moves you to Free. {PROVIDER_NAME[provider]} supports cards and local payment methods such as Instant EFT where enabled.</>],
    ['Need help with billing?', <>Visit the <Link href="/help" className="font-medium underline underline-offset-2">Help centre</Link> or email us from there and include the email you signed up with.</>],
  ];
  return (
    <section aria-labelledby="pol-h" className="mb-6">
      <h2 id="pol-h" className="mb-4 flex items-center gap-2 text-[18px] font-semibold tracking-[-.02em]"><Sparkles className="h-4 w-4 text-kumquat-700 dark:text-kumquat" />Limits, renewals &amp; charges</h2>
      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white dark:divide-white/[.07] dark:border-white/[.08] dark:bg-white/[.03]">
        {items.map(([q, a]) => <details key={q} className="group"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-[14px] font-medium [&::-webkit-details-marker]:hidden">{q}<ChevronDown className="h-4 w-4 shrink-0 text-ink-faint transition-transform duration-300 group-open:rotate-180" /></summary><div className="px-5 pb-4 text-[13.5px] leading-relaxed text-ink-muted dark:text-denim-300">{a}</div></details>)}
      </div>
    </section>
  );
}
