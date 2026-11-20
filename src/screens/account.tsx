'use client';
import { Check, CreditCard, Globe, Inbox, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ANNUAL_MONTHS_CHARGED, PLANS, PLAN_ORDER, limitsFor, planPrice, type BillingInterval } from '@/core/plans';
import type { FormSubmission, PlanId, Site, UsageSummary } from '@/core/types';
import { ROLE_PERMS, type TeamMember } from '@/core/biz/types';
import { repo } from '@/data';
import { env } from '@/lib/env';
import { Link, useNav } from '@/lib/nav';
import { MediaGrid } from '@/editor/MediaPicker';
import { RequireAuth, useSession } from '@/ui/brand';
import { openSignup } from '@/ui/guest';
import { Badge, Button, Card, Empty, Input, Label, PageHeader, SectionLabel, Segmented, Select, Spinner, cn, confirmDialog, toast } from '@/ui/kit';
import { DashboardLayout } from './dashboard-layout';
import { DomainCard, SubmissionTable, siteHost, useSites } from './dashboard';

export function FormsScreen() {
  return <RequireAuth><FormsInner /></RequireAuth>;
}

function FormsInner() {
  const { sites } = useSites();
  const [subs, setSubs] = useState<FormSubmission[] | null>(null);
  const [filter, setFilter] = useState('all');
  useEffect(() => { repo.listSubmissions().then(setSubs).catch((e) => { toast.error(e.message); setSubs([]); }); }, []);
  const shown = (subs ?? []).filter((s) => filter === 'all' || s.siteId === filter);
  const exportCsv = () => {
    const keys = Array.from(new Set(shown.flatMap((s) => Object.keys(s.data))));
    const rows = [['Date', 'Site', 'Form', ...keys], ...shown.map((s) => [s.createdAt, sites?.find((x) => x.id === s.siteId)?.name ?? '', s.form, ...keys.map((k) => s.data[k] ?? '')])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    navigator.clipboard?.writeText(csv).then(() => toast.success('CSV copied to clipboard — paste into Excel or Google Sheets')).catch(() => toast.error('Copy failed'));
  };
  return (
    <DashboardLayout title="Form inbox" accountOnly={{ title: 'Form submissions arrive once your site is live', body: 'Create a free account and publish your site to start receiving enquiries here.' }} actions={shown.length > 0 && <Button size="sm" variant="secondary" onClick={exportCsv}>Copy as CSV</Button>}>
      <PageHeader title="Form inbox" description="Every enquiry submitted through your published websites, newest first." />
      <div className="mb-5 flex flex-wrap gap-1.5">
        {[{ id: 'all', name: 'All sites' }, ...(sites ?? [])].map((s) => <button key={s.id} onClick={() => setFilter(s.id)} aria-pressed={filter === s.id} className={cn('h-8 rounded-lg border px-3 text-[13px] font-medium transition-colors', filter === s.id ? 'border-denim-900 bg-denim-900 text-white dark:border-salt dark:bg-salt dark:text-denim-950' : 'border-line bg-white text-ink-soft hover:border-line-strong hover:text-ink dark:border-line-dark dark:bg-white/[.03] dark:text-denim-100')}>{s.name}</button>)}
      </div>
      {subs === null ? <Spinner /> : shown.length === 0 ? <Empty icon={<Inbox className="h-5 w-5" />} title="No submissions yet" body="When visitors fill in a contact form on a published site, their messages land here." /> : <Card className="px-5 pb-2"><SubmissionTable subs={shown} sites={sites ?? []} /></Card>}
    </DashboardLayout>
  );
}

export function MediaScreen() {
  return <DashboardLayout title="Media"><PageHeader title="Media library" description="Images, video and files used across your websites. Upload once, use anywhere." /><Card className="p-6"><MediaGrid accept="any" /></Card></DashboardLayout>;
}

export function DomainsScreen() {
  return <RequireAuth><DomainsInner /></RequireAuth>;
}

function DomainsInner() {
  const { sites, reload } = useSites();
  const [override, setOverride] = useState<Record<string, Site>>({});
  return (
    <DashboardLayout title="Domains" accountOnly={{ title: 'Publish and connect domains with a free account', body: `Free accounts publish to yourname.${env.rootDomain} with HTTPS. Custom domains are available on paid plans.` }}>
      <PageHeader title="Domains" description={<>Every site gets a free <span className="font-mono text-[13px] text-ink dark:text-white">.{env.rootDomain}</span> address. Connect your own domain on Starter and above — SSL is issued automatically.</>} />
      {sites === null ? <Spinner /> : sites.length === 0 ? <Empty icon={<Globe className="h-5 w-5" />} title="No sites yet" body="Create a site first, then connect a domain." /> : sites.map((s0) => {
        const s = override[s0.id] ?? s0;
        return (
          <div key={s.id} className="mb-10">
            <div className="flex flex-wrap items-center gap-2.5"><h3 className="t-heading text-ink dark:text-white">{s.name}</h3><Badge tone={s.status === 'published' ? 'success' : 'neutral'} dot>{s.status === 'published' ? 'Live' : 'Draft'}</Badge><span className="font-mono text-[12px] text-ink-muted dark:text-denim-300">{siteHost(s)}</span></div>
            <DomainCard site={s} onChange={(n) => { setOverride((o) => ({ ...o, [n.id]: n })); reload(); }} />
          </div>
        );
      })}
    </DashboardLayout>
  );
}

function Meter({ label, used, limit, unit = '', hint }: { label: string; used: number; limit: number; unit?: string; hint?: string }) {
  const pct = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : used > 0 ? 100 : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between text-[13px]"><span className="font-medium text-ink-soft dark:text-denim-100">{label}</span><span className="t-num text-ink-muted dark:text-denim-300">{used.toLocaleString()}{unit} / {limit > 0 ? `${limit.toLocaleString()}${unit}` : limit === 0 ? 'account needed' : '∞'}</span></div>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-salt-200 dark:bg-white/10"><div className={cn('h-full rounded-full transition-all', pct >= 90 ? 'bg-red-500' : pct >= 70 ? 'bg-kumquat' : 'bg-denim-600 dark:bg-denim-200')} style={{ width: `${pct}%` }} /></div>
      {hint && <div className="mt-1 text-xs text-ink-faint">{hint}</div>}
    </div>
  );
}

