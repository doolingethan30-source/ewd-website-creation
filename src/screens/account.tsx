'use client';
import { Check, Globe, Inbox } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import type { FormSubmission, PlanId, Site, UsageSummary } from '@/core/types';
import { ROLE_PERMS, type TeamMember } from '@/core/biz/types';
import type { DomainOrder } from '@/core/domain-shop';
import { repo } from '@/data';
import { env } from '@/lib/env';
import { PLANS, PLAN_ORDER, UNLIMITED_COLLABORATORS, collaboratorsText } from '@/core/plans';
import { Link, useNav } from '@/lib/nav';
import { RequireAuth, useSession } from '@/ui/brand';
import { Badge, Button, Card, Empty, Input, Label, PageHeader, Select, Spinner, cn, confirmDialog, toast } from '@/ui/kit';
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

export { MediaScreen } from './media';

export function DomainsScreen() {
  return <RequireAuth><DomainsInner /></RequireAuth>;
}

function DomainsInner() {
  const { sites, reload } = useSites();
  const [override, setOverride] = useState<Record<string, Site>>({});
  return (
    <DashboardLayout title="Domains" accountOnly={{ title: 'Publish and connect domains with a free account', body: `Free accounts publish to yourname.${env.rootDomain} with HTTPS. Custom domains are available on paid plans.` }}>
      <PageHeader title="Domains" description={<>Every site gets a free <span className="font-mono text-[13px] text-ink dark:text-white">.{env.rootDomain}</span> address. Buy a .co.za here or connect one you own, on Starter and above. SSL is set up automatically.</>} />
      <ReturnNotice />
      <OwnedDomains sites={sites ?? []} />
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

/** Back from PayFast after buying a domain (or cancelling). */
function ReturnNotice() {
  const [msg, setMsg] = useState<{ tone: 'ok' | 'off'; text: string } | null>(null);
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const bought = p.get('bought');
    if (bought) setMsg({ tone: 'ok', text: `Payment received. We’re registering ${bought} and connecting it to your website. You’ll get an email when it’s registered; it usually goes live within 30 minutes.` });
    else if (p.get('status') === 'cancelled') setMsg({ tone: 'off', text: 'Payment cancelled. You haven’t been charged, and you can buy the domain any time.' });
  }, []);
  if (!msg) return null;
  return <div role="status" className={cn('mb-8 rounded-xl border px-4 py-3 text-[14px]', msg.tone === 'ok' ? 'border-emerald-600/20 bg-emerald-600/[.05] text-emerald-900' : 'border-line bg-white/70 text-ink-soft')}>{msg.text}</div>;
}

