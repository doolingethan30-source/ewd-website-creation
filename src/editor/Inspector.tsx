'use client';
import { useShallow } from 'zustand/react/shallow';
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Copy, ImagePlus, Monitor, Plus, RotateCcw, Smartphone, Tablet, Trash2 } from 'lucide-react';
import { memo, useState } from 'react';
import { create } from 'zustand';
import { BLOCKS, resolveStyle, uid, type Field } from '@/core/blocks';
import { biz } from '@/core/biz/defaults';
import { isPlaceholderArt } from '@/core/images';
import type { Background, Block, Spacing } from '@/core/types';
import { Button, IconButton, Input, Label, Select, Textarea, Toggle, cn } from '@/ui/kit';
import { getPath } from '@/render/SiteRenderer';
import { useEditor, currentPage, selectedBlock } from './store';

// Global media picker request so canvas & inspector share one dialog.
export const usePicker = create<{ req: null | { accept: 'image' | 'video'; cb: (url: string) => void }; open: (cb: (url: string) => void, accept?: 'image' | 'video') => void; close: () => void }>((set) => ({
  req: null,
  open: (cb, accept = 'image') => set({ req: { cb, accept } }),
  close: () => set({ req: null }),
}));

function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const open = usePicker((s) => s.open);
  return (
    <div className="flex items-center gap-2">
      <button onClick={() => open(onChange)} className="relative h-14 w-20 shrink-0 overflow-hidden rounded-md border border-line bg-salt dark:border-line-dark-strong dark:bg-denim-800">
        {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="m-auto h-5 w-5 text-denim-300" />}
      </button>
      <div className="flex flex-col gap-1">
        <Button size="xs" variant="secondary" onClick={() => open(onChange)}>{value ? 'Replace' : 'Choose'}</Button>
        {value && <button className="text-left text-xs text-ink-faint hover:text-red-600" onClick={() => onChange('')}>Remove</button>}
        {value && isPlaceholderArt(value) && <span className="text-[10px] text-denim-300">Placeholder art</span>}
      </div>
    </div>
  );
}

function FieldInput({ field, value, onChange }: { field: Field; value: any; onChange: (v: any) => void }) {
  switch (field.type) {
    case 'text': case 'url':
      return <Input className="h-9" value={value ?? ''} placeholder={field.type === 'url' ? '/page or https://…' : ''} onChange={(e) => onChange(e.target.value)} />;
    case 'video':
      return <VideoField value={value ?? ''} onChange={onChange} />;
    case 'number':
      return <Input className="h-9" type="number" value={value ?? 0} onChange={(e) => onChange(Number(e.target.value))} />;
    case 'textarea':
      return <Textarea rows={3} value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'code':
      return <Textarea rows={8} className="font-mono text-xs" value={value ?? ''} onChange={(e) => onChange(e.target.value)} spellCheck={false} />;
    case 'select':
      return <Select className="h-9" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>{field.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</Select>;
    case 'toggle':
      return <Toggle checked={!!value} onChange={onChange} label={field.label} />;
    case 'image':
      return <ImageField value={value ?? ''} onChange={onChange} />;
    case 'datetime':
      return <Input className="h-9" type="datetime-local" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />;
    case 'collection':
      return <CollectionSelect value={value ?? ''} onChange={onChange} />;
    default:
      return null;
  }
}

function CollectionSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const site = useEditor((s) => s.site);
  const cols = site ? biz(site).cms.collections : [];
  if (!cols.length) return <p className="text-xs text-ink-faint">No collections yet — create one in Business hub → Content.</p>;
  return <Select className="h-9" value={value} onChange={(e) => onChange(e.target.value)}><option value="">First collection</option>{cols.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.items.length})</option>)}</Select>;
}

function VideoField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const open = usePicker((s) => s.open);
  return (
    <div className="space-y-1.5">
      <Input className="h-9" value={value.startsWith('data:') ? '(uploaded video)' : value} placeholder="https://youtube.com/watch?v=…" onChange={(e) => onChange(e.target.value)} />
      <Button size="xs" variant="secondary" onClick={() => open(onChange, 'video')}>Upload video</Button>
    </div>
  );
}

