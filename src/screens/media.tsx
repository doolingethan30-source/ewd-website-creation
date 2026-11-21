'use client';
import { ArrowDownAZ, Check, ChevronLeft, ChevronRight, Copy, Download, ExternalLink, File as FileIcon, FileText, Folder, FolderInput, FolderPlus, Images, LayoutGrid, Music, Pencil, Play, Rows3, Search, Trash2, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import type { MediaAsset, UsageSummary } from '@/core/types';
import { repo } from '@/data';
import { useSession } from '@/ui/brand';
import { Link } from '@/lib/nav';
import { Button, Input, Label, Modal, Segmented, Spinner, cn, confirmDialog, timeAgo, toast } from '@/ui/kit';
import { DashboardLayout } from './dashboard-layout';

// ---------- helpers ----------
export type Category = 'image' | 'video' | 'document' | 'other';
type Sort = 'newest' | 'oldest' | 'name' | 'type' | 'size';
type View = 'grid' | 'list';
const MAX_BYTES = 15 * 1048576;
const EXT = {
  image: ['jpg', 'jpeg', 'png', 'gif', 'webp', 'avif', 'svg'],
  video: ['mp4', 'webm', 'mov', 'm4v'],
  audio: ['mp3', 'wav', 'm4a', 'ogg'],
  document: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv', 'rtf', 'md'],
  archive: ['zip'],
};
const ALLOWED = new Set(Object.values(EXT).flat());
export const extOf = (name: string) => (name.split('.').pop() ?? '').toLowerCase();
export const baseName = (n: string) => n.slice(n.lastIndexOf('/') + 1);
export const folderOf = (n: string) => (n.includes('/') ? n.slice(0, n.lastIndexOf('/')) : '');
export const categoryOf = (m: MediaAsset): Category => (m.kind === 'image' ? 'image' : m.kind === 'video' ? 'video' : EXT.document.includes(extOf(m.name)) ? 'document' : 'other');
const catLabel: Record<Category, string> = { image: 'Image', video: 'Video', document: 'Document', other: 'Other' };
export const fmtSize = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(b >= 10485760 ? 0 : 1)} MB` : b >= 1024 ? `${Math.round(b / 1024)} KB` : `${b} B`);
const cleanFolder = (s: string) => s.replace(/[\\/]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
const cleanFile = (s: string) => s.replace(/[\\/]+/g, '-').trim().slice(0, 120);
const dateLong = (iso: string) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export function validateFile(f: File): string | null {
  const ext = extOf(f.name);
  if (!ALLOWED.has(ext)) return `“${f.name}” isn’t a supported type. Use images, video, audio, PDF, Office/text files or ZIP.`;
  if (f.size === 0) return `“${f.name}” is empty.`;
  if (f.size > MAX_BYTES) return `“${f.name}” is ${fmtSize(f.size)}. The limit is 15 MB per file.`;
  return null;
}
const FOLDERS_KEY = 'ewd:media-folders';
const readFolders = (): string[] => { try { const v = JSON.parse(localStorage.getItem(FOLDERS_KEY) || '[]'); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; } };
const readView = (): View => { try { return localStorage.getItem('ewd:media-view') === 'list' ? 'list' : 'grid'; } catch { return 'grid'; } };

async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    try { const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } catch { return false; }
  }
}
async function downloadAsset(m: MediaAsset) {
  const name = baseName(m.name);
  try {
    const blob = await (await fetch(m.url)).blob();
    const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
  } catch { window.open(m.url, '_blank', 'noopener'); }
}

function Thumb({ m, className, large }: { m: MediaAsset; className?: string; large?: boolean }) {
  const c = categoryOf(m); const ext = extOf(m.name).toUpperCase().slice(0, 4);
  if (c === 'image') return <img src={m.url} alt="" loading="lazy" decoding="async" className={cn('h-full w-full object-cover', className)} />;
  if (c === 'video') return <div className={cn('relative h-full w-full bg-stealth', className)}><video src={m.url + (m.url.startsWith('data:') ? '' : '#t=0.1')} preload="metadata" muted playsInline className="h-full w-full object-cover" /><span className="absolute inset-0 flex items-center justify-center"><span className={cn('flex items-center justify-center rounded-full bg-stealth/70 text-white ring-1 ring-white/25 backdrop-blur-sm', large ? 'h-12 w-12' : 'h-8 w-8')}><Play className={large ? 'h-5 w-5' : 'h-3.5 w-3.5'} fill="currentColor" /></span></span></div>;
  const audio = EXT.audio.includes(extOf(m.name)); const Icon = audio ? Music : c === 'document' ? FileText : FileIcon;
  return <div className={cn('flex h-full w-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-salt-100 to-salt-200 text-ink-soft dark:from-white/[.06] dark:to-white/[.02] dark:text-denim-200', className)}><Icon className={large ? 'h-10 w-10' : 'h-6 w-6'} strokeWidth={1.5} /><span className={cn('rounded bg-white/70 px-1.5 font-mono font-medium dark:bg-white/10', large ? 'text-[12px]' : 'text-[9.5px]')}>{ext || 'FILE'}</span></div>;
}

type QItem = { id: string; name: string; size: number; status: 'queued' | 'uploading' | 'done' | 'error'; error?: string };

// ---------- page ----------
export function MediaScreen() {
  return <DashboardLayout title="Media"><MediaWorkspace /></DashboardLayout>;
}

function MediaWorkspace() {
  const user = useSession((s) => s.user);
  const [items, setItems] = useState<MediaAsset[] | null>(null);
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<'all' | Category>('all');
  const [folder, setFolder] = useState<string | null>(null); // null = all, '' = unfiled
  const [extraFolders, setExtraFolders] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('newest');
  const [view, setViewS] = useState<View>('grid');
  const [sel, setSel] = useState<Set<string>>(new Set());
  const [openId, setOpenId] = useState<string | null>(null);
  const [queue, setQueue] = useState<QItem[]>([]);
  const [drag, setDrag] = useState(false);
  const [dialog, setDialog] = useState<null | { kind: 'rename'; m: MediaAsset } | { kind: 'folder'; then?: MediaAsset[] } | { kind: 'move'; list: MediaAsset[] }>(null);
  const input = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);

  useEffect(() => { setViewS(readView()); setExtraFolders(readFolders()); }, []);
  const setView = (v: View) => { setViewS(v); try { localStorage.setItem('ewd:media-view', v); } catch { /* ignore */ } };
  const saveFolders = (f: string[]) => { setExtraFolders(f); try { localStorage.setItem(FOLDERS_KEY, JSON.stringify(f)); } catch { /* ignore */ } };
  const reload = useCallback(async () => {
    try { setItems(await repo.listMedia()); } catch (e: any) { toast.error(e.message ?? 'Couldn’t load your media.'); setItems((x) => x ?? []); }
    repo.getUsage().then(setUsage).catch(() => {});
  }, []);
  useEffect(() => { reload(); }, [reload, user?.plan]);

  const all = items ?? [];
  const usedBytes = all.reduce((n, m) => n + m.size, 0);
  const limitMB = usage?.storageLimitMB ?? 0;
  const usedMB = usage ? usage.storageMB : usedBytes / 1048576;
  const folders = useMemo(() => Array.from(new Set([...all.map((m) => folderOf(m.name)).filter(Boolean), ...extraFolders])).sort((a, b) => a.localeCompare(b)), [all, extraFolders]);
  const countIn = (f: string | null) => (f === null ? all.length : all.filter((m) => folderOf(m.name) === f).length);
  const counts = useMemo(() => { const c: Record<'all' | Category, number> = { all: all.length, image: 0, video: 0, document: 0, other: 0 }; all.forEach((m) => { c[categoryOf(m)]++; }); return c; }, [all]);
  const bytesBy = useMemo(() => { const c: Record<Category, number> = { image: 0, video: 0, document: 0, other: 0 }; all.forEach((m) => { c[categoryOf(m)] += m.size; }); return c; }, [all]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    let l = all.filter((m) => (filter === 'all' || categoryOf(m) === filter) && (folder === null || folderOf(m.name) === folder) && (!term || m.name.toLowerCase().includes(term)));
    const cmp: Record<Sort, (a: MediaAsset, b: MediaAsset) => number> = {
      newest: (a, b) => b.createdAt.localeCompare(a.createdAt), oldest: (a, b) => a.createdAt.localeCompare(b.createdAt),
      name: (a, b) => baseName(a.name).localeCompare(baseName(b.name), undefined, { sensitivity: 'base', numeric: true }),
      type: (a, b) => categoryOf(a).localeCompare(categoryOf(b)) || extOf(a.name).localeCompare(extOf(b.name)) || baseName(a.name).localeCompare(baseName(b.name)),
      size: (a, b) => b.size - a.size,
    };
    l = [...l].sort(cmp[sort]); return l;
  }, [all, q, filter, folder, sort]);
  useEffect(() => { setSel((s) => { const ids = new Set(all.map((m) => m.id)); const n = new Set(Array.from(s).filter((i) => ids.has(i))); return n.size === s.size ? s : n; }); }, [all]);
  const open = openId ? visible.find((m) => m.id === openId) ?? all.find((m) => m.id === openId) ?? null : null;

  // ----- upload -----
  const upload = async (list: FileList | File[]) => {
    const files = Array.from(list); if (!files.length) return;
    const jobs: { f: File; item: QItem }[] = files.map((f) => ({ f, item: { id: Math.random().toString(36).slice(2), name: f.name, size: f.size, status: 'queued' as const } }));
    const bad = jobs.filter((j) => validateFile(j.f));
    bad.forEach((j) => { j.item.status = 'error'; j.item.error = validateFile(j.f)!.replace(/^“.*?” /, ''); });
    const good = jobs.filter((j) => !bad.includes(j));
    const incoming = good.reduce((n, j) => n + j.f.size, 0);
    if (limitMB > 0 && usedMB + incoming / 1048576 > limitMB) {
      toast.error(`That would use ${fmtSize(incoming)} of your remaining ${fmtSize(Math.max(0, limitMB - usedMB) * 1048576)}. Free up space or upgrade your plan.`);
      good.forEach((j) => { j.item.status = 'error'; j.item.error = 'Not enough storage'; });
    }
    setQueue((cur) => [...jobs.map((j) => j.item), ...cur].slice(0, 30));
    const patch = (id: string, p: Partial<QItem>) => setQueue((cur) => cur.map((x) => (x.id === id ? { ...x, ...p } : x)));
    let ok = 0;
    for (const j of good) {
      if (j.item.status === 'error') continue;
      patch(j.item.id, { status: 'uploading' });
      try {
        const a = await repo.uploadMedia(j.f);
        if (folder) { try { await repo.renameMedia(a.id, `${folder}/${a.name}`); } catch { toast(`${a.name} was uploaded but couldn’t be filed in “${folder}”.`); } }
        ok++; patch(j.item.id, { status: 'done' });
      } catch (e: any) { patch(j.item.id, { status: 'error', error: e?.message ?? 'Upload failed' }); }
    }
    bad.forEach((j) => toast.error(validateFile(j.f)!));
    if (ok) { toast.success(`Uploaded ${ok} file${ok > 1 ? 's' : ''}`); await reload(); }
    setTimeout(() => setQueue((cur) => cur.filter((x) => x.status === 'error' || x.status === 'uploading' || x.status === 'queued')), 6000);
  };
  const busyUp = queue.some((x) => x.status === 'uploading' || x.status === 'queued');
  const doneN = queue.filter((x) => x.status === 'done' || x.status === 'error').length;

  // page-wide drop
  const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes('Files');
  const onDragEnter = (e: DragEvent) => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth.current++; setDrag(true); };
  const onDragLeave = (e: DragEvent) => { if (!hasFiles(e)) return; dragDepth.current = Math.max(0, dragDepth.current - 1); if (!dragDepth.current) setDrag(false); };
  const onDrop = (e: DragEvent) => { if (!hasFiles(e)) return; e.preventDefault(); dragDepth.current = 0; setDrag(false); upload(e.dataTransfer.files); };

  // ----- actions -----
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const selected = all.filter((m) => sel.has(m.id));
  const doRename = async (m: MediaAsset, v: string) => {
    const nm = cleanFile(v); if (!nm) return toast.error('Give the file a name.');
    const f = folderOf(m.name);
    try { await repo.renameMedia(m.id, f ? `${f}/${nm}` : nm); toast.success('Renamed. The file’s link is unchanged.'); setDialog(null); await reload(); } catch (e: any) { toast.error(e.message ?? 'Couldn’t rename.'); }
  };
  const move = async (list: MediaAsset[], to: string) => {
    let n = 0;
    for (const m of list) { try { if (folderOf(m.name) !== to) { await repo.renameMedia(m.id, to ? `${to}/${baseName(m.name)}` : baseName(m.name)); n++; } } catch (e: any) { toast.error(`${baseName(m.name)}: ${e.message ?? 'couldn’t move'}`); } }
    if (n) toast.success(to ? `Moved ${n} file${n > 1 ? 's' : ''} to “${to}”` : `Moved ${n} file${n > 1 ? 's' : ''} out of their folder`);
    await reload();
  };
  const doFolder = async (v: string, thenMove?: MediaAsset[]) => {
    const nm = cleanFolder(v); if (!nm) return toast.error('Give the folder a name.');
    const exist = folders.find((f) => f.toLowerCase() === nm.toLowerCase());
    if (!exist) saveFolders([...extraFolders, nm]);
    setDialog(null);
    if (thenMove?.length) await move(thenMove, exist ?? nm); else setFolder(exist ?? nm);
  };
  const newFolder = (thenMove?: MediaAsset[]) => setDialog({ kind: 'folder', then: thenMove });
  const remove = async (list: MediaAsset[]) => {
    if (!list.length) return;
    const one = list.length === 1;
    if (!(await confirmDialog({ title: one ? `Delete “${baseName(list[0].name)}”?` : `Delete ${list.length} files?`, body: 'This removes the file from your library on every website. Pages still using it will show an empty image until you choose another. This can’t be undone.', confirmLabel: one ? 'Delete file' : `Delete ${list.length} files`, danger: true }))) return;
    let n = 0; for (const m of list) { try { await repo.deleteMedia(m.id); n++; } catch (e: any) { toast.error(`${baseName(m.name)}: ${e.message ?? 'couldn’t delete'}`); } }
    if (n) toast(`Deleted ${n} file${n > 1 ? 's' : ''}`);
    setSel(new Set()); if (open && list.some((m) => m.id === open.id)) setOpenId(null); await reload();
  };
  const bulkDownload = async () => { toast(`Downloading ${selected.length} file${selected.length > 1 ? 's' : ''}…`); for (const m of selected) { await downloadAsset(m); await new Promise((r) => setTimeout(r, 300)); } };
  const bulkMove = () => setDialog({ kind: 'move', list: selected });

  const pct = limitMB > 0 ? Math.min(100, (usedMB / limitMB) * 100) : 0;
  const empty = items !== null && all.length === 0;
  const stepOpen = (d: number) => { const i = visible.findIndex((m) => m.id === openId); const n = visible[i + d]; if (n) setOpenId(n.id); };

  return (
    <div onDragEnter={onDragEnter} onDragOver={(e) => hasFiles(e) && e.preventDefault()} onDragLeave={onDragLeave} onDrop={onDrop} className="relative">
      <input ref={input} type="file" multiple hidden accept={Array.from(ALLOWED).map((e) => `.${e}`).join(',')} aria-label="Upload files" onChange={(e) => { if (e.target.files) upload(e.target.files); e.target.value = ''; }} />

      {/* Header */}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <div className="t-eyebrow mb-2.5 flex items-center gap-2 text-ink-faint dark:text-denim-300"><span className="h-px w-5 bg-kumquat-700 dark:bg-kumquat" />Library</div>
          <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-.03em] sm:text-[32px]">Media library</h1>
          <p className="mt-2 max-w-lg text-[14px] leading-relaxed text-ink-muted dark:text-denim-300">Upload once, use on every website you own. Files here appear in each site’s editor.</p>
        </div>
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <label className="relative min-w-0 flex-1 sm:w-64 sm:flex-none"><span className="sr-only">Search files</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files" className="h-10 w-full rounded-xl border border-line bg-white pl-9 pr-8 text-[14px] text-ink placeholder:text-ink-faint focus:border-kumquat-700/60 focus:outline-none focus:ring-[3px] focus:ring-kumquat/15 dark:border-white/10 dark:bg-white/[.04] dark:text-white dark:focus:border-kumquat/60" />{q && <button aria-label="Clear search" onClick={() => setQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-faint hover:text-ink dark:hover:text-white"><X className="h-3.5 w-3.5" /></button>}</label>
          <Button onClick={() => input.current?.click()} icon={<Upload className="h-4 w-4" />} className="h-10 shrink-0" data-testid="upload-btn">Upload</Button>
        </div>
      </header>

      {/* Storage */}
      <section aria-label="Storage" className="mb-6 rounded-2xl border border-line bg-white p-4 shadow-card dark:border-white/[.08] dark:bg-[linear-gradient(180deg,#151A18,#0F1312)] dark:shadow-none sm:p-5" data-testid="storage">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><div className="flex items-baseline gap-2"><span className="t-num text-[22px] font-semibold tracking-[-.02em]">{usedMB.toFixed(usedMB < 10 ? 1 : 0)} MB</span><span className="text-[13px] text-ink-muted dark:text-denim-300">{limitMB > 0 ? `of ${limitMB.toLocaleString()} MB used` : 'used'}</span></div><span className="text-[12.5px] text-ink-faint dark:text-denim-400">{all.length} file{all.length === 1 ? '' : 's'}{limitMB > 0 ? ` · ${Math.max(0, limitMB - usedMB).toFixed(0)} MB free` : ''}</span></div>
        <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-denim-900/[.07] dark:bg-white/[.08]" role="progressbar" aria-label="Storage used" aria-valuenow={Math.round(usedMB)} aria-valuemin={0} aria-valuemax={limitMB || undefined}>
          {limitMB > 0 && (['image', 'video', 'document', 'other'] as Category[]).map((c, i) => <div key={c} title={`${catLabel[c]}s · ${fmtSize(bytesBy[c])}`} className={cn('h-full transition-[width] duration-700', ['bg-kumquat', 'bg-denim-900/70 dark:bg-white/70', 'bg-denim-900/40 dark:bg-white/40', 'bg-denim-900/20 dark:bg-white/20'][i], pct >= 90 && i === 0 && 'bg-amber-500')} style={{ width: `${(bytesBy[c] / 1048576 / limitMB) * 100}%` }} />)}
        </div>
        <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-ink-muted dark:text-denim-300">{(['image', 'video', 'document', 'other'] as Category[]).map((c, i) => <span key={c} className="inline-flex items-center gap-1.5"><span className={cn('h-2 w-2 rounded-full', ['bg-kumquat', 'bg-denim-900/70 dark:bg-white/70', 'bg-denim-900/40 dark:bg-white/40', 'bg-denim-900/20 dark:bg-white/20'][i])} />{catLabel[c]}s {fmtSize(bytesBy[c])}</span>)}</div>
        {limitMB > 0 && pct >= 85 && <p className="mt-3 text-[12.5px] text-amber-700 dark:text-amber-300" role="status">You’re using {Math.round(pct)}% of your storage. Delete unused files or <Link href="/dashboard/billing" className="font-semibold underline underline-offset-2">upgrade your plan</Link> for more room.</p>}
      </section>

      {/* Upload queue */}
      {queue.length > 0 && (
        <section aria-label="Uploads" aria-live="polite" className="mb-6 overflow-hidden rounded-2xl border border-line bg-white shadow-card dark:border-white/[.08] dark:bg-white/[.03] dark:shadow-none" data-testid="upload-queue">
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]"><span className="font-medium">{busyUp ? `Uploading ${doneN + 1} of ${queue.length}…` : `${queue.filter((x) => x.status === 'done').length} uploaded${queue.some((x) => x.status === 'error') ? `, ${queue.filter((x) => x.status === 'error').length} skipped` : ''}`}</span><button onClick={() => setQueue((c) => c.filter((x) => x.status === 'uploading' || x.status === 'queued'))} className="text-[12px] text-ink-muted hover:text-ink dark:text-denim-300 dark:hover:text-white">Dismiss</button></div>
          <div className="h-1 bg-denim-900/[.06] dark:bg-white/[.06]"><div className="h-full bg-kumquat transition-[width] duration-500" style={{ width: `${(doneN / Math.max(1, queue.length)) * 100}%` }} /></div>
          <ul className="max-h-48 divide-y divide-line overflow-y-auto dark:divide-white/[.06]">{queue.map((x) => <li key={x.id} className="flex items-center gap-3 px-4 py-2 text-[12.5px]"><span className="flex h-5 w-5 shrink-0 items-center justify-center">{x.status === 'uploading' ? <Spinner className="h-4 w-4" /> : x.status === 'done' ? <Check className="h-4 w-4 text-kumquat-700 dark:text-kumquat" /> : x.status === 'error' ? <X className="h-4 w-4 text-red-500" /> : <span className="h-1.5 w-1.5 rounded-full bg-ink-faint" />}</span><span className="min-w-0 flex-1 truncate">{x.name}</span><span className={cn('shrink-0 text-right', x.status === 'error' ? 'max-w-[55%] truncate text-red-600 dark:text-red-400' : 'text-ink-faint')}>{x.status === 'error' ? x.error : fmtSize(x.size)}</span></li>)}</ul>
        </section>
      )}

      {items === null ? <div className="flex justify-center py-24"><Spinner /></div> : empty ? (
        <EmptyLibrary onPick={() => input.current?.click()} />
      ) : (
        <div className="grid gap-8 lg:grid-cols-[200px_minmax(0,1fr)]">
          {/* Folders */}
          <nav aria-label="Folders" className="min-w-0 lg:sticky lg:top-20 lg:self-start">
            <div className="mb-2 hidden items-center justify-between lg:flex"><span className="t-label dark:text-denim-300">Folders</span><button onClick={() => newFolder()} aria-label="New folder" className="rounded-md p-1 text-ink-muted hover:bg-denim-900/[.05] hover:text-ink dark:text-denim-300 dark:hover:bg-white/[.07] dark:hover:text-white"><FolderPlus className="h-4 w-4" /></button></div>
            <ul className="-mx-5 flex gap-1.5 overflow-x-auto px-5 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
              {([[null, 'All files', Images], ['', 'Unfiled', FileIcon]] as const).map(([k, l, I]) => <li key={l} className="shrink-0"><FolderBtn active={folder === k} onClick={() => setFolder(k)} icon={<I className="h-4 w-4" />} label={l} n={k === null ? all.length : all.filter((m) => !folderOf(m.name)).length} /></li>)}
              {folders.map((f) => <li key={f} className="shrink-0"><FolderBtn active={folder === f} onClick={() => setFolder(f)} icon={<Folder className="h-4 w-4" />} label={f} n={countIn(f)} /></li>)}
              <li className="shrink-0 lg:hidden"><button onClick={() => newFolder()} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-line-strong px-3 text-[13px] text-ink-muted dark:border-white/15 dark:text-denim-300"><FolderPlus className="h-4 w-4" />New folder</button></li>
            </ul>
            <p className="mt-3 hidden text-[11.5px] leading-snug text-ink-faint lg:block dark:text-denim-400">Folders organise files in your library. Every website can use every file.</p>
          </nav>

          <div className="min-w-0">
            {/* Toolbar */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="-mx-5 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"><Segmented size="sm" label="File type" value={filter} onChange={setFilter} options={([['all', 'All'], ['image', 'Images'], ['video', 'Videos'], ['document', 'Documents'], ['other', 'Other']] as const).map(([v, l]) => ({ value: v, label: <>{l}<span className="t-num ml-1 text-[11px] opacity-60">{counts[v]}</span></> }))} /></div>
              <div className="flex items-center gap-2">
                <label className="relative"><span className="sr-only">Sort by</span><ArrowDownAZ className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-faint" /><select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-8 appearance-none rounded-lg border border-line bg-white pl-8 pr-7 text-[12.5px] text-ink focus:outline-none focus:ring-[3px] focus:ring-kumquat/15 dark:border-white/10 dark:bg-white/[.04] dark:text-white"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="name">Name A–Z</option><option value="type">File type</option><option value="size">Largest first</option></select></label>
                <Segmented size="sm" label="Layout" value={view} onChange={setView} options={[{ value: 'grid', label: <LayoutGrid className="h-3.5 w-3.5" />, title: 'Grid view' }, { value: 'list', label: <Rows3 className="h-3.5 w-3.5" />, title: 'List view' }]} />
              </div>
            </div>

            {visible.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-line-strong px-6 py-16 text-center dark:border-white/12" data-testid="no-results"><Search className="mx-auto h-6 w-6 text-ink-faint" /><p className="mt-3 text-[14px] font-medium">{q ? `No files match “${q}”` : 'Nothing here yet'}</p><p className="mt-1 text-[13px] text-ink-muted dark:text-denim-300">{q || filter !== 'all' ? 'Try a different search or filter.' : folder ? 'Drop files here or upload to add them to this folder.' : 'Upload a file to get started.'}</p><div className="mt-4 flex justify-center gap-2">{(q || filter !== 'all') && <Button size="sm" variant="secondary" onClick={() => { setQ(''); setFilter('all'); }}>Clear filters</Button>}<Button size="sm" onClick={() => input.current?.click()} icon={<Upload className="h-4 w-4" />}>Upload{folder ? ` to ${folder}` : ''}</Button></div></div>
            ) : view === 'grid' ? (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4" data-testid="media-grid">
                {visible.map((m, i) => { const on = sel.has(m.id); return (
                  <li key={m.id} style={{ animationDelay: `${Math.min(i, 11) * 30}ms` }} className="group relative animate-fade-up [animation-fill-mode:backwards]">
                    <button onClick={() => setOpenId(m.id)} aria-label={`Open ${baseName(m.name)}`} className={cn('block w-full overflow-hidden rounded-xl border bg-white text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-pop dark:bg-white/[.03]', on ? 'border-kumquat-700 ring-2 ring-kumquat/40 dark:border-kumquat' : 'border-line hover:border-line-strong dark:border-white/[.08] dark:hover:border-white/20')}>
                      <div className="aspect-[4/3] overflow-hidden bg-salt-100 dark:bg-white/[.04]"><div className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]"><Thumb m={m} /></div></div>
                      <div className="px-3 py-2.5"><div className="truncate text-[13px] font-medium text-ink dark:text-white">{baseName(m.name)}</div><div className="mt-0.5 flex items-center justify-between gap-2 text-[11.5px] text-ink-faint dark:text-denim-400"><span className="truncate">{catLabel[categoryOf(m)]} · {fmtSize(m.size)}</span><span className="shrink-0">{timeAgo(m.createdAt)}</span></div></div>
                    </button>
                    <button role="checkbox" aria-checked={on} aria-label={`Select ${baseName(m.name)}`} onClick={() => toggle(m.id)} className={cn('absolute left-2 top-2 flex h-6 w-6 items-center justify-center rounded-md border backdrop-blur transition', on ? 'border-kumquat bg-kumquat text-stealth opacity-100' : 'border-white/70 bg-stealth/45 text-transparent opacity-0 hover:text-white focus-visible:opacity-100 group-hover:opacity-100 max-lg:opacity-100', sel.size > 0 && !on && 'opacity-100')}><Check className="h-3.5 w-3.5" /></button>
                  </li>
                ); })}
              </ul>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card dark:border-white/[.08] dark:bg-[#111513] dark:shadow-none" data-testid="media-list">
                <div className="hidden grid-cols-[28px_minmax(0,1fr)_90px_80px_130px_40px] items-center gap-3 border-b border-line px-4 py-2 text-[11px] font-medium uppercase tracking-[.08em] text-ink-faint md:grid dark:border-white/[.07] dark:text-denim-400"><button role="checkbox" aria-checked={visible.length > 0 && visible.every((m) => sel.has(m.id))} aria-label="Select all" onClick={() => setSel(visible.every((m) => sel.has(m.id)) ? new Set() : new Set(visible.map((m) => m.id)))} className={cn('flex h-5 w-5 items-center justify-center rounded border', visible.every((m) => sel.has(m.id)) ? 'border-kumquat bg-kumquat text-stealth' : 'border-line-strong dark:border-white/25')}>{visible.every((m) => sel.has(m.id)) && <Check className="h-3 w-3" />}</button><span>Name</span><span>Type</span><span>Size</span><span>Uploaded</span><span /></div>
                <ul className="divide-y divide-line dark:divide-white/[.06]">
                  {visible.map((m) => { const on = sel.has(m.id); return (
                    <li key={m.id} className={cn('group grid grid-cols-[28px_minmax(0,1fr)_40px] items-center gap-3 px-3 py-2.5 transition-colors md:grid-cols-[28px_minmax(0,1fr)_90px_80px_130px_40px] md:px-4', on ? 'bg-kumquat/[.08]' : 'hover:bg-salt-50 dark:hover:bg-white/[.025]')}>
                      <button role="checkbox" aria-checked={on} aria-label={`Select ${baseName(m.name)}`} onClick={() => toggle(m.id)} className={cn('flex h-5 w-5 items-center justify-center rounded border transition', on ? 'border-kumquat bg-kumquat text-stealth' : 'border-line-strong dark:border-white/25')}>{on && <Check className="h-3 w-3" />}</button>
                      <button onClick={() => setOpenId(m.id)} className="flex min-w-0 items-center gap-3 text-left"><span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-line dark:border-white/10"><Thumb m={m} /></span><span className="min-w-0"><span className="block truncate text-[13.5px] font-medium">{baseName(m.name)}</span><span className="block truncate text-[11.5px] text-ink-faint md:hidden dark:text-denim-400">{catLabel[categoryOf(m)]} · {fmtSize(m.size)} · {timeAgo(m.createdAt)}</span>{folderOf(m.name) && <span className="hidden items-center gap-1 text-[11.5px] text-ink-faint md:flex dark:text-denim-400"><Folder className="h-3 w-3" />{folderOf(m.name)}</span>}</span></button>
                      <span className="hidden text-[12.5px] text-ink-muted md:block dark:text-denim-300">{extOf(m.name).toUpperCase() || catLabel[categoryOf(m)]}</span>
                      <span className="t-num hidden text-[12.5px] text-ink-muted md:block dark:text-denim-300">{fmtSize(m.size)}</span>
                      <span className="hidden text-[12.5px] text-ink-muted md:block dark:text-denim-300">{timeAgo(m.createdAt)}</span>
                      <button aria-label={`Copy link for ${baseName(m.name)}`} onClick={async () => toast((await copyText(m.url)) ? 'Link copied' : 'Couldn’t copy — open the file and copy it from there.')} className="flex h-8 w-8 items-center justify-center rounded-lg text-ink-faint transition hover:bg-denim-900/[.06] hover:text-ink dark:hover:bg-white/[.08] dark:hover:text-white"><Copy className="h-4 w-4" /></button>
                    </li>
                  ); })}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bulk bar */}
      <div className={cn('pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(.75rem,env(safe-area-inset-bottom))] transition-all duration-300 lg:pl-[264px]', sel.size ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0')} aria-hidden={!sel.size}>
        <div className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-2xl border border-white/10 bg-stealth px-2 py-2 text-white shadow-pop [scrollbar-width:none]" role="toolbar" aria-label="Bulk actions" data-testid="bulk-bar" {...(!sel.size ? { inert: true } : {})}>
          <span className="whitespace-nowrap px-2.5 text-[13px] font-medium"><span className="t-num">{sel.size}</span> selected</span>
          <button onClick={() => setSel(new Set(visible.map((m) => m.id)))} className="whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[12.5px] text-stealth-200 hover:bg-white/10">Select all {visible.length}</button>
          <span className="mx-1 h-5 w-px bg-white/15" />
          <button onClick={bulkDownload} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] hover:bg-white/10" data-testid="bulk-download"><Download className="h-4 w-4" />Download</button>
          <button onClick={bulkMove} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] hover:bg-white/10" data-testid="bulk-move"><FolderInput className="h-4 w-4" />Move</button>
          <button onClick={() => remove(selected)} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] text-red-300 hover:bg-red-500/15" data-testid="bulk-delete"><Trash2 className="h-4 w-4" />Delete</button>
          <button onClick={() => setSel(new Set())} aria-label="Clear selection" className="ml-1 rounded-lg p-1.5 text-stealth-300 hover:bg-white/10 hover:text-white"><X className="h-4 w-4" /></button>
        </div>
      </div>

      {/* Drop overlay */}
      <div className={cn('pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-stealth/70 p-6 backdrop-blur-sm transition-opacity duration-200', drag ? 'opacity-100' : 'opacity-0')} aria-hidden={!drag}>
        <div className={cn('flex max-w-md flex-col items-center rounded-3xl border-2 border-dashed border-kumquat bg-stealth/90 px-10 py-12 text-center text-white transition-transform duration-300', drag ? 'scale-100' : 'scale-95')}><Upload className="h-9 w-9 text-kumquat" /><div className="mt-4 text-[18px] font-semibold">Drop to upload{folder ? ` to ${folder}` : ''}</div><div className="mt-1 text-[13px] text-stealth-300">Images, video, PDFs and documents · up to 15 MB each</div></div>
      </div>

      {open && <Details key={open.id} m={open} index={visible.findIndex((x) => x.id === open.id)} total={visible.length} folders={folders} onClose={() => setOpenId(null)} onStep={stepOpen} onRename={() => setDialog({ kind: 'rename', m: open })} onDelete={() => remove([open])} onMove={(to) => move([open], to)} onNewFolder={() => newFolder([open])} />}
      {dialog?.kind === 'rename' && <NameDialog title="Rename file" label="File name" initial={baseName(dialog.m.name)} confirmLabel="Rename" onSubmit={(v) => doRename(dialog.m, v)} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'folder' && <NameDialog title="New folder" label="Folder name" confirmLabel={dialog.then ? 'Create & move' : 'Create folder'} onSubmit={(v) => doFolder(v, dialog.then)} onClose={() => setDialog(null)} />}
      {dialog?.kind === 'move' && <MoveDialog count={dialog.list.length} folders={folders} current={folder ?? ''} onSubmit={async (to) => { setDialog(null); await move(dialog.list, to); setSel(new Set()); }} onNewFolder={(v) => { const nm = cleanFolder(v); if (!nm) return toast.error('Give the folder a name.'); if (!folders.some((f) => f.toLowerCase() === nm.toLowerCase())) saveFolders([...extraFolders, nm]); const list = dialog.list; setDialog(null); move(list, folders.find((f) => f.toLowerCase() === nm.toLowerCase()) ?? nm).then(() => setSel(new Set())); }} onClose={() => setDialog(null)} />}
    </div>
  );
}

function NameDialog({ title, label, initial = '', confirmLabel, onSubmit, onClose }: { title: string; label: string; initial?: string; confirmLabel: string; onSubmit: (v: string) => void; onClose: () => void }) {
  const [v, setV] = useState(initial); const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = setTimeout(() => { ref.current?.focus(); ref.current?.select(); }, 40); return () => clearTimeout(t); }, []);
  return (
    <Modal open onClose={onClose} title={title} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={() => onSubmit(v)} data-testid="dialog-confirm">{confirmLabel}</Button></>}>
      <form onSubmit={(e) => { e.preventDefault(); onSubmit(v); }}><Label htmlFor="name-dialog">{label}</Label><Input id="name-dialog" ref={ref} value={v} maxLength={120} onChange={(e) => setV(e.target.value)} /></form>
    </Modal>
  );
}

function MoveDialog({ count, folders, current, onSubmit, onNewFolder, onClose }: { count: number; folders: string[]; current: string; onSubmit: (to: string) => void; onNewFolder: (name: string) => void; onClose: () => void }) {
  const [to, setTo] = useState(folders.includes(current) ? current : ''); const [name, setName] = useState('');
  const creating = to === '__new';
  const go = () => (creating ? onNewFolder(name) : onSubmit(to));
  return (
    <Modal open onClose={onClose} title={`Move ${count} file${count > 1 ? 's' : ''}`} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={go} data-testid="dialog-confirm">{creating ? 'Create & move' : 'Move'}</Button></>}>
      <form onSubmit={(e) => { e.preventDefault(); go(); }}>
        <Label htmlFor="move-to">Destination</Label>
        <select id="move-to" value={to} onChange={(e) => setTo(e.target.value)} className="h-10 w-full rounded-lg border border-line bg-white px-3 text-[14px] dark:border-white/10 dark:bg-white/[.05]"><option value="">Unfiled (no folder)</option>{folders.map((f) => <option key={f} value={f}>{f}</option>)}<option value="__new">New folder…</option></select>
        {creating && <div className="mt-3"><Label htmlFor="move-new">Folder name</Label><Input id="move-new" autoFocus value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></div>}
      </form>
    </Modal>
  );
}

function FolderBtn({ active, onClick, icon, label, n }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string; n: number }) {
  return <button onClick={onClick} aria-current={active ? 'true' : undefined} className={cn('flex h-9 w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3 text-[13px] font-medium transition-colors lg:w-full', active ? 'bg-denim-900 text-white dark:bg-white/[.1] dark:text-white' : 'text-ink-soft hover:bg-denim-900/[.05] dark:text-denim-200 dark:hover:bg-white/[.06]')}><span className={active ? 'text-kumquat' : 'text-ink-faint dark:text-denim-400'}>{icon}</span><span className="max-w-[140px] truncate">{label}</span><span className={cn('t-num ml-auto text-[11.5px]', active ? 'text-white/60' : 'text-ink-faint dark:text-denim-400')}>{n}</span></button>;
}

function EmptyLibrary({ onPick }: { onPick: () => void }) {
  return (
    <div className="relative overflow-hidden rounded-3xl border border-dashed border-line-strong bg-white/60 px-6 py-16 text-center sm:py-20 dark:border-white/15 dark:bg-white/[.02]" data-testid="media-empty">
      <div aria-hidden className="pointer-events-none absolute inset-0 [background-image:radial-gradient(circle_at_50%_0%,rgba(57,255,122,.10),transparent_60%)]" />
      <div className="relative mx-auto max-w-md">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-kumquat/15 text-kumquat-700 ring-1 ring-kumquat/30 dark:text-kumquat"><Images className="h-6 w-6" /></div>
        <h2 className="mt-5 text-[20px] font-semibold tracking-[-.02em]">Add your first files</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-ink-muted dark:text-denim-300">Drop your logo, photos, videos and documents here. Everything you upload is ready to use on every website you build.</p>
        <Button className="mt-6" size="lg" onClick={onPick} icon={<Upload className="h-4 w-4" />}>Upload files</Button>
        <p className="mt-4 text-[12px] text-ink-faint dark:text-denim-400">or drag and drop anywhere on this page<br />JPG, PNG, WebP, SVG, GIF · MP4, WebM · PDF, Office, text · ZIP · up to 15 MB each</p>
      </div>
    </div>
  );
}

function Details({ m, index, total, folders, onClose, onStep, onRename, onDelete, onMove, onNewFolder }: { m: MediaAsset; index: number; total: number; folders: string[]; onClose: () => void; onStep: (d: number) => void; onRename: () => void; onDelete: () => void; onMove: (to: string) => void; onNewFolder: () => void }) {
  const [dims, setDims] = useState<string>('—');
  const closeRef = useRef<HTMLButtonElement>(null);
  const cat = categoryOf(m);
  useEffect(() => { closeRef.current?.focus(); }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (document.querySelector('[role=dialog].z-\\[100\\]')) return; /* a confirm / prompt dialog is on top */ const t = e.target as HTMLElement; if (t?.tagName === 'SELECT' || t?.tagName === 'INPUT') return; if (e.key === 'Escape') onClose(); else if (e.key === 'ArrowLeft') onStep(-1); else if (e.key === 'ArrowRight') onStep(1); };
    window.addEventListener('keydown', k); const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = prev; };
  }, [onClose, onStep]);
  useEffect(() => {
    setDims('—');
    if (cat === 'image') { const i = new Image(); i.onload = () => setDims(i.naturalWidth ? `${i.naturalWidth} × ${i.naturalHeight} px` : '—'); i.src = m.url; return () => { i.onload = null; }; }
    if (cat === 'video') { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => setDims(v.videoWidth ? `${v.videoWidth} × ${v.videoHeight} px · ${Math.round(v.duration)}s` : '—'); v.src = m.url; return () => { v.onloadedmetadata = null; v.src = ''; }; }
  }, [m.url, cat]);
  const f = folderOf(m.name);
  const shown = m.url.startsWith('data:') ? `${m.url.slice(0, 48)}… (stored in this browser)` : m.url;
  const row = (k: string, v: React.ReactNode) => <div className="flex items-baseline justify-between gap-4 py-2.5 text-[13px]"><dt className="shrink-0 text-ink-faint dark:text-denim-400">{k}</dt><dd className="min-w-0 break-words text-right font-medium text-ink dark:text-white">{v}</dd></div>;
  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label={`Details for ${baseName(m.name)}`} data-testid="media-details">
      <div className="absolute inset-0 animate-page-in bg-stealth/55 backdrop-blur-[2px]" onClick={onClose} />
      <aside className="absolute inset-x-0 bottom-0 flex max-h-[92vh] animate-slide-up flex-col overflow-hidden rounded-t-3xl border border-line bg-salt shadow-pop sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[420px] sm:rounded-none sm:rounded-l-3xl sm:border-r-0 dark:border-white/10 dark:bg-stealth-900">
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3 dark:border-white/[.07]">
          <div className="flex items-center gap-1"><button onClick={() => onStep(-1)} disabled={index <= 0} aria-label="Previous file" className="rounded-lg p-1.5 text-ink-muted hover:bg-denim-900/[.06] disabled:opacity-30 dark:text-denim-300 dark:hover:bg-white/[.08]"><ChevronLeft className="h-4 w-4" /></button><span className="t-num min-w-[3.5rem] text-center text-[12px] text-ink-faint">{index + 1} of {total}</span><button onClick={() => onStep(1)} disabled={index >= total - 1} aria-label="Next file" className="rounded-lg p-1.5 text-ink-muted hover:bg-denim-900/[.06] disabled:opacity-30 dark:text-denim-300 dark:hover:bg-white/[.08]"><ChevronRight className="h-4 w-4" /></button></div>
          <button ref={closeRef} onClick={onClose} aria-label="Close details" className="rounded-lg p-1.5 text-ink-muted hover:bg-denim-900/[.06] dark:text-denim-300 dark:hover:bg-white/[.08]"><X className="h-4 w-4" /></button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="flex items-center justify-center bg-[repeating-conic-gradient(rgba(140,149,146,.12)_0_25%,transparent_0_50%)] bg-[length:16px_16px] p-4">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-white shadow-card dark:bg-white/[.04]">
              {cat === 'image' ? <img src={m.url} alt={baseName(m.name)} className="h-full w-full object-contain" /> : cat === 'video' ? <video src={m.url} controls preload="metadata" playsInline className="h-full w-full bg-stealth object-contain" /> : EXT.audio.includes(extOf(m.name)) ? <div className="flex h-full flex-col items-center justify-center gap-4 p-6"><Music className="h-10 w-10 text-ink-faint" strokeWidth={1.5} /><audio src={m.url} controls className="w-full" /></div> : <Thumb m={m} large />}
            </div>
          </div>
          <div className="px-5 pb-6 pt-1">
            <div className="flex items-start gap-2"><h2 className="min-w-0 flex-1 break-words text-[16px] font-semibold tracking-[-.01em]">{baseName(m.name)}</h2><button onClick={onRename} aria-label="Rename file" className="shrink-0 rounded-lg p-1.5 text-ink-muted hover:bg-denim-900/[.06] hover:text-ink dark:text-denim-300 dark:hover:bg-white/[.08] dark:hover:text-white" data-testid="rename-btn"><Pencil className="h-4 w-4" /></button></div>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={async () => toast((await copyText(m.url)) ? 'Link copied' : 'Couldn’t copy automatically — select the link below.')} icon={<Copy className="h-4 w-4" />} data-testid="copy-url">Copy URL</Button>
              <Button variant="secondary" onClick={() => downloadAsset(m)} icon={<Download className="h-4 w-4" />} data-testid="download-one">Download</Button>
            </div>
            <dl className="mt-4 divide-y divide-line border-y border-line dark:divide-white/[.07] dark:border-white/[.07]">
              {row('Format', `${catLabel[cat]} · ${extOf(m.name).toUpperCase() || '—'}`)}
              {(cat === 'image' || cat === 'video') && row('Dimensions', dims)}
              {row('Size', fmtSize(m.size))}
              {row('Uploaded', dateLong(m.createdAt))}
              <div className="flex items-center justify-between gap-4 py-2.5 text-[13px]"><dt className="shrink-0 text-ink-faint dark:text-denim-400">Folder</dt><dd><label className="sr-only" htmlFor="mv">Folder</label><select id="mv" value={f} onChange={(e) => { if (e.target.value === '__new') onNewFolder(); else onMove(e.target.value); }} className="h-8 max-w-[200px] rounded-lg border border-line bg-white px-2 text-[13px] dark:border-white/10 dark:bg-white/[.05]"><option value="">Unfiled</option>{folders.map((x) => <option key={x} value={x}>{x}</option>)}<option value="__new">New folder…</option></select></dd></div>
            </dl>
            <div className="mt-4"><div className="text-[12px] text-ink-faint dark:text-denim-400">File URL</div><div className="mt-1.5 flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 dark:border-white/10 dark:bg-white/[.04]"><code className="min-w-0 flex-1 truncate font-mono text-[11.5px] text-ink-soft dark:text-denim-200" title={m.url.startsWith('data:') ? 'Stored in this browser (demo)' : m.url}>{shown}</code></div><p className="mt-2 text-[11.5px] leading-snug text-ink-faint dark:text-denim-400">Available in every website’s editor. Renaming or moving a file never changes its link.</p></div>
            <div className="mt-5 flex flex-wrap gap-2">{cat !== 'other' && <Button size="sm" variant="ghost" onClick={() => window.open(m.url, '_blank', 'noopener')} icon={<ExternalLink className="h-3.5 w-3.5" />}>Open in new tab</Button>}<Button size="sm" variant="ghost" className="ml-auto !text-red-600 dark:!text-red-400" onClick={onDelete} icon={<Trash2 className="h-3.5 w-3.5" />} data-testid="delete-one">Delete</Button></div>
          </div>
        </div>
      </aside>
    </div>
  );
}
