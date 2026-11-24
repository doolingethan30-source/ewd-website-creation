'use client';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CheckCircle2, Circle, Copy, ExternalLink, Globe, Loader2, Mail, RefreshCw, ShoppingCart, Table2, Wrench } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DNS_PROVIDERS, GENERIC_PROVIDER, describeDomain, instructionsText, parseDomain, providerById, requiredRecords, tipsFor, type RecordCheck } from '@/core/domains';
import type { Site } from '@/core/types';
import { repo } from '@/data';
import { DOMAIN_PRICE_ZAR, SA_PROVINCES, registrantErrors, sldError, toSld, type DomainResult, type Registrant } from '@/core/domain-shop';
import { sitePlan } from '@/core/plans';
import { Link } from '@/lib/nav';
import { useSession } from '@/ui/brand';
import { env } from '@/lib/env';
import { Badge, Button, Card, Select, cn, confirmDialog, timeAgo, toast } from '@/ui/kit';

const copyText = (t: string, what = 'Copied') => navigator.clipboard?.writeText(t).then(() => toast(what)).catch(() => toast.error('Couldn’t copy — select the text and copy it manually.'));
const providerKey = (domain: string) => `ewd:dnsprovider:${domain}`;
const readProvider = (domain: string) => { try { return localStorage.getItem(providerKey(domain)); } catch { return null; } };
const saveProvider = (domain: string, id: string) => { try { localStorage.setItem(providerKey(domain), id); } catch { /* storage unavailable */ } };

/** Guided custom-domain setup: works for complete beginners and lets experts jump straight to the records. */
export function DomainWizard({ site, onChange }: { site: Site; onChange: (s: Site) => void }) {
  const d = site.customDomain;
  return (
    <Card className="mt-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Custom domain</h3>
        {d && <Badge tone={d.status === 'active' ? 'success' : d.status === 'verified' ? 'accent' : 'warning'} dot>{d.status === 'active' ? 'Connected · SSL active' : d.status === 'verified' ? 'Almost there · issuing SSL' : 'Waiting for DNS'}</Badge>}
      </div>
      <p className="mt-1 text-sm text-ink-muted dark:text-denim-300">Your free address always works: <b className="text-ink dark:text-white">{site.slug}.{env.rootDomain}</b></p>
      {!d ? <Start site={site} onChange={onChange} /> : d.status === 'active' ? <Connected site={site} onChange={onChange} /> : d.purchased ? <Connecting site={site} onChange={onChange} /> : <Setup site={site} onChange={onChange} />}
    </Card>
  );
}

// ---------------------------------------------------------------- step 1: own one or need one?

function Start({ site, onChange }: { site: Site; onChange: (s: Site) => void }) {
  const [stage, setStage] = useState<'choose' | 'buy' | 'enter'>('choose');
  if (stage === 'choose') return (
    <div className="mt-5">
      <p className="text-sm font-medium">Do you already have a domain name?</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Choice icon={<Globe className="h-5 w-5" />} title="Yes, I own a domain" body="Like joesbakery.co.za. We’ll walk you through connecting it, step by step." onClick={() => setStage('enter')} />
        <Choice icon={<ShoppingCart className="h-5 w-5" />} title="No, I need one" body={`Buy a .co.za right here for R${DOMAIN_PRICE_ZAR} a year. We connect it for you.`} onClick={() => setStage('buy')} />
      </div>
      <button className="mt-4 inline-flex items-center gap-1.5 text-xs text-ink-faint hover:text-ink dark:hover:text-white" onClick={() => setStage('enter')}><Wrench className="h-3.5 w-3.5" />I know DNS — just give me the records</button>
    </div>
  );
  if (stage === 'buy') return <BuyDomain site={site} onChange={onChange} onBack={() => setStage('choose')} onOwnOne={() => setStage('enter')} />;
  return <EnterDomain site={site} onChange={onChange} onBack={() => setStage('choose')} />;
}

// ---------------------------------------------------------------- buy a domain inside EWD

const EMPTY_REG: Registrant = { name: '', email: '', phone: '', address1: '', address2: '', city: '', province: '', postalCode: '' };
const REG_KEY = 'ewd:registrant';