function UsageMeters() {
  const user = useSession((s) => s.user);
  const [u, setU] = useState<UsageSummary | null>(null);
  useEffect(() => { repo.getUsage().then(setU).catch(() => {}); }, [user?.plan, user?.aiCreditsUsed, user?.isGuest]);
  if (!u) return null;
  const topVisits = u.visits.reduce((m, v) => Math.max(m, v.count), 0);
  return (
    <Card className="mb-8 p-6" data-testid="usage-meters">
      <div className="mb-5 flex items-center justify-between"><h3 className="t-heading text-ink dark:text-white">Usage & fair-use limits</h3>{user?.isGuest && <Badge tone="warning">Guest</Badge>}</div>
      <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
        <Meter label="Websites" used={u.sites} limit={u.sitesLimit} />
        <Meter label="Published websites" used={u.published} limit={u.publishedLimit} hint={user?.isGuest ? 'Publishing is free — it just needs an account.' : undefined} />
        <Meter label="AI credits this month" used={u.aiUsed} limit={u.aiLimit} hint="When credits run out, AI pauses until next month — no extra charges." />
        <Meter label="Media storage" used={Math.round(u.storageMB * 10) / 10} limit={u.storageLimitMB} unit=" MB" />
        {!user?.isGuest && <Meter label="Monthly visits (busiest site)" used={topVisits} limit={u.visitLimit} hint="A fair-use guide, not a hard cap. If a site regularly exceeds it we’ll email you before anything changes." />}
      </div>
    </Card>
  );
}

export function BillingScreen() {
  return <DashboardLayout title="Plan & billing"><Billing /></DashboardLayout>;
}