/** Domains bought in EWD: when they renew, and the auto-renew switch. */
function OwnedDomains({ sites }: { sites: Site[] }) {
  const [orders, setOrders] = useState<DomainOrder[] | null>(null);
  useEffect(() => { repo.listDomainOrders().then(setOrders).catch(() => setOrders([])); }, []);
  if (!orders?.length) return null;
  const label: Record<DomainOrder['status'], string> = { awaiting_payment: 'Awaiting payment', paid: 'Registering', registering: 'Registering', registered: 'Registered', failed: 'Problem: we’re on it', renewal_failed: 'Renewal payment failed', expired: 'Expired', cancelled: 'Cancelled' };
  const toggle = async (o: DomainOrder, on: boolean) => {
    try { await repo.setDomainAutoRenew(o.id, on); setOrders((l) => l!.map((x) => (x.id === o.id ? { ...x, autoRenew: on } : x))); toast(on ? `${o.domain} renews automatically` : `${o.domain} won’t renew. It stays yours until it expires.`); }
    catch (e: any) { toast.error(e.message); }
  };
  return (
    <section className="mb-12" aria-label="Your domains" data-testid="owned-domains">
      <h2 className="mb-3 text-[16px] font-semibold tracking-[-.01em]">Domains you bought in EWD</h2>
      <div className="lg-card divide-y divide-black/[.05] overflow-hidden rounded-2xl">
        {orders.map((o) => (
          <div key={o.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[15px] font-medium">{o.domain}</div>
              <div className="text-[13px] text-ink-muted">{label[o.status]}{o.siteId && sites.find((x) => x.id === o.siteId) ? `, on ${sites.find((x) => x.id === o.siteId)!.name}` : ''}{o.expiresAt && ['registered', 'renewal_failed'].includes(o.status) ? `. ${o.autoRenew ? 'Renews' : 'Expires'} ${new Date(o.expiresAt).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}</div>
            </div>
            {['registered', 'renewal_failed'].includes(o.status) && (
              <label className="flex items-center gap-2.5 text-[13px] text-ink-muted">Auto-renew R{o.renewAmount}/year<button type="button" role="switch" aria-checked={o.autoRenew} aria-label={`Auto-renew ${o.domain}`} disabled={!o.hasCard && !o.autoRenew} onClick={() => toggle(o, !o.autoRenew)} className={cn('relative inline-flex h-[18px] w-8 shrink-0 items-center rounded-full transition-colors disabled:opacity-40', o.autoRenew ? 'bg-ink' : 'bg-salt-300')}><span className={cn('inline-block h-3.5 w-3.5 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.25)] transition-transform', o.autoRenew ? 'translate-x-[16px]' : 'translate-x-0.5')} /></button></label>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export { BillingScreen } from './billing';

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
  const nav = useNav();
  const plan = user?.plan ?? 'free';
  const limit = PLANS[plan].limits.collaborators;
  const used = items?.length ?? 0;
  const full = limit < UNLIMITED_COLLABORATORS && used >= limit;
  const next = PLAN_ORDER.slice(PLAN_ORDER.indexOf(plan) + 1).find((id) => PLANS[id].limits.collaborators > limit);
  const ROLES: [TeamMember['role'], string][] = [['admin', 'Admin — everything incl. billing & team'], ['editor', 'Editor — sites, store, bookings, CRM, marketing'], ['staff', 'Staff — bookings, orders & customers'], ['viewer', 'Viewer — read-only']];
  return (
    <>
      <PageHeader title="Team" description="Invite collaborators to work on your websites, with role-based permissions." />
      {limit === 0 ? (
        <Card className="mb-6 p-6" data-testid="team-upgrade">
          <h3 className="t-heading text-ink dark:text-white">Work on your websites together</h3>
          <p className="mt-1 text-sm text-ink-muted">Invite colleagues, clients or a designer with their own login and the right permissions. Starter includes {PLANS.starter.limits.collaborators} collaborators, Pro {PLANS.pro.limits.collaborators} and Business unlimited.</p>
          <Button className="mt-4" onClick={() => nav.navigate('/dashboard/billing')}>See plans</Button>
        </Card>
      ) : (
        <Card className="mb-6 p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="t-heading text-ink dark:text-white">Invite a collaborator</h3>
            <span className="t-num text-[13px] text-ink-muted" data-testid="team-count">{used} of {collaboratorsText(limit)} used</span>
          </div>
          <p className="mt-1 text-sm text-ink-muted">They get access to all websites on your account with the permissions of their role. Invitations activate when they sign up or sign in with this email.</p>
          {full ? (
            <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-salt-50 px-4 py-3 text-[13.5px] dark:bg-denim-800" data-testid="team-full">
              <span className="flex-1">Your {PLANS[plan].name} plan includes {limit} collaborator{limit === 1 ? '' : 's'}.{next ? ` ${PLANS[next].name} includes ${collaboratorsText(PLANS[next].limits.collaborators).toLowerCase()}.` : ''}</span>
              {next && <Button size="sm" onClick={() => nav.navigate('/dashboard/billing')}>Upgrade</Button>}
            </div>
          ) : (
            <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={async (e) => { e.preventDefault(); try { await repo.inviteTeam(email, role); setEmail(''); toast.success(repo.mode === 'demo' ? 'Invitation recorded (demo mode does not send email)' : 'Invitation created. Ask them to sign up with this email.'); load(); } catch (x: any) { toast.error(x.message); } }}>
              <Input type="email" required placeholder="colleague@business.co.za" value={email} onChange={(e) => setEmail(e.target.value)} />
              <Select className="sm:w-64" value={role} onChange={(e) => setRole(e.target.value as TeamMember['role'])}>{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</Select>
              <Button type="submit">Invite</Button>
            </form>
          )}
        </Card>
      )}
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