function ListField({ field, value, onChange }: { field: Field; value: any[]; onChange: (v: any[]) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const items = value ?? [];
  const update = (i: number, k: string, v: any) => onChange(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const move = (i: number, d: number) => { const n = [...items]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); onChange(n); setOpen(i + d); };
  return (
    <div className="space-y-1.5">
      {items.map((item, i) => (
        <div key={item.id ?? i} className="rounded-lg border border-line dark:border-line-dark-strong">
          <div className="flex items-center gap-1 px-2 py-1.5">
            <button className="flex flex-1 items-center gap-1.5 truncate text-left text-[13px] font-medium" onClick={() => setOpen(open === i ? null : i)}>
              {open === i ? <ChevronDown className="h-3.5 w-3.5 shrink-0" /> : <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
              <span className="truncate">{String(item[field.itemLabel ?? 'title'] ?? `Item ${i + 1}`) || `Item ${i + 1}`}</span>
            </button>
            <IconButton label="Move up" className="h-6 w-6" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="h-3 w-3" /></IconButton>
            <IconButton label="Move down" className="h-6 w-6" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown className="h-3 w-3" /></IconButton>
            <IconButton label="Duplicate" className="h-6 w-6" onClick={() => { const n = [...items]; n.splice(i + 1, 0, { ...item, id: uid('i') }); onChange(n); }}><Copy className="h-3 w-3" /></IconButton>
            <IconButton label="Remove" className="h-6 w-6 hover:!text-red-600" onClick={() => onChange(items.filter((_, j) => j !== i))}><Trash2 className="h-3 w-3" /></IconButton>
          </div>
          {open === i && (
            <div className="space-y-3 border-t border-line p-3 dark:border-line-dark-strong">
              {field.itemFields?.map((f) => (
                <div key={f.key} className={f.type === 'toggle' ? 'flex items-center justify-between' : ''}>
                  <Label>{f.label}</Label>
                  <FieldInput field={f} value={item[f.key]} onChange={(v) => update(i, f.key, v)} />
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
      <Button size="xs" variant="ghost" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => { onChange([...items, field.newItem?.() ?? { id: uid('i') }]); setOpen(items.length); }}>Add {field.label.toLowerCase().replace(/s$/, '')}</Button>
    </div>
  );
}

const SEG = 'flex rounded-lg bg-salt p-0.5 dark:bg-denim-800';
const segBtn = (on: boolean) => cn('flex-1 rounded-md px-2 py-1 text-xs font-medium capitalize transition', on ? 'bg-white text-ink shadow-sm dark:bg-denim-600 dark:text-white' : 'text-ink-muted hover:text-ink dark:text-denim-300');

function StylePanel({ block }: { block: Block }) {
  const { bp, setBp, patchStyle, clearResponsive } = useEditor(useShallow((s) => ({ bp: s.bp, setBp: s.setBp, patchStyle: s.patchStyle, clearResponsive: s.clearResponsive })));
  const s = resolveStyle(block, bp);
  const overridden = bp !== 'desktop' && block.responsive?.[bp] && Object.keys(block.responsive[bp]!).length > 0;
  const set = (patch: Partial<Block['style']>) => patchStyle(block.id, patch, bp);
  const hasCols = ['features', 'gallery', 'testimonials', 'team', 'pricing', 'blog', 'products'].includes(block.type);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-lg border border-line p-1.5 dark:border-line-dark-strong">
        <span className="pl-1 text-xs text-ink-muted">Editing for</span>
        <div className="flex gap-0.5">
          {([['desktop', Monitor], ['tablet', Tablet], ['mobile', Smartphone]] as const).map(([k, I]) => <IconButton key={k} label={k} active={bp === k} className="h-7 w-7" onClick={() => setBp(k)}><I className="h-3.5 w-3.5" /></IconButton>)}
        </div>
      </div>
      {overridden && <button onClick={() => clearResponsive(block.id, bp as 'tablet' | 'mobile')} className="flex items-center gap-1 text-xs font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white"><RotateCcw className="h-3 w-3" />Reset {bp} overrides</button>}
      {bp !== 'desktop' && !overridden && <p className="text-xs text-ink-faint">Changes here only apply to {bp} and smaller.</p>}
      <div>
        <Label>Vertical spacing</Label>
        <div className={SEG}>{(['none', 'sm', 'md', 'lg', 'xl'] as Spacing[]).map((v) => <button key={v} className={segBtn(s.paddingY === v)} onClick={() => set({ paddingY: v })}>{v}</button>)}</div>
      </div>
      {block.type !== 'navbar' && (
        <div>
          <Label>Alignment</Label>
          <div className={SEG}>{(['left', 'center'] as const).map((v) => <button key={v} className={segBtn((s.align ?? 'left') === v)} onClick={() => set({ align: v })}>{v}</button>)}</div>
        </div>
      )}
      {bp === 'desktop' && block.type !== 'navbar' && (
        <div>
          <Label>Background</Label>
          <div className="grid grid-cols-5 gap-1.5">
            {(['default', 'muted', 'primary', 'dark', 'accent'] as Background[]).map((v) => (
              <button key={v} title={v} onClick={() => set({ background: v })} className={cn('h-9 rounded-md border-2 text-[10px] capitalize', (s.background ?? 'default') === v ? 'border-denim-900 ring-1 ring-denim-900 dark:border-salt dark:ring-salt' : 'border-transparent', { default: 'bg-white text-ink-soft ring-1 ring-line', muted: 'bg-salt text-ink-soft', primary: 'bg-denim text-white', dark: 'bg-denim-950 text-white', accent: 'bg-kumquat text-stealth' }[v])}>{v}</button>
            ))}
          </div>
        </div>
      )}
      {hasCols && (
        <div>
          <Label>Columns</Label>
          <div className={SEG}>{[1, 2, 3, 4].map((v) => <button key={v} className={segBtn((s.columns ?? (bp === 'mobile' ? 1 : 3)) === v)} onClick={() => set({ columns: v })}>{v}</button>)}</div>
        </div>
      )}
      <div className="flex items-center justify-between">
        <Label>Hide on {bp}</Label>
        <Toggle checked={!!s.hidden} onChange={(v) => set({ hidden: v })} />
      </div>
      {block.type === 'hero' && bp === 'desktop' && (
        <div className="flex items-center justify-between"><Label>Full-height hero</Label><Toggle checked={!!block.style.fullHeight} onChange={(v) => set({ fullHeight: v })} /></div>
      )}
      {bp === 'desktop' && <EffectsPanel block={block} />}
    </div>
  );
}

const ANIMS = [['none', 'None'], ['fade-up', 'Fade up'], ['fade', 'Fade'], ['rise', 'Rise'], ['zoom', 'Zoom'], ['blur', 'Blur in'], ['slide-left', 'Slide from left'], ['slide-right', 'Slide from right']];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="space-y-3 border-t border-line pt-4 dark:border-line-dark"><div className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">{title}</div>{children}</div>;
}

function ColorField({ value, onChange, label }: { value?: string; onChange: (v: string | undefined) => void; label: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Label>{label}</Label>
      <div className="flex items-center gap-1.5">
        {value && <button className="text-[11px] text-ink-faint hover:text-red-600" onClick={() => onChange(undefined)}>Reset</button>}
        <input type="color" value={value ?? '#ffffff'} onChange={(e) => onChange(e.target.value)} className="h-7 w-9 cursor-pointer rounded border border-line bg-transparent p-0" aria-label={label} />
      </div>
    </div>
  );
}

function EffectsPanel({ block }: { block: Block }) {
  const patchStyle = useEditor((s) => s.patchStyle);
  const open = usePicker((s) => s.open);
  const st = block.style;
  const set = (patch: Partial<Block['style']>) => patchStyle(block.id, patch);
  return (
    <>
      <Section title="Motion">
        <div><Label>Entrance animation</Label><Select className="h-9" value={st.animation ?? 'none'} onChange={(e) => set({ animation: e.target.value as any })}>{ANIMS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select></div>
        {st.animation && st.animation !== 'none' && <div><Label hint={`${st.animDelay ?? 0} ms`}>Delay</Label><input type="range" min={0} max={800} step={50} value={st.animDelay ?? 0} onChange={(e) => set({ animDelay: Number(e.target.value) })} className="w-full accent-kumquat" /></div>}
        <div className="flex items-center justify-between"><Label>Stagger items</Label><Toggle checked={!!st.stagger} onChange={(v) => set({ stagger: v, animation: st.animation && st.animation !== 'none' ? st.animation : 'fade-up' })} /></div>
      </Section>
      <Section title="Background & colour">
        <ColorField label="Background colour" value={st.bgColor} onChange={(v) => set({ bgColor: v })} />
        <ColorField label="Text colour" value={st.textColor} onChange={(v) => set({ textColor: v })} />
        <div>
          <Label>Background image</Label>
          <div className="flex items-center gap-2">
            {st.bgImage ? <img src={st.bgImage} alt="" className="h-10 w-16 rounded object-cover" /> : null}
            <Button size="xs" variant="secondary" onClick={() => open((url) => set({ bgImage: url }))}>{st.bgImage ? 'Replace' : 'Choose'}</Button>
            {st.bgImage && <button className="text-xs text-ink-faint hover:text-red-600" onClick={() => set({ bgImage: undefined })}>Remove</button>}
          </div>
        </div>
        <div><Label>Background video URL</Label><Input className="h-9" placeholder="MP4, YouTube or Vimeo" value={st.bgVideo ?? ''} onChange={(e) => set({ bgVideo: e.target.value || undefined })} /></div>
        {(st.bgImage || st.bgVideo) && <div><Label hint={`${Math.round((st.overlay ?? 0.45) * 100)}%`}>Dark overlay</Label><input type="range" min={0} max={0.9} step={0.05} value={st.overlay ?? 0.45} onChange={(e) => set({ overlay: Number(e.target.value) })} className="w-full accent-kumquat" /></div>}
      </Section>
      <Section title="Layout precision">
        <div className="grid grid-cols-2 gap-2">
          <div><Label hint="px">Top padding</Label><Input className="h-9" type="number" min={0} max={400} placeholder="auto" value={st.padTop ?? ''} onChange={(e) => set({ padTop: e.target.value === '' ? undefined : Number(e.target.value) })} /></div>
          <div><Label hint="px">Bottom padding</Label><Input className="h-9" type="number" min={0} max={400} placeholder="auto" value={st.padBottom ?? ''} onChange={(e) => set({ padBottom: e.target.value === '' ? undefined : Number(e.target.value) })} /></div>
        </div>
        <div><Label>Content width</Label><div className={SEG}>{(['narrow', 'normal', 'wide', 'full'] as const).map((v) => <button key={v} className={segBtn((st.width ?? 'normal') === v)} onClick={() => set({ width: v })}>{v}</button>)}</div></div>
        <div><Label>Bottom divider</Label><div className={SEG}>{(['none', 'wave', 'slant', 'curve'] as const).map((v) => <button key={v} className={segBtn((st.divider ?? 'none') === v)} onClick={() => set({ divider: v })}>{v}</button>)}</div></div>
      </Section>
      <Section title="Advanced">
        <div><Label hint="for #links">Anchor ID</Label><Input className="h-9" placeholder="e.g. pricing" value={st.anchor ?? ''} onChange={(e) => set({ anchor: e.target.value.replace(/[^\w-]/g, '') || undefined })} /></div>
        <div><Label hint="custom CSS">CSS class</Label><Input className="h-9" placeholder="e.g. my-section" value={st.cssClass ?? ''} onChange={(e) => set({ cssClass: e.target.value.replace(/[^\w -]/g, '') || undefined })} /></div>
      </Section>
    </>
  );
}

export const Inspector = memo(function Inspector() {
  const block = useEditor(selectedBlock);
  const page = useEditor(currentPage);
  const { patchProps, removeBlock, duplicateBlock, moveBlock } = useEditor(useShallow((s) => ({ patchProps: s.patchProps, removeBlock: s.removeBlock, duplicateBlock: s.duplicateBlock, moveBlock: s.moveBlock })));
  const [tab, setTab] = useState<'content' | 'style'>('content');
  if (!block || !page) return null;
  const def = BLOCKS[block.type];
  const idx = page.blocks.findIndex((b) => b.id === block.id);
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-line px-4 pb-3 pt-4 dark:border-line-dark">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-faint">{def.category}</div>
            <h3 className="font-semibold text-ink dark:text-white">{def.label}</h3>
          </div>
          <div className="flex">
            <IconButton label="Move up" disabled={idx <= 0} onClick={() => moveBlock(idx, idx - 1)}><ArrowUp className="h-4 w-4" /></IconButton>
            <IconButton label="Move down" disabled={idx >= page.blocks.length - 1} onClick={() => moveBlock(idx, idx + 1)}><ArrowDown className="h-4 w-4" /></IconButton>
            <IconButton label="Duplicate" onClick={() => duplicateBlock(block.id)}><Copy className="h-4 w-4" /></IconButton>
            <IconButton label="Delete" className="hover:!text-red-600" onClick={() => removeBlock(block.id)}><Trash2 className="h-4 w-4" /></IconButton>
          </div>
        </div>
        <div className={cn(SEG, 'mt-3')}>
          <button className={segBtn(tab === 'content')} onClick={() => setTab('content')}>Content</button>
          <button className={segBtn(tab === 'style')} onClick={() => setTab('style')}>Layout & style</button>
        </div>
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {tab === 'content' ? def.fields.map((f) => (
          <div key={f.key} className={f.type === 'toggle' ? 'flex items-center justify-between' : ''}>
            <Label hint={f.help && f.type !== 'toggle' ? undefined : undefined}>{f.label}</Label>
            {f.type === 'list'
              ? <ListField field={f} value={getPath(block.props, f.key)} onChange={(v) => patchProps(block.id, { [f.key]: v })} />
              : <FieldInput field={f} value={getPath(block.props, f.key)} onChange={(v) => patchProps(block.id, { [f.key]: v })} />}
            {f.help && <p className="mt-1 text-xs text-ink-faint">{f.help}</p>}
          </div>
        )) : <StylePanel block={block} />}
        {tab === 'content' && <p className="rounded-lg bg-salt px-3 py-2 text-xs text-ink-muted dark:bg-denim-800 dark:text-denim-300">Tip: click any text on the canvas to edit it in place. Click images to replace them.</p>}
      </div>
    </div>
  );
});