function Billing() {
  const { user, refresh } = useSession();
  const [provider, setProvider] = useState<'payfast' | 'paystack' | 'stripe'>(env.billingProvider);
  const [interval, setBillingInterval] = useState<BillingInterval>('year');
  const [busy, setBusy] = useState<PlanId | null>(null);
  const current = user!.isGuest ? { ...PLANS.free, name: 'Guest', priceZAR: 0, limits: limitsFor(user) } : PLANS[user!.plan];
  const choose = async (plan: PlanId) => {
    if (user!.isGuest) return openSignup({ reason: 'feature', message: plan === 'free' ? 'Create your free account to save and publish.' : `Create your free account first, then upgrade to ${PLANS[plan].name}. Your project comes with you.`, then: plan === 'free' ? undefined : () => choose(plan) });
    setBusy(plan);
    try {
      const r = await repo.startCheckout(plan, provider, interval);
      if (r.upgraded) { await refresh(); toast.success(`You're now on ${PLANS[plan].name}. ${repo.mode === 'demo' ? '(Demo — no payment taken)' : ''}`); }
      else if (r.redirectUrl) window.location.href = r.redirectUrl;
      else if (r.form) {
        const f = document.createElement('form');
        f.method = 'POST'; f.action = r.form.action;
        Object.entries(r.form.fields).forEach(([k, v]) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i); });
        document.body.appendChild(f); f.submit();
      }
    } catch (e: any) { toast.error(e.message); } finally { setBusy(null); }
  };
  return (
    <>
      <PageHeader title="Plan & billing" description="Your plan, usage and payment method. Upgrade, downgrade or cancel at any time." actions={user!.plan !== 'free' && <Button variant="secondary" onClick={async () => { const r = await repo.openBillingPortal(); if (r.redirectUrl) window.location.href = r.redirectUrl; else if (r.message) toast(r.message); }} icon={<CreditCard className="h-4 w-4" />}>Manage billing</Button>} />
      <div className="mb-8 grid overflow-hidden rounded-2xl border border-line bg-white dark:border-line-dark dark:bg-denim-900 sm:grid-cols-3">
        <div className="p-5"><div className="text-xs font-medium text-ink-muted dark:text-denim-300">Current plan</div><div className="mt-2 flex items-baseline gap-2"><span className="text-[22px] font-semibold tracking-[-.02em] text-ink dark:text-white">{current.name}</span><span className="t-num text-[13px] text-ink-faint">R{current.priceZAR}/month</span></div></div>
        <div className="border-t border-line p-5 dark:border-line-dark sm:border-l sm:border-t-0"><div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted dark:text-denim-300"><Sparkles className="h-3.5 w-3.5 text-kumquat" />AI credits</div><div className="t-num mt-2 text-[22px] font-semibold tracking-[-.02em] text-ink dark:text-white">{user!.aiCreditsUsed}<span className="text-[13px] font-normal text-ink-faint"> / {current.limits.aiCreditsPerMonth} used</span></div></div>
        <div className="border-t border-line p-5 dark:border-line-dark sm:border-l sm:border-t-0"><div className="text-xs font-medium text-ink-muted dark:text-denim-300">Credits reset</div><div className="t-num mt-2 text-[22px] font-semibold tracking-[-.02em] text-ink dark:text-white">{new Date(new Date(user!.aiCreditsPeriodStart).getTime() + 30 * 864e5).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</div></div>
      </div>
      <UsageMeters />
      <div className="mb-4 mt-12 flex flex-wrap items-center justify-between gap-3">
        <SectionLabel className="!mb-0">Change plan</SectionLabel>
        <div className="flex flex-wrap items-center gap-2.5 text-[13px]">
          <Segmented size="sm" label="Billing period" value={interval} onChange={setBillingInterval} options={[{ value: 'month', label: 'Monthly' }, { value: 'year', label: 'Annual · 2 months free' }]} />
          {env.stripeEnabled && <><span className="text-ink-muted dark:text-denim-300">Pay with</span>
          <Segmented size="sm" label="Payment provider" value={provider} onChange={setProvider} options={[{ value: env.billingProvider, label: env.billingProvider === 'paystack' ? 'Paystack · ZAR' : 'PayFast · ZAR' }, { value: 'stripe', label: 'Card · Stripe' }]} /></>}
        </div>
      </div>
      <div className="grid overflow-hidden rounded-2xl border border-line bg-white dark:border-line-dark dark:bg-denim-900 md:grid-cols-2 xl:grid-cols-4">
        {PLAN_ORDER.map((id) => {
          const p = PLANS[id];
          const isCurrent = !user!.isGuest && id === user!.plan;
          return (
            <div key={id} className={cn('relative flex flex-col border-line p-5 dark:border-line-dark [&:not(:first-child)]:border-t md:[&:nth-child(2)]:border-l md:[&:nth-child(2)]:border-t-0 md:[&:nth-child(4)]:border-l xl:[&:nth-child(3)]:border-l xl:[&:nth-child(n)]:border-t-0', p.featured && 'bg-salt-50 dark:bg-white/[.03]')}>
              {p.featured && <span className="absolute inset-x-0 top-0 h-0.5 bg-kumquat" />}
              <div className="flex items-center justify-between gap-2"><h4 className="text-[15px] font-semibold">{p.name}</h4>{isCurrent ? <Badge tone="success" dot>Current</Badge> : p.featured ? <Badge tone="accent">Popular</Badge> : null}</div>
              <div className="t-num mt-3 text-[28px] font-semibold tracking-[-.02em]">R{interval === 'year' && p.priceZAR > 0 ? Math.round((p.priceZAR * ANNUAL_MONTHS_CHARGED) / 12) : p.priceZAR}<span className="text-sm font-normal text-ink-faint">/mo</span></div>
              <p className="t-num h-4 text-xs text-ink-faint">{p.priceZAR === 0 ? 'Free forever' : interval === 'year' ? `R${planPrice(id, 'year').toLocaleString('en-ZA')} billed yearly` : 'Billed monthly'}</p>
              <ul className="my-5 flex-1 space-y-2 text-[13px] text-ink-soft dark:text-denim-100">{p.features.map((f) => <li key={f} className="flex gap-2"><Check className="mt-[3px] h-3.5 w-3.5 shrink-0 text-ink dark:text-white" strokeWidth={2.5} />{f}</li>)}</ul>
              <Button variant={isCurrent ? 'secondary' : p.featured ? 'primary' : 'secondary'} disabled={isCurrent} loading={busy === id} onClick={() => choose(id)}>{isCurrent ? 'Your plan' : user!.isGuest ? (id === 'free' ? 'Create free account' : `Choose ${p.name}`) : PLAN_ORDER.indexOf(id) > PLAN_ORDER.indexOf(user!.plan) ? `Upgrade to ${p.name}` : `Switch to ${p.name}`}</Button>
            </div>
          );
        })}
      </div>
      <p className="mt-5 max-w-3xl text-xs leading-relaxed text-ink-faint">You are never charged automatically: paid plans start only when you choose one and confirm payment, and going over a fair-use limit pauses that feature instead of billing you. Prices include VAT where applicable. PayFast supports card, Instant EFT, SnapScan and more. {repo.mode === 'demo' && 'Demo mode switches plans instantly without payment.'}</p>
    </>
  );
}