function BuyDomain({ site, onChange, onBack, onOwnOne }: { site: Site; onChange: (s: Site) => void; onBack: () => void; onOwnOne: () => void }) {
  const user = useSession((st) => st.user);
  const [q, setQ] = useState(() => toSld(site.name));
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<DomainResult[] | null>(null);
  const [error, setError] = useState('');
  const [unavailable, setUnavailable] = useState(false);
  const [pick, setPick] = useState<DomainResult | null>(null);
  const eligible = !!user && user.plan !== 'free' && sitePlan(user, site.id) !== 'free';
  const search = async (e?: React.FormEvent) => {
    e?.preventDefault(); setError(''); setPick(null);
    const bad = sldError(toSld(q));
    if (bad) return setError(bad);
    setBusy(true);
    try { setResults((await repo.searchDomains(q)).results); }
    catch (x: any) { if (/isn’t set up|not configured|paused/i.test(x.message)) setUnavailable(true); else setError(x.message); }
    finally { setBusy(false); }
  };
  if (unavailable) return <BuyElsewhere onBack={onBack} onOwnOne={onOwnOne} />;
  if (pick) return <BuyForm site={site} pick={pick} onBack={() => setPick(null)} onChange={onChange} />;
  return (
    <div className="mt-5 space-y-4" data-testid="domain-shop">
      <BackLink onClick={onBack} />
      <form onSubmit={search} className="space-y-2">
        <label htmlFor="domain-search" className="block text-sm font-medium">Find your domain</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="flex h-11 flex-1 items-center rounded-lg border border-line-strong bg-white focus-within:border-ink focus-within:ring-[3px] focus-within:ring-ink/[.08]">
            <input id="domain-search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="joesbakery" autoCapitalize="none" autoCorrect="off" spellCheck={false}
              className="h-full min-w-0 flex-1 rounded-l-lg bg-transparent px-3 text-[15px] focus:outline-none" />
            <span className="pr-3 text-[15px] text-ink-muted">.co.za</span>
          </div>
          <Button type="submit" loading={busy} className="h-11">Search</Button>
        </div>
        {error ? <p className="flex items-start gap-1.5 text-sm text-amber-700"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{error}</p>
          : <p className="text-xs text-ink-faint">Your business name works best. Letters, numbers and dashes.</p>}
      </form>
      {!eligible && (
        <Notice tone="warning">Custom domains are for your premium website on a paid plan. {user?.plan === 'free' ? 'Choose a plan' : 'Make this website premium'} in <Link href="/dashboard/billing" className="font-medium underline">Plan &amp; billing</Link> first, then come back to buy.</Notice>
      )}
      {results && (
        <ul className="divide-y divide-black/[.06] overflow-hidden rounded-xl border border-line bg-white/70" aria-label="Search results">
          {results.map((r) => (
            <li key={r.domain} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-medium">{r.domain}</div>
                <div className={cn('text-[13px]', r.available ? 'text-venom-ink' : 'text-ink-faint')}>{r.available ? 'Available' : r.reason && /check/i.test(r.reason) ? r.reason : 'Taken'}</div>
              </div>
              {r.available && <span className="text-[14px] text-ink-muted">R{r.price} / year</span>}
              {r.available && <Button size="sm" disabled={!eligible} onClick={() => setPick(r)}>Buy</Button>}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-ink-faint">Already own one? <button type="button" onClick={onOwnOne} className="font-medium text-ink underline underline-offset-2">Connect it instead</button></p>
    </div>
  );
}

function BuyForm({ site, pick, onBack, onChange }: { site: Site; pick: DomainResult; onBack: () => void; onChange: (s: Site) => void }) {
  const user = useSession((st) => st.user);
  const [reg, setReg] = useState<Registrant>(() => {
    try { const saved = JSON.parse(localStorage.getItem(REG_KEY) || 'null'); if (saved) return { ...EMPTY_REG, ...saved }; } catch { /* ignore */ }
    return { ...EMPTY_REG, name: user?.fullName ?? '', email: user?.email ?? '' };
  });
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const errs = registrantErrors(reg);
  const set = (k: keyof Registrant) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setReg((r) => ({ ...r, [k]: e.target.value }));
  const pay = async (e: React.FormEvent) => {
    e.preventDefault(); setTouched(true);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      try { localStorage.setItem(REG_KEY, JSON.stringify(reg)); } catch { /* ignore */ }
      const r = await repo.buyDomain(site.id, pick.domain, reg);
      if (r.site) { onChange(r.site); toast.success(`${pick.domain} is yours and connected.${repo.mode === 'demo' ? ' (Demo: no payment taken)' : ''}`); return; }
      if (r.form) {
        const f = document.createElement('form'); f.method = 'POST'; f.action = r.form.action;
        Object.entries(r.form.fields).forEach(([k, v]) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i); });
        document.body.appendChild(f); f.submit();
      }
    } catch (x: any) { toast.error(x.message ?? 'Something went wrong. You haven’t been charged.'); setBusy(false); }
  };
  const err = (k: keyof Registrant) => touched && errs[k] ? <span className="mt-1 block text-[12px] text-red-600">{errs[k]}</span> : null;
  const input = 'h-10 w-full rounded-lg border border-line-strong bg-white px-3 text-[14px] focus:border-ink focus:outline-none focus:ring-[3px] focus:ring-ink/[.08]';
  const lab = 'mb-1.5 block text-[13px] font-medium text-ink-soft';
  return (
    <form onSubmit={pay} className="mt-5 space-y-5" noValidate data-testid="domain-buy-form">
      <BackLink onClick={onBack} />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div><p className="text-[17px] font-semibold">{pick.domain}</p><p className="text-[13px] text-ink-muted">For {site.name}. We connect it for you after payment.</p></div>
        <p className="text-[15px] font-medium">R{pick.price} <span className="text-[13px] font-normal text-ink-muted">for 1 year</span></p>
      </div>
      <div>
        <p className="text-sm font-medium">Who owns this domain?</p>
        <p className="mt-0.5 text-[13px] text-ink-muted">The .co.za registry needs the owner’s contact details. Use your own or your business’s.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="sm:col-span-2"><span className={lab}>Full name or business name</span><input className={input} value={reg.name} onChange={set('name')} autoComplete="name" />{err('name')}</label>
        <label><span className={lab}>Email</span><input className={input} type="email" value={reg.email} onChange={set('email')} autoComplete="email" />{err('email')}</label>
        <label><span className={lab}>Phone</span><input className={input} type="tel" value={reg.phone} onChange={set('phone')} placeholder="082 123 4567" autoComplete="tel" />{err('phone')}</label>
        <label className="sm:col-span-2"><span className={lab}>Street address</span><input className={input} value={reg.address1} onChange={set('address1')} autoComplete="address-line1" />{err('address1')}</label>
        <label><span className={lab}>Town or city</span><input className={input} value={reg.city} onChange={set('city')} autoComplete="address-level2" />{err('city')}</label>
        <label><span className={lab}>Province</span><Select value={reg.province} onChange={set('province')} className="!h-10"><option value="">Choose</option>{SA_PROVINCES.map((p) => <option key={p}>{p}</option>)}</Select>{err('province')}</label>
        <label><span className={lab}>Postal code</span><input className={input} inputMode="numeric" maxLength={4} value={reg.postalCode} onChange={set('postalCode')} autoComplete="postal-code" />{err('postalCode')}</label>
      </div>
      <div className="rounded-xl border border-line bg-white/70 p-4 text-[13px] leading-relaxed text-ink-muted">
        <p><b className="font-medium text-ink">R{pick.price} today</b>, then R{pick.price} a year on the same card. We email you 14 days before it renews, and you can turn auto-renew off any time in Domains.</p>
        <p className="mt-1">Paid securely with PayFast. If the registration doesn’t go through, you get a full refund.</p>
      </div>
      <Button type="submit" loading={busy} className="h-11 w-full sm:w-auto">Pay R{pick.price} with PayFast</Button>
    </form>
  );
}

/** Shown if domain buying isn't switched on: where to buy one, then connect it. */
function BuyElsewhere({ onBack, onOwnOne }: { onBack: () => void; onOwnOne: () => void }) {
  return (
    <div className="mt-5 space-y-4">
      <BackLink onClick={onBack} />
      <div>
        <p className="text-sm font-medium">Buy a domain from any of these South African companies</p>
        <p className="mt-1 text-sm text-ink-muted dark:text-denim-300">Search for your business name, add it to your cart and pay. A .co.za is usually the best choice for a South African business. You don’t need their hosting or website builder, just the domain.</p>
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {[['Domains.co.za', 'https://www.domains.co.za'], ['Afrihost', 'https://www.afrihost.com/domains'], ['GoDaddy', 'https://za.godaddy.com']].map(([n, u]) => (
          <a key={n} href={u} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-line px-4 py-3 text-sm font-medium hover:border-ink-faint">{n}<ExternalLink className="h-3.5 w-3.5 text-ink-faint" /></a>
        ))}
      </div>
      <Button onClick={onOwnOne} icon={<ArrowRight className="h-4 w-4" />}>I’ve bought it, connect it</Button>
    </div>
  );
}

function EnterDomain({ site, onChange, onBack }: { site: Site; onChange: (s: Site) => void; onBack: () => void }) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const parsed = useMemo(() => (value.trim() ? parseDomain(value, env.rootDomain) : null), [value]);
  const submit = async () => {
    setTouched(true);
    if (!parsed?.ok) return;
    setBusy(true);
    try {
      const s = await repo.connectDomain(site.id, parsed.value.domain);
      try { const l = await repo.lookupDomain(parsed.value.domain); if (l.providerId) saveProvider(parsed.value.domain, l.providerId); } catch { /* guidance falls back to general steps */ }
      onChange(s);
    } catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  return (
    <form className="mt-5 space-y-3" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <BackLink onClick={onBack} />
      <label htmlFor="domain-input" className="block text-sm font-medium">What’s your domain?</label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input id="domain-input" autoFocus value={value} onChange={(e) => setValue(e.target.value)} onBlur={() => value && setTouched(true)} placeholder="joesbakery.co.za" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="url"
          className="h-11 flex-1 rounded-lg border border-line bg-white px-3 text-[15px] focus:border-denim-400 focus:outline-none focus:ring-[3px] focus:ring-denim-500/[.12] dark:border-line-dark-strong dark:bg-denim-900" />
        <Button type="submit" loading={busy} disabled={!parsed?.ok} className="h-11">Continue</Button>
      </div>
      {parsed?.ok ? (
        <p className="flex items-start gap-1.5 text-sm text-emerald-700 dark:text-emerald-400"><Check className="mt-0.5 h-4 w-4 shrink-0" />{parsed.value.isRoot ? <>We’ll connect <b>{parsed.value.apex}</b> and <b>www.{parsed.value.apex}</b>.</> : <>We’ll connect <b>{parsed.value.domain}</b>.</>}</p>
      ) : parsed && touched ? (
        <p className="flex items-start gap-1.5 text-sm text-amber-700 dark:text-amber-300"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{parsed.error}</p>
      ) : <p className="text-xs text-ink-faint">Type it exactly as you bought it. With or without www is fine.</p>}
    </form>
  );
}

// ---------------------------------------------------------------- step 2: guided DNS setup

function Setup({ site, onChange }: { site: Site; onChange: (s: Site) => void }) {
  const d = site.customDomain!;
  const info = describeDomain(d.domain);
  const records = useMemo(() => requiredRecords(d.domain, d.verificationToken), [d.domain, d.verificationToken]);
  const [providerId, setProviderId] = useState<string | null>(() => readProvider(d.domain));
  const [detected, setDetected] = useState<string | null | undefined>(undefined);
  const [registered, setRegistered] = useState<boolean | null>(null);
  const [checks, setChecks] = useState<RecordCheck[] | null>(null);
  const [aaaa, setAaaa] = useState<string[]>([]);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [table, setTable] = useState(false);
  const attempts = useRef(0);
  const provider = providerById(providerId);

  useEffect(() => {
    let live = true;
    repo.lookupDomain(d.domain).then((l) => {
      if (!live) return;
      setDetected(l.providerId); setRegistered(l.registered);
      if (l.providerId && !readProvider(d.domain)) { setProviderId(l.providerId); saveProvider(d.domain, l.providerId); }
    }).catch(() => live && setDetected(null));
    return () => { live = false; };
  }, [d.domain]);

  const check = useCallback(async (quiet = false) => {
    setChecking(true);
    try {
      const r = await repo.verifyDomain(site.id);
      onChange(r.site);
      if (r.checks) setChecks(r.checks);
      setAaaa(r.aaaa ?? []);
      setMessage(r.message);
      if (!quiet) r.site.customDomain?.status === 'active' ? toast.success(r.message) : null;
    } catch (e: any) { if (!quiet) toast.error(e.message); } finally { setChecking(false); }
  }, [site.id, onChange]);

  // Check once on open, then keep checking in the background while the page is open (live mode only).
  useEffect(() => { check(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (repo.mode === 'demo') return;
    const t = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || attempts.current >= 60) return;
      attempts.current += 1; check(true);
    }, 30_000);
    return () => window.clearInterval(t);
  }, [check]);

  const done = records.filter((r) => checks?.find((c) => c.id === r.id)?.ok).length;
  const changeProvider = (id: string) => { setProviderId(id); saveProvider(d.domain, id); };
  const instructions = instructionsText(d.domain, records, provider);

  return (
    <div className="mt-5 space-y-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <Globe className="h-4 w-4 text-ink-faint" /><b>{info.isRoot ? `${info.apex} + www` : d.domain}</b>
        {checks && <span className="text-xs text-ink-faint">{done} of {records.length} records found{d.checkedAt ? ` · checked ${timeAgo(d.checkedAt)}` : ''}</span>}
      </div>

      {registered === false && (
        <Notice tone="warning">We couldn’t find <b>{info.apex}</b> on the internet. Check the spelling — or if you only just bought it, give it up to an hour, then check again.</Notice>
      )}
      {d.status === 'verified' && <Notice tone="success">All records are correct. Your SSL certificate is being issued — this usually takes a few minutes. You can leave this page; it finishes on its own.</Notice>}

      {/* Where to make the change */}
      <div className="rounded-xl border border-line p-4 dark:border-line-dark-strong">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm">
            {detected === undefined ? <span className="inline-flex items-center gap-1.5 text-ink-muted"><Loader2 className="h-3.5 w-3.5 animate-spin" />Finding where your domain is managed…</span>
              : provider.id !== 'other' ? <>Your domain’s DNS is managed by <b>{provider.name}</b>{detected === provider.id ? '' : ' (you chose this)'}.</>
              : <>We couldn’t tell where your DNS is managed. Pick it below, or follow the general steps.</>}
          </p>
          <label className="flex items-center gap-2 text-xs text-ink-faint">Not right?
            <Select aria-label="Where your domain is managed" value={provider.id} onChange={(e) => changeProvider(e.target.value)} className="!h-8 w-auto text-xs">
              {DNS_PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              <option value={GENERIC_PROVIDER.id}>Somewhere else / not sure</option>
            </Select>
          </label>
        </div>
        <ol className="mt-3 space-y-1.5 text-sm text-ink-soft dark:text-denim-100">
          {provider.steps.map((s, i) => <li key={i} className="flex gap-2.5"><span className="t-num mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-denim-900/[.06] text-[11px] font-semibold dark:bg-white/10">{i + 1}</span>{s}</li>)}
        </ol>
        {provider.url && <a href={provider.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-kumquat-700 hover:underline dark:text-kumquat-400">Open {provider.name}<ExternalLink className="h-3.5 w-3.5" /></a>}
      </div>

      {/* The records */}
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <p className="text-sm font-medium">Add {records.length === 2 ? 'these 2 records' : 'these 3 records'}</p>
          <button onClick={() => setTable(!table)} className="inline-flex items-center gap-1.5 text-xs text-ink-faint hover:text-ink dark:hover:text-white"><Table2 className="h-3.5 w-3.5" />{table ? 'Show step by step' : 'Show as table'}</button>
        </div>
        {table ? (
          <div className="overflow-x-auto rounded-lg border border-line dark:border-line-dark-strong">
            <table className="w-full text-left text-sm">
              <thead className="bg-salt text-xs uppercase text-ink-faint dark:bg-denim-800"><tr><th className="px-3 py-2">Type</th><th className="px-3 py-2">Name</th><th className="px-3 py-2">Value</th><th className="px-3 py-2">Status</th></tr></thead>
              <tbody className="font-mono text-xs">{records.map((r) => { const c = checks?.find((x) => x.id === r.id); return (
                <tr key={r.id} className="border-t border-line dark:border-line-dark-strong"><td className="px-3 py-2 font-semibold">{r.type}</td><td className="px-3 py-2"><CopyInline text={r.host} /></td><td className="break-all px-3 py-2"><CopyInline text={r.value} /></td><td className="px-3 py-2 font-sans">{c?.ok ? <span className="text-emerald-700 dark:text-emerald-400">Found</span> : <span className="text-ink-faint">{r.optional ? 'Recommended' : 'Waiting'}</span>}</td></tr>
              ); })}</tbody>
            </table>
          </div>
        ) : (
          <div className="space-y-2.5">
            {records.map((r, i) => { const c = checks?.find((x) => x.id === r.id); return (
              <div key={r.id} className={cn('rounded-xl border p-4', c?.ok ? 'border-emerald-600/25 bg-emerald-600/[.03]' : 'border-line dark:border-line-dark-strong')}>
                <div className="flex items-start gap-3">
                  {c?.ok ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-ink-faint/50" />}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">Record {i + 1}: <span className="font-mono">{r.type}</span>{r.optional && <span className="ml-2 text-xs font-normal text-ink-faint">recommended</span>}</p>
                    <p className="mt-0.5 text-xs text-ink-muted dark:text-denim-300">{r.purpose}</p>
                    <div className="mt-3 grid gap-2 sm:grid-cols-[auto_1fr]">
                      <Field label="Type" value={r.type} plain />
                      <Field label={provider.id === 'route53' && r.host === '@' ? 'Name (leave empty)' : 'Name / Host'} value={r.host} />
                      <Field label="Value / Points to" value={r.value} />
                    </div>
                    {c && !c.ok && c.hint && <p className="mt-2.5 flex items-start gap-1.5 text-xs text-amber-800 dark:text-amber-300"><AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" />{c.hint}</p>}
                  </div>
                </div>
              </div>
            ); })}
          </div>
        )}
      </div>

      {aaaa.length > 0 && <Notice tone="warning">We also found an <b>AAAA</b> record ({aaaa[0]}). Delete it — it can send some visitors to your old website.</Notice>}

      <details className="rounded-xl bg-salt-50 p-4 text-sm dark:bg-white/[.03]">
        <summary className="cursor-pointer font-medium">Tips for {provider.name}</summary>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-ink-soft dark:text-denim-100">{tipsFor(provider).map((t) => <li key={t}>{t}</li>)}</ul>
      </details>

      <div className="flex flex-wrap items-center gap-2">
        <Button loading={checking} onClick={() => check(false)} icon={<RefreshCw className="h-4 w-4" />}>I’ve added them — check now</Button>
        {repo.mode === 'demo' && <Button variant="secondary" onClick={async () => { const r = await repo.verifyDomain(site.id, { simulate: true }); onChange(r.site); toast(r.message); }}>Simulate connection (demo)</Button>}
        <Button variant="ghost" onClick={() => copyText(instructions, 'Instructions copied')} icon={<Copy className="h-4 w-4" />}>Copy instructions</Button>
        <a className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-ink-muted hover:text-ink dark:text-denim-300 dark:hover:text-white" href={`mailto:?subject=${encodeURIComponent(`Please connect ${info.apex} to my new website`)}&body=${encodeURIComponent(instructions)}`}><Mail className="h-4 w-4" />Email to someone who helps me</a>
      </div>
      <p className="text-xs text-ink-faint" aria-live="polite">
        {message ?? 'Changes usually show up within minutes, but can take up to 24 hours.'}{repo.mode !== 'demo' && ' We keep checking automatically while this page is open.'}
      </p>
      <DisconnectLink site={site} onChange={onChange} />
    </div>
  );
}

/** A domain bought in EWD: EWD set the DNS itself, so the owner just waits while it goes live. */
function Connecting({ site, onChange }: { site: Site; onChange: (s: Site) => void }) {
  const d = site.customDomain!;
  const [checking, setChecking] = useState(false);
  const tries = useRef(0);
  const check = useCallback(async (quiet = true) => {
    setChecking(true);
    try { const r = await repo.verifyDomain(site.id); onChange(r.site); if (!quiet) toast(r.site.customDomain?.status === 'active' ? r.message : 'Still connecting. It usually takes up to 30 minutes.'); }
    catch (e: any) { if (!quiet) toast.error(e.message); } finally { setChecking(false); }
  }, [site.id, onChange]);
  useEffect(() => {
    check();
    const t = window.setInterval(() => { if (document.visibilityState === 'visible' && tries.current++ < 60) check(); }, 30_000);
    return () => window.clearInterval(t);
  }, [check]);
  return (
    <div className="mt-5 space-y-4" data-testid="domain-connecting">
      <div className="flex items-start gap-3 rounded-xl border border-line bg-white/70 p-4">
        <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-ink-faint" />
        <div className="text-sm">
          <p className="font-medium">Connecting {d.domain}</p>
          <p className="mt-0.5 text-ink-muted">You bought it in EWD, so we set everything up for you. It usually goes live within 30 minutes (sometimes a few hours while the internet catches up), with SSL. There’s nothing for you to do; you can leave this page.</p>
        </div>
      </div>
      <Button variant="secondary" loading={checking} onClick={() => check(false)} icon={<RefreshCw className="h-4 w-4" />}>Check now</Button>
    </div>
  );
}

// ---------------------------------------------------------------- step 3: done

function Connected({ site, onChange }: { site: Site; onChange: (s: Site) => void }) {
  const d = site.customDomain!;
  const info = describeDomain(d.domain);
  return (
    <div className="mt-5 space-y-4">
      <div className="flex items-start gap-3 rounded-xl border border-emerald-600/25 bg-emerald-600/[.04] p-4">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div className="text-sm">
          <p className="font-medium">Your website is live at <a href={`https://${d.domain}`} target="_blank" rel="noreferrer" className="underline">{d.domain}</a></p>
          <p className="mt-0.5 text-ink-muted dark:text-denim-300">Secured with SSL (the padlock in the browser).{info.isRoot && ` Visitors to www.${info.apex} are sent here automatically.`}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={`https://${d.domain}`} target="_blank" rel="noreferrer"><Button variant="secondary" icon={<ExternalLink className="h-4 w-4" />}>Visit {d.domain}</Button></a>
        <DisconnectLink site={site} onChange={onChange} asButton />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- small parts

function Choice({ icon, title, body, onClick }: { icon: React.ReactNode; title: string; body: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group flex items-start gap-3 rounded-xl border border-line p-4 text-left transition-colors hover:border-denim-400 hover:bg-salt-50 dark:border-line-dark-strong dark:hover:bg-white/[.03]">
      <span className="mt-0.5 text-ink-faint group-hover:text-kumquat">{icon}</span>
      <span><span className="block text-sm font-semibold">{title}</span><span className="mt-0.5 block text-[13px] text-ink-muted dark:text-denim-300">{body}</span></span>
    </button>
  );
}
const BackLink = ({ onClick }: { onClick: () => void }) => <button type="button" onClick={onClick} className="inline-flex items-center gap-1 text-xs text-ink-faint hover:text-ink dark:hover:text-white"><ArrowLeft className="h-3.5 w-3.5" />Back</button>;

function Field({ label, value, plain }: { label: string; value: string; plain?: boolean }) {
  return (
    <>
      <span className="pt-1.5 text-xs text-ink-faint sm:pr-2">{label}</span>
      <span className="flex min-w-0 items-center gap-1.5">
        <code className="min-w-0 flex-1 break-all rounded-md bg-salt px-2 py-1.5 font-mono text-[13px] dark:bg-denim-800">{value}</code>
        {!plain && <button type="button" onClick={() => copyText(value, `${label.split(' ')[0]} copied`)} className="inline-flex h-8 shrink-0 items-center gap-1 rounded-md border border-line px-2 text-xs font-medium text-ink-muted hover:text-ink dark:border-line-dark-strong dark:hover:text-white" aria-label={`Copy ${label}`}><Copy className="h-3.5 w-3.5" />Copy</button>}
      </span>
    </>
  );
}
const CopyInline = ({ text }: { text: string }) => <button type="button" onClick={() => copyText(text)} className="inline-flex items-center gap-1 text-left hover:text-kumquat" title="Copy">{text}<Copy className="h-3 w-3 shrink-0 opacity-50" /></button>;

function Notice({ tone, children }: { tone: 'warning' | 'success'; children: React.ReactNode }) {
  return <p className={cn('flex items-start gap-2 rounded-lg p-3 text-sm', tone === 'warning' ? 'bg-amber-500/10 text-amber-900 dark:text-amber-200' : 'bg-emerald-600/[.07] text-emerald-900 dark:text-emerald-200')}>{tone === 'warning' ? <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />}<span>{children}</span></p>;
}

function DisconnectLink({ site, onChange, asButton }: { site: Site; onChange: (s: Site) => void; asButton?: boolean }) {
  const d = site.customDomain!;
  const go = async () => {
    if (!(await confirmDialog({ title: `Disconnect ${d.domain}?`, body: `Your site stays online at ${site.slug}.${env.rootDomain}. You can connect a domain again any time.`, confirmLabel: 'Disconnect', danger: true }))) return;
    try { onChange(await repo.removeDomain(site.id)); toast('Domain disconnected'); } catch (e: any) { toast.error(e.message); }
  };
  return asButton ? <Button variant="ghost" onClick={go}>Disconnect</Button> : <button onClick={go} className="text-xs text-ink-faint hover:text-red-600">Use a different domain / disconnect</button>;
}
