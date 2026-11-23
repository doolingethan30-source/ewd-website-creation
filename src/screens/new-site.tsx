'use client';
import { ArrowLeft, ArrowRight, Check, FileText, LayoutTemplate, Wand2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { blankSite, buildSiteFromPreset } from '@/core/factory';
import { PRESETS, presetById } from '@/core/presets';
import { repo } from '@/data';
import { useNav } from '@/lib/nav';
import { RequireAuth, Logo, useSession } from '@/ui/brand';
import { applyOps } from '@/core/ops';
import { resolveTemplateId } from '@/core/templates';
import { TemplateBadges, TemplatePicker, TemplatePreview, TemplateThumb, useTemplateLibrary } from './templates';
import { openSignup } from '@/ui/guest';
import { Badge, Button, Input, Label, Textarea, cn, confirmDialog, toast } from '@/ui/kit';
import { PLANS, limitsFor } from '@/core/plans';
import type { Site } from '@/core/types';
import { SiteThumb } from './site-thumb';
import { loadJob, newJob, runPipeline, saveJob, type GenJob, type Progress } from '@/core/gen/pipeline';
import { DIRECTIONS } from '@/core/design';
import { renderCheck } from './render-check';
import { cleanHints, type GenHints } from '@/core/gen/hints';
import { AIComposer, NO_ASSETS, type GenAssets } from './new-site-ai';

export default function NewSiteScreen({ templateId }: { templateId?: string }) {
  return <RequireAuth><NewSite templateId={templateId} /></RequireAuth>;
}

function NewSite({ templateId: rawTemplateId }: { templateId?: string }) {
  const templateId = resolveTemplateId(rawTemplateId);
  const nav = useNav();
  const refresh = useSession((s) => s.refresh);
  const set = useSession((s) => s.set);
  const user = useSession((s) => s.user)!;
  const [mode, setMode] = useState<'ai' | 'template' | 'blank'>(templateId ? 'template' : 'ai');
  const [prompt, setPrompt] = useState('');
  const [hints, setHints] = useState<GenHints>({});
  const [assets, setAssets] = useState<GenAssets>(NO_ASSETS);
  const promptRef = useRef<HTMLTextAreaElement>(null);
  const [generating, setGenerating] = useState(false);
  const { list: library, load: loadLibrary } = useTemplateLibrary();
  useEffect(() => { loadLibrary(); }, [loadLibrary]);
  const [tpl, setTpl] = useState<string | null>(templateId ?? null);
  const selectedT = library?.find((t) => t.id === tpl) ?? null;
  const [brief, setBrief] = useState('');
  const [previewId, setPreviewId] = useState<string | null>(null);
  const briefRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { try { if (templateId && sessionStorage.getItem('ewd:tpl-ai') === templateId) { sessionStorage.removeItem('ewd:tpl-ai'); setTimeout(() => briefRef.current?.focus(), 400); } } catch { /* ignore */ } }, [templateId]);
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [busy, setBusy] = useState(false);

  const [existing, setExisting] = useState<{ id: string; name: string } | null>(null);
  useEffect(() => { if (user.isGuest) repo.listSites().then((l) => l[0] && setExisting({ id: l[0].id, name: l[0].name })).catch(() => {}); }, [user.isGuest]);
  useEffect(() => {
    try { const p = sessionStorage.getItem('ewd:pending-prompt'); if (p) { setPrompt(p); sessionStorage.removeItem('ewd:pending-prompt'); } } catch { /* ignore */ }
  }, []);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [job, setJob] = useState<GenJob | null>(null);
  const [genError, setGenError] = useState('');
  const [pending, setPending] = useState<GenJob | null>(null);
  useEffect(() => { const j = loadJob(); if (j && j.status !== 'done' && j.ownerId === user.id) setPending(j); }, [user.id]);


  // Plan limit: check BEFORE any AI work or credits, and offer a clear way forward.
  const [limitGate, setLimitGate] = useState<{ sites: Site[]; then: () => void } | null>(null);
  const withinSiteLimit = async (then: () => void): Promise<boolean> => {
    if (user.isGuest) return true; // guests have their own one-project flow above
    const max = limitsFor(user).sites;
    const sites = await repo.listSites().catch(() => [] as Site[]);
    if (sites.length < max) return true;
    setLimitGate({ sites, then });
    return false;
  };
  const replaceExisting = async (sites: Site[]): Promise<boolean> => {
    const max = limitsFor(user).sites;
    const victims = [...sites].sort((a, b) => (a.updatedAt ?? '').localeCompare(b.updatedAt ?? '')).slice(0, sites.length - max + 1);
    const names = victims.map((v) => `“${v.name}”`).join(', ');
    if (!(await confirmDialog({ title: `Replace ${names}?`, body: `Your ${PLANS[user.plan].name} plan includes ${max} website${max > 1 ? 's' : ''}. ${names} will be deleted permanently${victims.some((v) => v.status === 'published') ? ' and taken offline' : ''} to make room. This can’t be undone.`, confirmLabel: 'Delete and continue', danger: true }))) return false;
    for (const v of victims) await repo.deleteSite(v.id);
    refresh();
    return true;
  };

  /** Logo goes into the site header; photos are saved to the user's media library (usable on every site). */
  const attachAssets = async (site: Site): Promise<Site> => {
    if (!assets.logo && !assets.photos.length) return site;
    let out = site; const failed: string[] = [];
    if (assets.logo) {
      try {
        const m = await repo.uploadMedia(assets.logo);
        const next = structuredClone(out);
        next.pages.forEach((pg) => pg.blocks.forEach((b) => { if (b.type === 'navbar') b.props.logo = m.url; }));
        out = await repo.saveSite(next);
      } catch (e: any) { failed.push(`logo (${e?.message ?? 'upload failed'})`); }
    }
    for (const f of assets.photos) { try { await repo.uploadMedia(f); } catch (e: any) { failed.push(`${f.name} (${e?.message ?? 'upload failed'})`); } }
    if (failed.length) toast(`Your site is ready. Some uploads were skipped: ${failed.join('; ')}`);
    return out;
  };

  const generate = async (resume?: GenJob) => {
    if (!resume && prompt.trim().length < 8) return toast.error('Tell us a bit more about your business (a sentence is perfect).');
    if (!resume && !(await withinSiteLimit(() => generate()))) return;
    const j = resume ?? newJob(prompt, user.id, cleanHints(hints));
    setJob({ ...j }); setGenError(''); setGenerating(true); setPending(null);
    try {
      const { site, report } = await runPipeline(j, {
        strategy: (p) => repo.aiStrategy(p),
        page: (r) => repo.aiPage(r),
        save: saveJob,
        onProgress: (p, jj) => { setProgress(p); setJob({ ...jj }); },
      });
      refresh();
      setProgress({ stage: 'review', detail: 'Rendering every page at phone, tablet and desktop size' });
      const rc = await renderCheck(site);
      report.checks.push(rc.check);
      let created = await repo.createSite(rc.site);
      created = await attachAssets(created);
      repo.createVersion(created, 'Generated with AI', 'ai').catch(() => {});
      try { sessionStorage.setItem(`ewd:gen-report:${created.id}`, JSON.stringify({ report, engine: j.engine, direction: j.plan?.direction, rationale: j.plan?.rationale, assumptions: j.brief?.assumptions ?? [], pages: created.pages.length })); } catch { /* ignore */ }
      saveJob(null);
      toast.success(j.engine === 'claude' ? 'Your site is ready — designed and written with Claude.' : 'Your site is ready! (Built-in engine — connect Claude for fully custom copy.)');
      nav.navigate(`/editor/${created.id}`, { replace: true });
    } catch (e: any) {
      setGenError(e?.message ?? 'Something went wrong.');
      setJob(loadJob());
      if (/credits|account/i.test(e?.message ?? '') && !j.charged) { toast.error(e.message); setGenerating(false); }
    }
  };

  const createFrom = async (kind: 'template' | 'blank') => {
    if (!(await withinSiteLimit(() => createFrom(kind)))) return;
    setBusy(true);
    try {
      if (kind === 'template') {
        if (!tpl) { setBusy(false); return toast.error('Choose a template first.'); }
        let created = await repo.useTemplate(tpl, { name: name.trim() || undefined, location: location.trim() || undefined, description: brief.trim() || undefined });
        if (brief.trim()) {
          try {
            const { result } = await repo.aiEdit({ site: created, pageId: created.pages[0].id, instruction: `Adapt this template to my business: ${brief.trim()}` });
            const applied = applyOps(created, result.ops).site;
            created = await repo.saveSite(applied);
            toast.success(result.summary || 'Template personalised with AI.');
          } catch (e: any) { toast(e.message ? `Template created. AI personalisation skipped: ${e.message}` : 'Template created.'); }
        }
        refresh();
        nav.navigate(`/editor/${created.id}`, { replace: true });
        return;
      }
      const created = await repo.createSite(blankSite(user.id, name || 'My new site'));
      nav.navigate(`/editor/${created.id}`, { replace: true });
    } catch (e: any) { toast.error(e.message); setBusy(false); }
  };

  if (limitGate && !generating) {
    const max = limitsFor(user).sites;
    const first = limitGate.sites[0];
    return (
      <div className="flex min-h-screen items-center justify-center bg-salt px-6 dark:bg-denim-950">
        <div className="w-full max-w-lg rounded-3xl border border-line bg-white p-8 text-center shadow-lift dark:border-line-dark dark:bg-denim-900" data-testid="site-limit">
          <Logo className="mx-auto mb-6 justify-center text-ink dark:text-white" />
          <h1 className="t-display text-[30px] leading-tight">You’ve used your {max === 1 ? 'website' : `${max} websites`}</h1>
          <p className="mt-2 text-sm text-ink-muted dark:text-denim-300">Your {PLANS[user.plan].name} plan includes {max} website{max > 1 ? 's' : ''}{max === 1 && first ? <> — you already have <b>{first.name}</b></> : ''}. Nothing has been generated and no credits were used.</p>
          <div className="mt-6 flex flex-col gap-2">
            <Button onClick={() => nav.navigate('/dashboard/billing')}>Upgrade for more websites</Button>
            {max === 1 && first && <Button variant="secondary" onClick={() => nav.navigate(`/editor/${first.id}`)}>Keep editing {first.name}</Button>}
            <Button variant="ghost" className="!text-red-600" onClick={async () => { const g = limitGate; if (await replaceExisting(g.sites)) { setLimitGate(null); g.then(); } }}>Replace {max === 1 && first ? first.name : 'my oldest website'} with a new one</Button>
          </div>
          <button className="mt-5 text-xs text-ink-faint underline hover:text-ink-soft" onClick={() => setLimitGate(null)}>Back</button>
        </div>
      </div>
    );
  }

  if (existing && !generating) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-salt px-6 dark:bg-denim-950">
        <div className="w-full max-w-lg rounded-3xl border border-line bg-white p-8 text-center shadow-lift dark:border-line-dark dark:bg-denim-900" data-testid="guest-resume">
          <Logo className="mx-auto mb-6 justify-center text-ink dark:text-white" />
          <h1 className="t-display text-[32px] leading-tight">Your project is safe</h1>
          <p className="mt-2 text-sm text-ink-muted dark:text-denim-300">Guests can build one website at a time. Continue <b>{existing.name}</b>, or create a free account to save it and build more.</p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button onClick={() => nav.navigate(`/editor/${existing.id}`)}>Continue {existing.name}</Button>
            <Button variant="secondary" onClick={() => openSignup({ reason: 'save', then: () => setExisting(null) })}>Create free account</Button>
          </div>
          <button className="mt-5 text-xs text-ink-faint underline hover:text-ink-soft" onClick={async () => { await repo.discardGuest(); set(await repo.ensureGuest()); setExisting(null); toast.success('Started fresh.'); }}>Discard it and start over</button>
        </div>
      </div>
    );
  }

  if (generating) return <GeneratingScreen prompt={job?.prompt ?? prompt} job={job} progress={progress} error={genError} onRetry={() => { const j = loadJob(); if (j) generate(j); }} onUpgrade={() => nav.navigate('/dashboard/billing')} onReplace={async () => { const sites = await repo.listSites().catch(() => [] as Site[]); if (await replaceExisting(sites)) { const j = loadJob(); if (j) generate(j); } }} onCancel={() => { saveJob(null); setGenerating(false); setGenError(''); }} />;

  return (
    <div className="min-h-screen bg-salt text-ink dark:bg-denim-950 dark:text-salt">
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line/70 bg-salt/85 px-5 backdrop-blur sm:px-8 dark:border-white/[.06] dark:bg-stealth/85">
        <button onClick={() => nav.navigate('/dashboard')} className="flex items-center gap-2 text-sm text-ink-muted transition hover:text-ink dark:hover:text-white"><ArrowLeft className="h-4 w-4" /><span className="max-sm:sr-only">Dashboard</span></button>
        <Logo className="text-ink dark:text-white" />
        <span className="w-20 max-sm:w-4" />
      </header>
      <main className={cn('mx-auto px-5 pb-20 pt-10 sm:pt-14', mode === 'ai' ? 'max-w-6xl' : 'max-w-5xl')}>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div className="min-w-0">
            <div className="t-eyebrow mb-2.5 flex items-center gap-2 text-ink-faint dark:text-denim-300"><span className="h-px w-5 bg-kumquat-700 dark:bg-kumquat" />New website</div>
            <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-.03em] sm:text-[38px]">What are we building today?</h1>
            <p className="mt-2.5 max-w-lg text-[14.5px] leading-relaxed text-ink-muted dark:text-denim-300">Describe it and AI designs and writes it, start from a template, or begin blank. Every option gives you a fully editable site.</p>
          </div>
          <div className="inline-flex w-full rounded-xl bg-denim-900/[.05] p-0.5 sm:w-auto dark:bg-white/[.06]" role="tablist" aria-label="How to start">
            {([['ai', 'Describe with AI', Wand2], ['template', 'Use a template', LayoutTemplate], ['blank', 'Start blank', FileText]] as const).map(([k, l, I]) => (
              <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={cn('flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-[10px] px-3.5 py-2 text-[13px] font-medium transition-all duration-200 sm:flex-none', mode === k ? 'bg-white text-ink shadow-[0_1px_2px_rgba(11,23,38,.12)] dark:bg-white/[.14] dark:text-white dark:shadow-none' : 'text-ink-muted hover:text-ink dark:text-denim-300 dark:hover:text-white')}><I className="h-4 w-4" /><span className={cn(mode !== k && 'max-sm:sr-only')}>{l}</span></button>
            ))}
          </div>
        </div>

        {mode === 'ai' && pending && (
          <div className="mt-8 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 text-[13.5px] dark:border-white/10 dark:bg-white/[.03]" data-testid="resume-generation">
            <span className="min-w-0 flex-1"><b>Unfinished generation:</b> “{pending.prompt.slice(0, 70)}{pending.prompt.length > 70 ? '…' : ''}” — {Object.keys(pending.aiPages).length ? `${Object.keys(pending.aiPages).length} page${Object.keys(pending.aiPages).length > 1 ? 's' : ''} already written` : 'plan saved'}. Resume without using more credits.</span>
            <Button size="sm" variant="ghost" onClick={() => { saveJob(null); setPending(null); }}>Discard</Button>
            <Button size="sm" onClick={() => generate(pending)}>Resume</Button>
          </div>
        )}
        {mode === 'ai' && <AIComposer user={user} prompt={prompt} setPrompt={setPrompt} hints={hints} setHints={setHints} assets={assets} setAssets={setAssets} onGenerate={() => generate()} textareaRef={promptRef} />}
        {mode === 'ai' && repo.mode === 'demo' && <p className="mt-8 max-w-2xl rounded-xl border border-line bg-white p-4 text-xs text-ink-muted dark:border-white/10 dark:bg-white/[.03] dark:text-denim-300"><Badge tone="accent">Demo</Badge> Without a Claude API key, EWD uses its built-in engine (industry detection + professional templates). With your key, Claude writes fully bespoke structure and copy.</p>}

        {mode === 'template' && (
          <div className="mt-10 grid gap-8 animate-fade-up lg:grid-cols-[1fr_360px]">
            <TemplatePicker selected={tpl} onSelect={setTpl} onPreview={setPreviewId} />
            <div className="lg:sticky lg:top-6 lg:self-start">
              {selectedT ? (
                <div className="rounded-2xl bg-white p-5 shadow-soft dark:bg-denim-900" data-testid="use-template-panel">
                  <div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">Personalise “{selectedT.name}”</h3><p className="text-xs text-ink-faint">{selectedT.category} · {selectedT.pageTitles.length} pages</p></div><TemplateBadges t={selectedT} /></div>
                  <div className="mt-4 overflow-hidden rounded-xl border border-line dark:border-line-dark"><TemplateThumb id={selectedT.id} ratio={0.62} /></div>
                  <div className="mt-4 space-y-3">
                    <div><Label htmlFor="tpl-name">Business name</Label><Input id="tpl-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={selectedT.defaultName} /></div>
                    <div><Label htmlFor="tpl-loc" hint="optional">Town or city</Label><Input id="tpl-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Kimberley" /></div>
                    <div><Label htmlFor="tpl-ai" hint="optional · AI">Tell AI about your business</Label><Textarea id="tpl-ai" ref={briefRef} rows={3} value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="e.g. A family-run bakery in Kimberley known for sourdough and wedding cakes." /><p className="mt-1 text-[11px] text-ink-faint">AI adapts the copy to your business. The design and layout stay as they are{brief.trim() ? ' · uses 2 AI credits' : ''}.</p></div>
                  </div>
                  <p className="mt-3 text-xs text-ink-faint">Pages: {selectedT.pageTitles.join(', ')}</p>
                  {selectedT.premium && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-500/10 dark:text-amber-200">Premium template: free to build and edit. Publishing needs Starter or higher — you’ll never be charged without choosing a plan.</p>}
                  <div className="mt-4 flex gap-2"><Button variant="secondary" onClick={() => setPreviewId(selectedT.id)}>Preview</Button><Button className="flex-1" size="lg" loading={busy} onClick={() => createFrom('template')} data-testid="use-template">Use this template <ArrowRight className="h-4 w-4" /></Button></div>
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-line p-8 text-center text-sm text-ink-faint dark:border-line-dark">Choose a template to personalise it. You can preview any template in full first.</div>
              )}
            </div>
          </div>
        )}
        {previewId && <TemplatePreview id={previewId} onClose={() => setPreviewId(null)} onUse={() => { setTpl(previewId); setPreviewId(null); setMode('template'); }} onAI={() => { setTpl(previewId); setPreviewId(null); setMode('template'); setTimeout(() => briefRef.current?.focus(), 50); }} />}

        {mode === 'blank' && (
          <div className="mx-auto mt-10 max-w-md animate-fade-up rounded-2xl bg-white p-6 shadow-soft dark:bg-denim-900">
            <Label>Site name</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="My new site" autoFocus />
            <p className="mt-2 text-xs text-ink-faint">Starts with a navigation bar, a hero and a footer — add everything else from the section library.</p>
            <Button className="mt-5 w-full" size="lg" loading={busy} onClick={() => createFrom('blank')}>Open the editor <ArrowRight className="h-4 w-4" /></Button>
          </div>
        )}
      </main>
    </div>
  );
}