export function AccountScreen() {
  return <DashboardLayout title="Account" accountOnly={{ title: 'You’re building as a guest', body: 'Create a free account to manage your profile, password and data.' }}><Account /></DashboardLayout>;
}

function SettingsRow({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-line py-8 first-of-type:border-t-0 first-of-type:pt-0 dark:border-line-dark md:grid-cols-[260px_1fr] md:gap-10">
      <div><h2 className="t-heading text-[15px] text-ink dark:text-white">{title}</h2><p className="mt-1 text-[13px] leading-relaxed text-ink-muted dark:text-denim-300">{body}</p></div>
      <div className="max-w-2xl">{children}</div>
    </section>
  );
}

function Account() {
  const { user, set } = useSession();
  const nav = useNav();
  const [name, setName] = useState(user!.fullName);
  const [busy, setBusy] = useState(false);
  return (
    <>
      <PageHeader title="Settings" description="Your profile, sign-in and account data." />
      <SettingsRow title="Profile" body="Your name appears on invoices, team invitations and receipts.">
      <Card className="p-6">
        <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); setBusy(true); try { set(await repo.updateProfile({ fullName: name })); toast.success('Profile updated'); } catch (x: any) { toast.error(x.message); } finally { setBusy(false); } }}>
          <div><Label>Full name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><Label>Email</Label><Input value={user!.email} disabled /></div>
          <div className="flex justify-end border-t border-line pt-4 dark:border-line-dark"><Button type="submit" loading={busy}>Save changes</Button></div>
        </form>
      </Card>
      </SettingsRow>
      <SettingsRow title="Password" body="We’ll email you a secure link to set a new password.">
      <Card className="flex items-center justify-between gap-4 p-6">
        <div className="text-[13.5px] text-ink-muted dark:text-denim-300">Signed in as <span className="font-medium text-ink dark:text-white">{user!.email}</span></div>
        <Button variant="secondary" onClick={async () => { await repo.resetPassword(user!.email); toast.success('Reset link sent to ' + user!.email); }}>Send reset link</Button>
      </Card>
      </SettingsRow>
      <SettingsRow title="Danger zone" body="Permanently delete your account, all websites, media and form data. This cannot be undone.">
      <Card className="flex items-center justify-between gap-4 border-red-200 p-6 dark:border-red-500/25">
        <div className="text-[13.5px] text-ink-muted dark:text-denim-300">All websites go offline immediately.</div>
        <Button variant="danger" onClick={async () => { if (await confirmDialog({ title: 'Delete your account?', body: 'All your sites go offline immediately and everything is permanently deleted.', confirmLabel: 'Delete my account', danger: true })) { await repo.deleteAccount(); set(null); nav.navigate('/'); } }}>Delete account</Button>
      </Card>
      </SettingsRow>
    </>
  );
}

