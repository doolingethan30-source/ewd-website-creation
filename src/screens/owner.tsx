'use client';
import { Activity, CreditCard, Globe, LayoutGrid, Mail, RefreshCw, ShieldAlert, Sparkles, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { AdminStats } from '@/core/admin';
import { PLANS, PLAN_ORDER } from '@/core/plans';
import { repo } from '@/data';
import { useSession } from '@/ui/brand';
import { Badge, Button, Card, PageHeader, SectionLabel, Spinner, cn, fmtDate } from '@/ui/kit';
import { DashboardLayout } from './dashboard-layout';

const rand = (n: number) => `R${n.toLocaleString('en-ZA')}`;

function Tile({ icon: I, label, value, sub }: { icon: typeof Users; label: string; value: string | number; sub?: string }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-2 text-xs font-medium text-ink-muted dark:text-denim-300"><I className="h-3.5 w-3.5" />{label}</div>
      <div className="t-num mt-2 text-[26px] font-semibold tracking-[-.02em] text-ink dark:text-white">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-ink-faint">{sub}</div>}
    </Card>
  );
}

export function OwnerDashboardScreen() {
  return <DashboardLayout title="Owner dashboard"><Owner /></DashboardLayout>;
}

function Owner() {
  const user = useSession((s) => s.user);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    setBusy(true); setError('');
    try { setStats(await repo.adminStats()); } catch (e: any) { setError(e.message); } finally { setBusy(false); }
  }, []);
  useEffect(() => { if (user?.isAdmin) load(); }, [user?.isAdmin, load]);

  if (!user?.isAdmin) return <Card className="mx-auto mt-6 max-w-xl p-8 text-center"><ShieldAlert className="mx-auto h-8 w-8 text-ink-faint" /><h2 className="mt-3 font-semibold">Administrators only</h2><p className="mt-1 text-sm text-ink-muted">This page shows platform-wide numbers for the EWD owner.</p></Card>;
  if (error) return <Card className="p-6 text-sm"><p className="text-red-600">{error}</p><Button className="mt-3" size="sm" variant="secondary" onClick={load}>Try again</Button></Card>;
  if (!stats) return <div className="flex justify-center py-24"><Spinner /></div>;

  const max = Math.max(1, ...stats.daily.map((d) => d.signups));
  return (
    <div data-testid="owner-dashboard">
      <PageHeader eyebrow="EWD" title="Owner dashboard" description={`Real customers only${stats.excluded ? ` (your ${stats.excluded} own and test accounts are left out)` : ''} · updated ${new Date(stats.generatedAt).toLocaleTimeString()}`} actions={<Button variant="secondary" icon={<RefreshCw className={cn('h-4 w-4', busy && 'animate-spin')} />} onClick={load}>Refresh</Button>} />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile icon={Users} label="Customers" value={stats.users} sub={`+${stats.signups7} this week · +${stats.signups30} in 30 days`} />
        <Tile icon={CreditCard} label="Paying customers" value={stats.paid} sub={`≈ ${rand(stats.estMonthlyRevenue)} / month at list price`} />
        <Tile icon={LayoutGrid} label="Websites" value={stats.sites} sub={`${stats.published} live`} />
        <Tile icon={Sparkles} label="AI credits used" value={stats.aiCredits30} sub={`${stats.aiRequests30} AI requests · last 30 days`} />
        <Tile icon={Mail} label="Enquiries sent" value={stats.enquiries30} sub="Contact forms on customer sites · 30 days" />
        <Tile icon={Activity} label="Visits" value={stats.visits30.toLocaleString('en-ZA')} sub="To customer sites · 30 days" />
        <Tile icon={Globe} label="Publish rate" value={stats.sites ? `${Math.round((stats.published / stats.sites) * 100)}%` : '—'} sub="Websites that went live" />
        <Tile icon={CreditCard} label="Paid conversion" value={stats.users ? `${Math.round((stats.paid / stats.users) * 100)}%` : '—'} sub="Customers on a paid plan" />
      </div>

      <div className="mt-8 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5">
          <SectionLabel>New customers · last 30 days</SectionLabel>
          <div className="mt-3 flex h-40 items-end gap-[3px]" role="img" aria-label={`Signups per day for the last 30 days, ${stats.signups30} in total`}>
            {stats.daily.map((d) => (
              <div key={d.day} className="group relative flex-1" title={`${d.day}: ${d.signups}`}>
                <div className="w-full rounded-t-[3px] bg-venom/80 transition-colors group-hover:bg-venom" style={{ height: `${Math.max(d.signups ? 6 : 2, (d.signups / max) * 152)}px`, opacity: d.signups ? 1 : 0.25 }} />
              </div>
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[11px] text-ink-faint"><span>{fmtDate(stats.daily[0]?.day)}</span><span>Today</span></div>
        </Card>
        <Card className="p-5">
          <SectionLabel>Customers by plan</SectionLabel>
          <ul className="mt-3 space-y-3">
            {PLAN_ORDER.map((p) => {
              const n = stats.byPlan[p] ?? 0; const pct = stats.users ? (n / stats.users) * 100 : 0;
              return (
                <li key={p}>
                  <div className="flex justify-between text-sm"><span>{PLANS[p].name}</span><span className="t-num text-ink-muted">{n}</span></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-stealth-900/[.06] dark:bg-white/[.06]"><div className="h-full rounded-full bg-venom" style={{ width: `${pct}%` }} /></div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <Card className="mt-8 overflow-hidden">
        <div className="p-5 pb-3"><SectionLabel className="!mb-0">Latest signups</SectionLabel></div>
        {stats.recent.length === 0 ? <p className="px-5 pb-6 text-sm text-ink-muted">No customers yet — share your link!</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-y border-line text-left text-xs text-ink-muted dark:border-line-dark"><th className="px-5 py-2 font-medium">Customer</th><th className="px-3 py-2 font-medium">Plan</th><th className="px-3 py-2 font-medium">Websites</th><th className="px-5 py-2 font-medium">Joined</th></tr></thead>
              <tbody>{stats.recent.map((u) => (
                <tr key={u.id} className="border-b border-line last:border-0 dark:border-line-dark">
                  <td className="px-5 py-2.5"><div className="font-medium text-ink dark:text-white">{u.name || '—'}</div><div className="text-xs text-ink-faint">{u.email}</div></td>
                  <td className="px-3 py-2.5"><Badge tone={u.plan === 'free' ? 'neutral' : 'success'}>{PLANS[u.plan]?.name ?? u.plan}</Badge></td>
                  <td className="t-num px-3 py-2.5">{u.sites}</td>
                  <td className="px-5 py-2.5 text-ink-muted">{fmtDate(u.createdAt)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="mt-4 text-xs text-ink-faint">Revenue is an estimate from each customer’s current plan at the monthly list price. Your PayFast dashboard shows actual payments.</p>
    </div>
  );
}
