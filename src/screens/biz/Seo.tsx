'use client';
import { AlertTriangle, ArrowRight, CheckCircle2, ExternalLink, Info, Plus, Search, Trash2, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import { uid } from '@/core/blocks';
import { biz } from '@/core/biz/defaults';
import type { Redirect, SiteSEO } from '@/core/biz/types';
import { pageTitle, seoAudit, validRedirect, type SeoIssue } from '@/core/seo';
import type { Page } from '@/core/types';
import { usePicker } from '@/editor/Inspector';
import { useNav } from '@/lib/nav';
import { Badge, Button, IconButton, Input, Label, Select, Textarea, Toggle, cn, toast } from '@/ui/kit';
import { siteHost } from '../dashboard';
import { SubTabs, Table, Td, Row, EmptyRow, useHub } from './ui';

export function SeoTab() {
  const [tab, setTab] = useState<'audit' | 'pages' | 'settings' | 'redirects' | 'business'>('audit');
  return (
    <>
      <SubTabs value={tab} onChange={setTab} tabs={[['audit', 'SEO health'], ['pages', 'Pages & meta'], ['settings', 'Site settings'], ['redirects', 'Redirects'], ['business', 'Business & social']]} />
      {tab === 'audit' && <Audit go={setTab} />}
      {tab === 'pages' && <PagesMeta />}
      {tab === 'settings' && <SiteSettings />}
      {tab === 'redirects' && <Redirects />}
      {tab === 'business' && <Business />}
    </>
  );
}

const SEV = {
  error: { icon: XCircle, cls: 'text-red-600', label: 'Critical' },
  warning: { icon: AlertTriangle, cls: 'text-amber-600', label: 'Improve' },
  tip: { icon: Info, cls: 'text-ink-faint', label: 'Tip' },
} as const;

function Audit({ go }: { go: (t: 'pages' | 'settings' | 'redirects' | 'business') => void }) {
  const { site } = useHub();
  const nav = useNav();
  const { score, issues, passed } = useMemo(() => seoAudit(site), [site]);
  const tone = score >= 85 ? 'text-emerald-600' : score >= 60 ? 'text-amber-600' : 'text-red-600';
  const fix = (i: SeoIssue) => {
    if (i.fix === 'page-seo') go('pages');
    else if (i.fix === 'alt') nav.navigate(`/editor/${site.id}`);
    else if (i.fix === 'site-seo') go('settings');
    else if (i.fix === 'business') go('business');
    else if (i.fix === 'publish') nav.navigate(`/editor/${site.id}`);
  };
  const home = site.pages.find((p) => p.path === '/') ?? site.pages[0];
  return (
    <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
      <div className="space-y-4">
        <div className="rounded-2xl border border-line bg-white p-6 text-center dark:border-line-dark dark:bg-denim-900" data-testid="seo-score">
          <div className="t-label">SEO score</div>
          <div className={cn('t-num mt-2 text-[56px] font-semibold leading-none tracking-tight', tone)}>{score}</div>
          <div className="mt-1 text-xs text-ink-faint">out of 100 · {issues.filter((i) => i.severity !== 'tip').length} to fix, {issues.filter((i) => i.severity === 'tip').length} tips</div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900">
          <div className="t-label mb-3">Google preview</div>
          <div className="text-[12px] text-ink-muted">{siteHost(site)}</div>
          <div className="mt-0.5 line-clamp-1 text-[17px] text-[#1a0dab] dark:text-[#8ab4f8]">{pageTitle(site, home.seo.title)}</div>
          <div className="mt-0.5 line-clamp-2 text-[13px] text-ink-soft dark:text-denim-200">{home.seo.description || biz(site).seo.defaultDescription || site.description || 'Add a meta description to control this text.'}</div>
        </div>
        <div className="rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900">
          <div className="t-label mb-3">Passing</div>
          <ul className="space-y-1.5 text-[13px]">{passed.map((p) => <li key={p} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />{p}</li>)}</ul>
        </div>
      </div>
      <div>
        <h3 className="t-heading mb-3">Recommendations</h3>
        {issues.length === 0 && <p className="rounded-xl border border-line bg-white p-8 text-center text-sm dark:border-line-dark dark:bg-denim-900">Everything looks great. 🎉</p>}
        <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white dark:divide-line-dark dark:border-line-dark dark:bg-denim-900" data-testid="seo-issues">
          {issues.map((i) => { const S = SEV[i.severity]; return (
            <li key={i.id} className="flex items-start gap-3 px-4 py-3.5">
              <S.icon className={cn('mt-0.5 h-4 w-4 shrink-0', S.cls)} />
              <div className="min-w-0 flex-1"><div className="text-[14px] font-medium">{i.title}</div><p className="text-[13px] text-ink-muted dark:text-denim-300">{i.detail}</p></div>
              {i.fix && <Button size="xs" variant="secondary" onClick={() => fix(i)} icon={<ArrowRight className="h-3 w-3" />}>Fix</Button>}
            </li>
          ); })}
        </ul>
      </div>
    </div>
  );
}

function Counter({ n, min, max }: { n: number; min: number; max: number }) {
  return <span className={cn('t-num text-[11px]', n === 0 ? 'text-ink-faint' : n < min || n > max ? 'text-amber-600' : 'text-emerald-600')}>{n}/{max}</span>;
}

function PagesMeta() {
  const { site, saveSite } = useHub();
  const [pages, setPages] = useState<Page[]>(site.pages);
  const [q, setQ] = useState('');
  const open = usePicker((s) => s.open);
  const dirty = JSON.stringify(pages.map((p) => p.seo)) !== JSON.stringify(site.pages.map((p) => p.seo));
  const up = (id: string, patch: Partial<Page['seo']>) => setPages(pages.map((p) => (p.id === id ? { ...p, seo: { ...p.seo, ...patch } } : p)));
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-xs"><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" /><Input className="pl-9" placeholder="Filter pages" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Button className="ml-auto" disabled={!dirty} onClick={() => saveSite({ ...site, pages }, 'SEO saved')} data-testid="save-page-seo">Save changes</Button>
      </div>
      <div className="space-y-3">
        {pages.filter((p) => !q || p.title.toLowerCase().includes(q.toLowerCase())).map((p) => (
          <div key={p.id} className="rounded-xl border border-line bg-white p-4 dark:border-line-dark dark:bg-denim-900" data-page-seo={p.path}>
            <div className="mb-3 flex items-center gap-2"><b className="text-[14px]">{p.title}</b><code className="font-mono text-xs text-ink-faint">{p.path}</code>{p.access === 'members' && <Badge>Members only</Badge>}</div>
            <div className="grid gap-3 md:grid-cols-2">
              <div><Label hint={<Counter n={p.seo.title.length} min={30} max={60} /> as any}>SEO title</Label><Input value={p.seo.title} placeholder={pageTitle(site, p.title)} onChange={(e) => up(p.id, { title: e.target.value })} /></div>
              <div><Label hint={<Counter n={p.seo.description.length} min={70} max={160} /> as any}>Meta description</Label><Textarea rows={2} value={p.seo.description} onChange={(e) => up(p.id, { description: e.target.value })} /></div>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">{p.seo.ogImage && <img src={p.seo.ogImage} alt="" className="h-9 w-16 rounded object-cover" />}<Button size="xs" variant="secondary" onClick={() => open((url) => up(p.id, { ogImage: url }))}>{p.seo.ogImage ? 'Change share image' : 'Share image'}</Button></div>
              <label className="flex items-center gap-2 text-[13px]"><Toggle checked={!!p.seo.noindex} onChange={(v) => up(p.id, { noindex: v })} label="Hide from search" />Hide from search engines</label>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}

function useSeoDraft() {
  const { site, saveBiz } = useHub();
  const [s, setS] = useState<SiteSEO>(biz(site).seo);
  const dirty = JSON.stringify(s) !== JSON.stringify(biz(site).seo);
  return { s, setS, dirty, save: (msg = 'SEO settings saved') => saveBiz({ seo: s }, msg) };
}

function SiteSettings() {
  const { site } = useHub();
  const { s, setS, dirty, save } = useSeoDraft();
  const open = usePicker((x) => x.open);
  const host = siteHost(site);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4 rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900">
        <h3 className="t-heading">Search appearance</h3>
        <div className="flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2.5 dark:border-line-dark"><div><Label>Allow search engines</Label><p className="text-xs text-ink-faint">Off adds noindex to every page and blocks crawlers in robots.txt.</p></div><Toggle checked={s.indexing} onChange={(v) => setS({ ...s, indexing: v })} label="Allow search engines" /></div>
        <div><Label hint="%s = page title">Title template</Label><Input value={s.titleTemplate} placeholder={`%s | ${site.name}`} onChange={(e) => setS({ ...s, titleTemplate: e.target.value })} /><p className="mt-1 text-xs text-ink-faint">Example: “Rooms” → {pageTitle({ ...site, business: { ...biz(site), seo: s } }, 'Rooms')}</p></div>
        <div><Label hint={`${s.defaultDescription.length}/160`}>Default description</Label><Textarea rows={3} value={s.defaultDescription} placeholder={site.description} onChange={(e) => setS({ ...s, defaultDescription: e.target.value })} /><p className="mt-1 text-xs text-ink-faint">Used on pages without their own description.</p></div>
        <div><Label>Default social share image</Label><div className="flex items-center gap-3">{s.defaultOgImage && <img src={s.defaultOgImage} alt="" className="h-14 w-24 rounded object-cover" />}<Button size="sm" variant="secondary" onClick={() => open((url) => setS({ ...s, defaultOgImage: url }))}>{s.defaultOgImage ? 'Change' : 'Choose image'}</Button>{s.defaultOgImage && <Button size="sm" variant="ghost" onClick={() => setS({ ...s, defaultOgImage: '' })}>Remove</Button>}</div><p className="mt-1 text-xs text-ink-faint">1200 × 630 px works best for WhatsApp, Facebook and LinkedIn.</p></div>
      </div>
      <div className="space-y-4">
        <div className="space-y-3 rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900">
          <h3 className="t-heading">robots.txt</h3>
          <pre className="overflow-x-auto rounded-lg bg-salt-50 p-3 font-mono text-xs dark:bg-denim-800">{s.indexing ? `User-agent: *\nAllow: /\n${s.robotsExtra.split('\n').filter((l) => /^(Disallow|Allow|Crawl-delay):/i.test(l.trim())).join('\n')}${s.robotsExtra.trim() ? '\n' : ''}Sitemap: https://${host}/sitemap.xml` : 'User-agent: *\nDisallow: /'}</pre>
          <div><Label hint="Disallow / Allow / Crawl-delay lines only">Extra rules</Label><Textarea rows={3} className="font-mono text-xs" placeholder={'Disallow: /thank-you'} value={s.robotsExtra} onChange={(e) => setS({ ...s, robotsExtra: e.target.value.slice(0, 2000) })} /></div>
        </div>
        <div className="space-y-2 rounded-2xl border border-line bg-white p-5 text-[13px] dark:border-line-dark dark:bg-denim-900">
          <h3 className="t-heading">Automatic</h3>
          <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" />XML sitemap at <code className="font-mono text-xs">/sitemap.xml</code>{biz(site).i18n.languages.length ? ' (all languages)' : ''}</p>
          <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" />Canonical URLs and hreflang on every page</p>
          <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" />schema.org data: business, products, reviews, events, FAQs, articles</p>
          <p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-600" />Open Graph & Twitter cards</p>
        </div>
        <Button className="w-full" disabled={!dirty} onClick={() => save()}>Save settings</Button>
      </div>
    </div>
  );
}

function Redirects() {
  const { s, setS, dirty, save } = useSeoDraft();
  const [row, setRow] = useState<Omit<Redirect, 'id'>>({ from: '', to: '', code: 301 });
  const add = () => {
    const err = validRedirect(row.from.trim(), row.to.trim());
    if (err) { toast.error(err); return; }
    if (s.redirects.some((r) => r.from.toLowerCase() === row.from.trim().toLowerCase())) { toast.error('There’s already a redirect for that path.'); return; }
    if (s.redirects.length >= 500) { toast.error('Up to 500 redirects per site.'); return; }
    setS({ ...s, redirects: [...s.redirects, { id: uid('rd'), from: row.from.trim(), to: row.to.trim(), code: row.code }] });
    setRow({ from: '', to: '', code: 301 });
  };
  return (
    <div className="space-y-4">
      <p className="max-w-2xl text-[13.5px] text-ink-muted">Send visitors and Google from old addresses to new ones — for example after moving from another website builder. Use <code className="font-mono text-xs">/old/*</code> to redirect a whole folder.</p>
      <form className="grid items-end gap-2 rounded-xl border border-line bg-white p-4 sm:grid-cols-[1fr_1fr_150px_auto] dark:border-line-dark dark:bg-denim-900" onSubmit={(e) => { e.preventDefault(); add(); }}>
        <div><Label>Old path</Label><Input placeholder="/old-page" value={row.from} onChange={(e) => setRow({ ...row, from: e.target.value })} data-testid="redirect-from" /></div>
        <div><Label>Redirect to</Label><Input placeholder="/new-page or https://…" value={row.to} onChange={(e) => setRow({ ...row, to: e.target.value })} data-testid="redirect-to" /></div>
        <div><Label>Type</Label><Select value={row.code} onChange={(e) => setRow({ ...row, code: Number(e.target.value) as 301 | 302 })}><option value={301}>301 Permanent</option><option value={302}>302 Temporary</option></Select></div>
        <Button type="submit" variant="secondary" icon={<Plus className="h-4 w-4" />}>Add</Button>
      </form>
      <Table head={['From', 'To', 'Type', '']}>
        {s.redirects.length === 0 && <EmptyRow cols={4} text="No redirects yet." />}
        {s.redirects.map((r) => <Row key={r.id}><Td><code className="font-mono text-xs">{r.from}</code></Td><Td><code className="font-mono text-xs">{r.to}</code></Td><Td>{r.code}</Td><Td><IconButton label="Delete redirect" onClick={() => setS({ ...s, redirects: s.redirects.filter((x) => x.id !== r.id) })}><Trash2 className="h-4 w-4" /></IconButton></Td></Row>)}
      </Table>
      <div className="flex justify-end"><Button disabled={!dirty} onClick={() => save('Redirects saved — publish to apply them live')} data-testid="save-redirects">Save redirects</Button></div>
    </div>
  );
}

const BUSINESS_TYPES = ['LocalBusiness', 'Organization', 'Store', 'Restaurant', 'CafeOrCoffeeShop', 'LodgingBusiness', 'Hotel', 'BedAndBreakfast', 'HealthAndBeautyBusiness', 'BeautySalon', 'HairSalon', 'SportsActivityLocation', 'ExerciseGym', 'MedicalBusiness', 'Dentist', 'ProfessionalService', 'LegalService', 'AccountingService', 'RealEstateAgent', 'HomeAndConstructionBusiness', 'AutomotiveBusiness', 'AutoRepair', 'TravelAgency', 'EducationalOrganization', 'School', 'Church', 'PlaceOfWorship', 'EventVenue', 'NGO'];

function Business() {
  const { s, setS, dirty, save } = useSeoDraft();
  const b = s.business;
  const upB = (patch: Partial<SiteSEO['business']>) => setS({ ...s, business: { ...b, ...patch } });
  const upS = (patch: Partial<SiteSEO['social']>) => setS({ ...s, social: { ...s.social, ...patch } });
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3 rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900">
        <h3 className="t-heading">Business details</h3>
        <p className="text-xs text-ink-faint">Shown to Google as structured data so you can appear in local results, Maps and knowledge panels.</p>
        <div><Label>Business type</Label><Select value={b.type} onChange={(e) => upB({ type: e.target.value })}>{BUSINESS_TYPES.map((t) => <option key={t} value={t}>{t.replace(/([a-z])([A-Z])/g, '$1 $2')}</option>)}</Select></div>
        <div className="grid grid-cols-2 gap-2"><div><Label>Phone</Label><Input value={b.phone} onChange={(e) => upB({ phone: e.target.value })} placeholder="+27 53 000 0000" /></div><div><Label>Email</Label><Input type="email" value={b.email} onChange={(e) => upB({ email: e.target.value })} /></div></div>
        <div><Label>Street address</Label><Input value={b.street} onChange={(e) => upB({ street: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-2"><div><Label>City / town</Label><Input value={b.city} onChange={(e) => upB({ city: e.target.value })} /></div><div><Label>Province / region</Label><Input value={b.region} onChange={(e) => upB({ region: e.target.value })} /></div></div>
        <div className="grid grid-cols-3 gap-2"><div><Label>Postal code</Label><Input value={b.postalCode} onChange={(e) => upB({ postalCode: e.target.value })} /></div><div><Label>Country</Label><Input maxLength={2} value={b.country} onChange={(e) => upB({ country: e.target.value.toUpperCase() })} /></div><div><Label hint="e.g. RR">Price range</Label><Input value={b.priceRange} onChange={(e) => upB({ priceRange: e.target.value.slice(0, 10) })} /></div></div>
        <div className="grid grid-cols-2 gap-2"><div><Label hint="optional">Latitude</Label><Input value={b.latitude ?? ''} onChange={(e) => upB({ latitude: e.target.value.replace(/[^\d.-]/g, '') })} /></div><div><Label hint="optional">Longitude</Label><Input value={b.longitude ?? ''} onChange={(e) => upB({ longitude: e.target.value.replace(/[^\d.-]/g, '') })} /></div></div>
      </div>
      <div className="space-y-4">
        <div className="space-y-3 rounded-2xl border border-line bg-white p-5 dark:border-line-dark dark:bg-denim-900">
          <h3 className="t-heading">Social profiles</h3>
          <p className="text-xs text-ink-faint">Linked from your structured data so Google connects your profiles to your site.</p>
          {(['facebook', 'instagram', 'linkedin', 'twitter'] as const).map((k) => <div key={k}><Label>{k === 'twitter' ? 'X (Twitter)' : k[0].toUpperCase() + k.slice(1)}</Label><Input placeholder={`https://${k === 'twitter' ? 'x' : k}.com/yourbusiness`} value={s.social[k]} onChange={(e) => upS({ [k]: e.target.value } as any)} /></div>)}
        </div>
        <a href="https://search.google.com/test/rich-results" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[13px] font-medium text-ink underline decoration-line-strong underline-offset-[3px] dark:text-white">Test with Google’s Rich Results tool <ExternalLink className="h-3 w-3" /></a>
        <Button className="w-full" disabled={!dirty} onClick={() => save('Business details saved')}>Save details</Button>
      </div>
    </div>
  );
}
