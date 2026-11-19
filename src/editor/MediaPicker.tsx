'use client';
import { ImagePlus, Link2, Sparkles, Trash2, Upload } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { art, type ArtKind } from '@/core/images';
import type { MediaAsset } from '@/core/types';
import { repo } from '@/data';
import { Button, Input, Modal, Spinner, cn, confirmDialog, toast } from '@/ui/kit';

export function useMedia() {
  const [items, setItems] = useState<MediaAsset[] | null>(null);
  const reload = useCallback(() => repo.listMedia().then(setItems).catch((e) => { toast.error(e.message); setItems([]); }), []);
  useEffect(() => { reload(); }, [reload]);
  const upload = async (files: FileList | File[]) => {
    const out: MediaAsset[] = [];
    for (const f of Array.from(files)) {
      try { out.push(await repo.uploadMedia(f)); } catch (e: any) { toast.error(`${f.name}: ${e.message}`); }
    }
    if (out.length) toast.success(`Uploaded ${out.length} file${out.length > 1 ? 's' : ''}`);
    await reload();
    return out;
  };
  const remove = async (id: string) => {
    if (!(await confirmDialog({ title: 'Delete this file?', body: 'Pages using it will show an empty image until you choose another.', confirmLabel: 'Delete', danger: true }))) return;
    await repo.deleteMedia(id);
    reload();
  };
  return { items, reload, upload, remove };
}

export function MediaGrid({ onSelect, accept = 'image' }: { onSelect?: (url: string) => void; accept?: 'image' | 'video' | 'any' }) {
  const { items, upload, remove } = useMedia();
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const visible = (items ?? []).filter((m) => accept === 'any' || m.kind === accept);
  const doUpload = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const out = await upload(files);
    setBusy(false);
    if (out[0] && onSelect && out.length === 1) onSelect(out[0].url);
  };
  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); doUpload(e.dataTransfer.files); }}
        onClick={() => input.current?.click()}
        className={cn('flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed px-4 py-8 text-center transition', drag ? 'border-denim-500 bg-denim-900/[.04]' : 'border-line hover:border-denim-300 dark:border-line-dark-strong')}
      >
        {busy ? <Spinner /> : <Upload className="h-6 w-6 text-ink-faint" />}
        <p className="mt-2 text-sm font-medium text-ink dark:text-salt">Drop files or click to upload</p>
        <p className="text-xs text-ink-faint">{accept === 'video' ? 'MP4 or WebM' : 'JPG, PNG, WebP, SVG or GIF'} · up to 15 MB</p>
        <input ref={input} type="file" multiple hidden accept={accept === 'image' ? 'image/*' : accept === 'video' ? 'video/*' : undefined} onChange={(e) => { doUpload(e.target.files); e.target.value = ''; }} />
      </div>
      {items === null ? <div className="flex justify-center py-8"><Spinner /></div> : visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-ink-faint">No {accept === 'any' ? 'files' : accept + 's'} uploaded yet.</p>
      ) : (
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
          {visible.map((m) => (
            <div key={m.id} className="group relative overflow-hidden rounded-lg border border-line bg-salt dark:border-line-dark-strong dark:bg-denim-800">
              <button className="block aspect-square w-full" onClick={() => onSelect?.(m.url)} title={m.name}>
                {m.kind === 'image' ? <img src={m.url} alt={m.name} className="h-full w-full object-cover" /> : m.kind === 'video' ? <video src={m.url} className="h-full w-full object-cover" muted /> : <span className="text-xs">{m.name}</span>}
              </button>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/60 px-2 pb-1 pt-4 text-[10px] text-white opacity-0 transition group-hover:opacity-100">{m.name}</div>
              <button onClick={() => remove(m.id)} className="absolute right-1 top-1 rounded-md bg-white/90 p-1 text-red-600 opacity-0 shadow transition group-hover:opacity-100" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const ART_KINDS: { kind: ArtKind; label: string }[] = [
  { kind: 'scene', label: 'Landscape' }, { kind: 'abstract', label: 'Abstract' }, { kind: 'interior', label: 'Interior' },
  { kind: 'food', label: 'Food' }, { kind: 'product', label: 'Product' }, { kind: 'avatar', label: 'Portrait' },
];

export function MediaPicker({ open, onClose, onSelect, accept = 'image' }: { open: boolean; onClose: () => void; onSelect: (url: string) => void; accept?: 'image' | 'video' }) {
  const [tab, setTab] = useState<'library' | 'artwork' | 'url'>('library');
  const [url, setUrl] = useState('');
  const [seed, setSeed] = useState(1);
  const pick = (u: string) => { onSelect(u); onClose(); };
  return (
    <Modal open={open} onClose={onClose} title={accept === 'video' ? 'Choose a video' : 'Choose an image'} description="Upload your own, generate artwork, or paste a link." wide>
      <div className="mb-4 flex gap-1 rounded-lg bg-salt p-1 dark:bg-denim-800">
        {([['library', 'Library', ImagePlus], ...(accept === 'image' ? [['artwork', 'Generate artwork', Sparkles]] : []), ['url', 'From URL', Link2]] as [string, string, typeof ImagePlus][]).map(([k, label, Icon]) => (
          <button key={k} onClick={() => setTab(k as any)} className={cn('flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-medium transition', tab === k ? 'bg-white text-ink shadow-sm dark:bg-denim-700 dark:text-white' : 'text-ink-muted hover:text-ink dark:text-denim-300')}>
            <Icon className="h-4 w-4" />{label}
          </button>
        ))}
      </div>
      {tab === 'library' && <MediaGrid onSelect={pick} accept={accept} />}
      {tab === 'artwork' && (
        <div>
          <div className="mb-3 flex items-center justify-between"><p className="text-sm text-ink-muted">Original artwork, generated instantly. Great as placeholders until your photos are ready.</p><Button variant="secondary" size="sm" onClick={() => setSeed((s) => s + 1)} icon={<Sparkles className="h-3.5 w-3.5" />}>Shuffle</Button></div>
          <div className="grid grid-cols-3 gap-3">
            {ART_KINDS.flatMap(({ kind, label }) => [0, 1].map((i) => {
              const src = art(`pick${seed}-${kind}-${i}`, kind, undefined, kind === 'avatar' ? 400 : 1200, kind === 'avatar' ? 400 : 800);
              return (
                <button key={kind + i} onClick={() => pick(src)} className="group overflow-hidden rounded-lg border border-line dark:border-line-dark-strong">
                  <img src={src} alt={label} className="aspect-[3/2] w-full object-cover transition group-hover:scale-105" />
                  <span className="block py-1 text-xs text-ink-muted">{label}</span>
                </button>
              );
            }))}
          </div>
        </div>
      )}
      {tab === 'url' && (
        <form onSubmit={(e) => { e.preventDefault(); if (/^https?:\/\//.test(url)) pick(url); else toast.error('Enter a full URL starting with https://'); }} className="space-y-3">
          <Input placeholder={accept === 'video' ? 'https://youtube.com/watch?v=…' : 'https://example.com/photo.jpg'} value={url} onChange={(e) => setUrl(e.target.value)} />
          <Button type="submit">Use this {accept}</Button>
        </form>
      )}
    </Modal>
  );
}