const STAGES: { id: Progress['stage']; label: string; done: string }[] = [
  { id: 'understand', label: 'Understanding your business', done: 'Brief written' },
  { id: 'direct', label: 'Choosing an art direction & planning pages', done: 'Direction & sitemap set' },
  { id: 'pages', label: 'Designing and writing every page', done: 'All pages written' },
  { id: 'review', label: 'Quality review & responsive check', done: 'Reviewed' },
];

function GeneratingScreen({ prompt, job, progress, error, onRetry, onCancel, onUpgrade, onReplace }: { prompt: string; job: GenJob | null; progress: Progress | null; error: string; onRetry: () => void; onUpgrade?: () => void; onReplace?: () => void; onCancel: () => void }) {
  const order = STAGES.map((s) => s.id);
  const current = progress ? order.indexOf(progress.stage) : 0;
  const plan = job?.plan, brief = job?.brief;
  const dir = plan ? DIRECTIONS.find((d) => d.id === plan.direction) : undefined;
  return (
    <div className="min-h-screen bg-denim-950 px-6 py-14 text-white">
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          <div className="t-eyebrow text-white/50">{job?.engine === 'claude' ? 'Generating with Claude' : job?.engine === 'local' ? 'Generating with the built-in engine' : 'Starting'}</div>
          <h1 className="t-display mt-3 text-[44px] leading-[1.05]">{error ? 'Generation paused' : 'Building your website…'}</h1>
          <p className="mt-3 line-clamp-2 max-w-xl text-[15px] text-white/60">“{prompt}”</p>
          <ol className="mt-10 space-y-4" data-testid="gen-stages">
            {STAGES.map((s, i) => {
              const state = error && i === current ? 'error' : i < current || (i === current && job?.status === 'done') ? 'done' : i === current ? 'active' : 'todo';
              return (
                <li key={s.id} className={cn('flex items-start gap-3 text-[14.5px] transition-opacity', state === 'todo' && 'opacity-35')} data-state={state}>
                  <span className={cn('mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs', state === 'done' ? 'border-white bg-white text-denim-900' : state === 'active' ? 'border-kumquat text-kumquat' : state === 'error' ? 'border-red-400 text-red-300' : 'border-white/25')}>{state === 'done' ? <Check className="h-3.5 w-3.5" /> : state === 'error' ? '!' : i + 1}</span>
                  <div>
                    <div className="font-medium">{state === 'done' ? s.done : s.label}</div>
                    {state === 'active' && progress && <div className="mt-0.5 text-[13px] text-white/55">{progress.detail}{progress.pageCount ? ` · page ${(progress.pageIndex ?? 0) + 1} of ${progress.pageCount}` : ''}</div>}
                    {s.id === 'pages' && progress?.pageCount && state === 'active' && <div className="mt-2 h-1 w-56 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-kumquat transition-all duration-500" style={{ width: `${(((progress.pageIndex ?? 0) + 0.5) / progress.pageCount) * 100}%` }} /></div>}
                  </div>
                </li>
              );
            })}
          </ol>
          {error && (
            <div className="mt-8 max-w-xl rounded-xl border border-red-400/30 bg-red-500/10 p-4 text-[14px]" role="alert" data-testid="gen-error">
              {/plan allows|site limit/i.test(error) ? <>
                <p className="font-medium">Your website is ready — but your plan’s website limit is full.</p>
                <p className="mt-1 text-[13px] text-white/60">Everything that was generated is saved. Upgrade, or replace your existing website, and we’ll finish without using more credits.</p>
                <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="accent" onClick={onUpgrade}>Upgrade plan</Button><Button size="sm" variant="secondary" onClick={onReplace}>Replace my existing website</Button><Button size="sm" variant="ghost" className="!text-white/70" onClick={onRetry}>Retry</Button></div>
              </> : <>
                <p>{error}</p>
                <p className="mt-1 text-[13px] text-white/60">{job?.brief ? 'Your brief and any finished pages are saved — retrying continues where it stopped and doesn’t use more credits.' : 'Nothing was lost. Try again in a moment.'}</p>
                <div className="mt-3 flex gap-2"><Button size="sm" variant="accent" onClick={onRetry}>Retry</Button><Button size="sm" variant="ghost" className="!text-white/70" onClick={onCancel}>Back</Button></div>
              </>}
            </div>
          )}
        </div>
        <aside className={cn('rounded-2xl border border-white/10 bg-white/[.04] p-6 transition-opacity duration-500', brief ? 'opacity-100' : 'opacity-0')} data-testid="creative-brief">
          {brief && plan && <>
            <div className="t-label text-white/45">Creative brief</div>
            <div className="mt-3 text-[20px] font-semibold">{brief.name}</div>
            <div className="text-[13px] text-white/55">{brief.businessType}{brief.location ? ` · ${brief.location}` : ''}</div>
            <dl className="mt-5 space-y-3 text-[13px]">
              <div><dt className="text-white/45">Audience</dt><dd className="mt-0.5">{brief.audience}</dd></div>
              <div><dt className="text-white/45">Goals</dt><dd className="mt-0.5">{brief.objectives.join(' · ')}</dd></div>
              <div><dt className="text-white/45">Art direction</dt><dd className="mt-0.5"><b>{dir?.name ?? plan.direction}</b> — {plan.rationale.replace(/^[^:]*:\s*/, '')}</dd></div>
            </dl>
            <div className="mt-5 flex gap-1.5">{(['primary', 'accent', 'background', 'surface', 'text'] as const).map((k) => <span key={k} title={`${k} ${plan.design.palette[k]}`} className="h-8 flex-1 rounded-md ring-1 ring-white/15" style={{ background: plan.design.palette[k] }} />)}</div>
            <div className="mt-2 text-[12px] text-white/55">{plan.design.headingFont} + {plan.design.bodyFont}</div>
            <div className="mt-5 t-label text-white/45">Pages</div>
            <ul className="mt-2 space-y-1.5 text-[13px]">{plan.pages.map((p, i) => { const done = job?.engine === 'claude' ? !!job.aiPages[i] || job.fallbackPages.includes(i) : current > 2 || (current === 2 && (progress?.pageIndex ?? -1) >= i); return <li key={p.path} className="flex items-center gap-2"><span className={cn('flex h-4 w-4 items-center justify-center rounded-full', done ? 'bg-white text-denim-900' : 'ring-1 ring-white/25')}>{done && <Check className="h-2.5 w-2.5" />}</span><span>{p.title}</span><span className="truncate text-white/40">— {p.purpose}</span></li>; })}</ul>
            {brief.assumptions.length > 0 && <><div className="mt-5 t-label text-white/45">Assumptions</div><ul className="mt-2 list-disc space-y-1 pl-4 text-[12.5px] text-white/60">{brief.assumptions.slice(0, 4).map((a) => <li key={a}>{a}</li>)}</ul></>}
          </>}
        </aside>
      </div>
    </div>
  );
}
