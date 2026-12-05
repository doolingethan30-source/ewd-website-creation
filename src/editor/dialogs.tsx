'use client';
import { Check, Copy, ExternalLink, Globe, History, Loader2, Rocket, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { slugify } from '@/core/factory';
import type { SiteVersion } from '@/core/types';
import { repo } from '@/data';
import { env } from '@/lib/env';
import { useNav } from '@/lib/nav';
import { openLiveSite } from '@/lib/live-site';
import { Badge, Button, Input, Label, Modal, Spinner, cn, confirmDialog, timeAgo, toast } from '@/ui/kit';
import { useSession } from '@/ui/brand';
import { sampleContentLeft, type SampleContent } from '@/core/templates/sample';
import { useEditor } from './store';

export function liveUrl(slug: string) {
  return `https://${slug}.${env.rootDomain}`;
}

export function PublishDialog({ open, onClose, onPublished }: { open: boolean; onClose: () => void; onPublished: () => void }) {
  const site = useEditor((s) => s.site)!;
  const patchSite = useEditor((s) => s.patchSite);
  const nav = useNav();
  const [slug, setSlug] = useState(site.slug);
  const [avail, setAvail] = useState<boolean | null>(true);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const plan = useSession((s) => s.user?.plan ?? 'free');
  const [premiumNote, setPremiumNote] = useState<string | null>(null);
  const [sample, setSample] = useState<SampleContent | null>(null);
  useEffect(() => { if (open) { setSlug(site.slug); setDone(false); } }, [open, site.slug]);
  useEffect(() => { if (!open || !site.templateId) return setPremiumNote(null); Promise.all([repo.getTemplate(site.templateId, { includeDrafts: true }), import('@/data/templates')]).then(([t, { premiumPublishBlock }]) => { setPremiumNote(premiumPublishBlock(plan, t)); setSample(sampleContentLeft(site, t as any)); }).catch(() => {}); }, [open, site.templateId, plan]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (slug === site.slug) return setAvail(true);
    setAvail(null);
    const t = setTimeout(() => repo.isSlugAvailable(slug, site.id).then(setAvail), 350);
    return () => clearTimeout(t);
  }, [slug, site.slug, site.id]);

  const publish = async () => {
    setBusy(true);
    try {
      const next = slug !== site.slug ? { ...site, slug } : site;
      if (slug !== site.slug) patchSite({ slug }, 'Change address');
      const published = await repo.publishSite(next);
      patchSite({ status: published.status, publishedAt: published.publishedAt }, 'Publish');
      setDone(true);
      onPublished();
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const url = liveUrl(slug);
  return (
    <Modal open={open} onClose={onClose} title={done ? 'Your site is live 🎉' : site.status === 'published' ? 'Update your live site' : 'Publish your site'} description={done ? 'Changes are now visible to visitors.' : 'Choose your free EWD address. You can connect your own domain any time.'}>
      {done ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm dark:border-emerald-500/30 dark:bg-emerald-500/10">
            <Check className="h-4 w-4 text-emerald-600" /><span className="flex-1 truncate font-medium">{site.customDomain?.status === 'active' ? site.customDomain.domain : url.replace('https://', '')}</span>
            <button className="text-emerald-700" onClick={() => navigator.clipboard?.writeText(url).then(() => toast('Link copied')).catch(() => {})} aria-label="Copy"><Copy className="h-4 w-4" /></button>
          </div>
          <div className="flex gap-2">
            <Button onClick={() => openLiveSite(nav, url.replace(/^https?:\/\//, '').replace(/\/$/, ''), slug)} icon={<ExternalLink className="h-4 w-4" />}>View live site</Button>
            <Button variant="secondary" onClick={() => nav.navigate(`/dashboard/sites/${site.id}`)} icon={<Globe className="h-4 w-4" />}>Connect a domain</Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <Label>Site address</Label>
            <div className="flex items-center overflow-hidden rounded-lg border border-line focus-within:border-denim-400 focus-within:ring-4 focus-within:ring-denim-500/[.12] dark:border-line-dark-strong">
              <span className="pl-3 text-sm text-ink-faint">https://</span>
              <input className="h-10 min-w-0 flex-1 bg-transparent px-1 text-sm outline-none" value={slug} onChange={(e) => setSlug(slugify(e.target.value))} />
              <span className="pr-3 text-sm text-ink-faint">.{env.rootDomain}</span>
            </div>
            <p className={cn('mt-1.5 text-xs', avail === false ? 'text-red-600' : 'text-ink-faint')}>{avail === null ? 'Checking…' : avail ? 'This address is available.' : 'That address is taken — try another.'}</p>
          </div>
          {site.customDomain && <div className="flex items-center gap-2 text-sm"><Globe className="h-4 w-4 text-ink-faint" />{site.customDomain.domain}<Badge tone={site.customDomain.status === 'active' ? 'success' : 'warning'}>{site.customDomain.status}</Badge></div>}
          {sample && sample.total > 0 && (
            <div className="rounded-lg bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200" data-testid="sample-note">
              <strong>Replace the sample content first.</strong> Your site still shows the template’s example {[sample.testimonials && `reviews (${sample.testimonials})`, sample.stats && `figures (${sample.stats})`, sample.logos && `client logos (${sample.logos})`].filter(Boolean).join(', ')}. Swap them for your own real ones — or hide those sections — so visitors only see true claims about your business.
            </div>
          )}
          {premiumNote && <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-500/10 dark:text-amber-200" data-testid="premium-note">{premiumNote} <button className="font-semibold underline" onClick={() => nav.navigate('/dashboard/billing')}>See plans</button></div>}
          <div className="rounded-lg bg-salt p-3 text-xs text-ink-muted dark:bg-denim-800 dark:text-denim-300">Publishing creates a snapshot. Keep editing safely — visitors only see changes after you publish again.</div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={onClose}>Cancel</Button>
            <Button onClick={publish} loading={busy} disabled={!avail || !!premiumNote} icon={<Rocket className="h-4 w-4" />}>{site.status === 'published' ? 'Publish changes' : 'Publish now'}</Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

export function VersionsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const site = useEditor((s) => s.site)!;
  const replaceSite = useEditor((s) => s.replaceSite);
  const [items, setItems] = useState<SiteVersion[] | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setItems(null); repo.listVersions(site.id).then(setItems).catch((e) => { toast.error(e.message); setItems([]); }); } }, [open, site.id]);
  const save = async () => {
    setBusy(true);
    try { await repo.createVersion(site, 'Manual checkpoint', 'manual'); setItems(await repo.listVersions(site.id)); toast.success('Checkpoint saved'); } finally { setBusy(false); }
  };
  const restore = async (v: SiteVersion) => {
    if (!(await confirmDialog({ title: 'Restore this version?', body: `Your site will return to how it was ${timeAgo(v.createdAt)}. You can undo this.`, confirmLabel: 'Restore' }))) return;
    replaceSite({ ...v.snapshot, id: site.id, slug: site.slug, status: site.status, publishedAt: site.publishedAt, customDomain: site.customDomain }, 'Restore version');
    toast.success('Version restored');
    onClose();
  };
  const icon = (k: SiteVersion['kind']) => (k === 'publish' ? <Rocket className="h-3.5 w-3.5" /> : k === 'ai' ? <Sparkles className="h-3.5 w-3.5" /> : <History className="h-3.5 w-3.5" />);
  return (
    <Modal open={open} onClose={onClose} title="Version history" description="Every publish, AI edit and checkpoint is saved automatically." footer={<Button variant="secondary" loading={busy} onClick={save}>Save checkpoint now</Button>}>
      {items === null ? <div className="flex justify-center py-8"><Spinner /></div> : items.length === 0 ? <p className="py-6 text-center text-sm text-ink-faint">No versions yet.</p> : (
        <ol className="relative space-y-1 border-l border-line pl-4 dark:border-line-dark-strong">
          {items.map((v) => (
            <li key={v.id} className="group relative flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-salt dark:hover:bg-denim-800">
              <span className={cn('absolute -left-[25px] flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-white dark:ring-denim-900', v.kind === 'publish' ? 'bg-emerald-500 text-white' : v.kind === 'ai' ? 'bg-kumquat text-stealth' : 'bg-denim-100 text-ink-soft')}>{icon(v.kind)}</span>
              <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{v.label}</div><div className="text-xs text-ink-faint">{timeAgo(v.createdAt)} · {v.snapshot.pages.length} pages</div></div>
              <Button size="xs" variant="secondary" className="opacity-0 group-hover:opacity-100" icon={<RotateCcw className="h-3 w-3" />} onClick={() => restore(v)}>Restore</Button>
            </li>
          ))}
        </ol>
      )}
    </Modal>
  );
}

export function SavingIndicator({ state }: { state: 'saved' | 'saving' | 'dirty' | 'error' }) {
  return (
    <span className="hidden items-center gap-1.5 text-xs text-ink-faint md:flex">
      {state === 'saving' ? <><Loader2 className="h-3 w-3 animate-spin" />Saving…</> : state === 'dirty' ? <><span className="h-1.5 w-1.5 rounded-full bg-amber-400" />Unsaved</> : state === 'error' ? <><span className="h-1.5 w-1.5 rounded-full bg-red-500" />Save failed</> : <><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />Saved</>}
    </span>
  );
}