export function TeamScreen() {
  return <DashboardLayout title="Team" accountOnly={{ title: 'Invite your team with a free account', body: 'Team members, roles and permissions are tied to an account. Create one — your project comes with you.' }}><Team /></DashboardLayout>;
}

function Team() {
  const { user } = useSession();
  const [items, setItems] = useState<TeamMember[] | null>(null);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamMember['role']>('editor');
  const load = () => repo.listTeam().then(setItems).catch((e) => { toast.error(e.message); setItems([]); });
  useEffect(() => { load(); }, []);
  const ROLES: [TeamMember['role'], string][] = [['admin', 'Admin — everything incl. billing & team'], ['editor', 'Editor — sites, store, bookings, CRM, marketing'], ['staff', 'Staff — bookings, orders & customers'], ['viewer', 'Viewer — read-only']];
  return (
    <>
      <PageHeader title="Team" description="Give colleagues access to your websites with role-based permissions." />
      <Card className="mb-6 p-6">
        <h3 className="t-heading text-ink dark:text-white">Invite a team member</h3>
        <p className="mt-1 text-sm text-ink-muted">They get access to all websites on your account with the permissions of their role. Invitations activate when they sign up or sign in with this email.</p>
        <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={async (e) => { e.preventDefault(); try { await repo.inviteTeam(email, role); setEmail(''); toast.success(repo.mode === 'demo' ? 'Invitation recorded (demo mode does not send email)' : 'Invitation created — ask them to sign up with this email'); load(); } catch (x: any) { toast.error(x.message); } }}>
          <Input type="email" required placeholder="colleague@business.co.za" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Select className="sm:w-64" value={role} onChange={(e) => setRole(e.target.value as TeamMember['role'])}>{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
          <Button type="submit">Invite</Button>
        </form>
      </Card>
      <Card className="divide-y divide-line dark:divide-line-dark">
        <div className="flex items-center gap-3 p-4"><div className="flex h-9 w-9 items-center justify-center rounded-full bg-denim text-sm font-semibold text-white">{(user!.fullName || user!.email)[0]?.toUpperCase()}</div><div className="flex-1"><b className="text-sm">{user!.fullName || user!.email}</b><div className="text-xs text-ink-faint">{user!.email}</div></div><Badge tone="navy">Owner</Badge></div>
        {items === null ? <div className="p-6"><Spinner /></div> : items.map((t) => (
          <div key={t.id} className="flex flex-wrap items-center gap-3 p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-salt text-sm font-semibold dark:bg-denim-800">{t.email[0].toUpperCase()}</div>
            <div className="min-w-0 flex-1"><b className="text-sm">{t.email}</b><div className="text-xs text-ink-faint">{t.status === 'invited' ? 'Invitation pending' : 'Active'}</div></div>
            <Select className="h-9 w-36" value={t.role} onChange={async (e) => { await repo.updateTeam(t.id, e.target.value as TeamMember['role']); load(); }}>{ROLES.map(([k]) => <option key={k} value={k}>{k}</option>)}</Select>
            <Button size="sm" variant="ghost" className="!text-red-600" onClick={async () => { if (await confirmDialog({ title: `Remove ${t.email}?`, body: 'They lose access immediately.', confirmLabel: 'Remove', danger: true })) { await repo.removeTeam(t.id); load(); } }}>Remove</Button>
          </div>
        ))}
      </Card>
      <Card className="mt-6 overflow-x-auto p-6">
        <h3 className="t-heading mb-3 text-ink dark:text-white">Permissions</h3>
        <table className="w-full text-sm"><thead className="text-left text-xs uppercase text-ink-faint"><tr><th className="py-2">Area</th>{ROLES.map(([k]) => <th key={k} className="capitalize">{k}</th>)}</tr></thead>
          <tbody>{[['sites', 'Edit websites'], ['store', 'Store & orders'], ['bookings', 'Bookings'], ['crm', 'Customers & CRM'], ['marketing', 'Marketing'], ['billing', 'Billing'], ['team', 'Team']].map(([k, l]) => <tr key={k} className="border-t border-line dark:border-line-dark"><td className="py-2">{l}</td>{ROLES.map(([r]) => <td key={r}>{ROLE_PERMS[r].includes(k) ? <Check className="h-4 w-4 text-emerald-600" /> : r === 'viewer' && k !== 'billing' && k !== 'team' ? <span className="text-xs text-ink-faint">view</span> : '—'}</td>)}</tr>)}</tbody></table>
        <p className="mt-3 text-xs text-ink-faint">Enforced in the database with row-level security (see migration 0002).</p>
      </Card>
    </>
  );
}
