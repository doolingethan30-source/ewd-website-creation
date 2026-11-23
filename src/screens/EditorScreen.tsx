'use client';
import { useShallow } from 'zustand/react/shallow';
import { DndContext, DragOverlay, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from '@dnd-kit/core';
import { ArrowLeft, ChevronDown, Eye, EyeOff, History, Monitor, Redo2, Rocket, Smartphone, Sparkles, Tablet, Undo2, Check, Save, LayoutTemplate } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BLOCKS } from '@/core/blocks';
import type { BlockType } from '@/core/types';
import { repo } from '@/data';
import { Link, useNav } from '@/lib/nav';
import { Canvas } from '@/editor/Canvas';
import { AIPanel } from '@/editor/AIPanel';
import { Inspector, usePicker } from '@/editor/Inspector';
import { MediaPicker } from '@/editor/MediaPicker';
import { PANELS, SidebarPanel, type PanelId } from '@/editor/Sidebar';
import { PublishDialog, SavingIndicator, VersionsDialog } from '@/editor/dialogs';
import { GenerationReport } from '@/editor/GenReport';
import { currentPage, useEditor } from '@/editor/store';
import { Logo, RequireAuth, ThemeToggle, useSession } from '@/ui/brand';
import { GuestBanner, openSignup } from '@/ui/guest';
import { Badge, Button, IconButton, Spinner, cn, toast } from '@/ui/kit';

export default function EditorScreen({ siteId }: { siteId: string }) {
  return <RequireAuth><Editor siteId={siteId} /></RequireAuth>;
}

function Editor({ siteId }: { siteId: string }) {
  const nav = useNav();
  const user = useSession((s) => s.user);
  const saveAsTemplate = async () => {
    const cur = useEditor.getState().site; if (!cur?.settings.templateDraftOf) return;
    try {
      const id = cur.settings.templateDraftOf;
      // Admin-only tools load on demand so the editor doesn't download the template catalogue.
      const [t, { TEMPLATE_CATEGORIES }, { saveSiteAsTemplate }, { templateSite, useTemplateLibrary }] = await Promise.all([repo.getTemplate(id, { includeDrafts: true }), import('@/core/templates'), import('./template-admin'), import('./templates')]);
      const { settings: _s, ...rest } = cur;
      await saveSiteAsTemplate({ ...rest, settings: { ...cur.settings, templateDraftOf: undefined } }, { id, name: t?.name ?? cur.name, category: t?.category ?? TEMPLATE_CATEGORIES[0] });
      templateSite(id, true); useTemplateLibrary.getState().load(true, true);
      toast.success('Template updated in the library.');
    } catch (e: any) { toast.error(e.message); }
  };
  const { site, load, revision, undo, redo, past, future, bp, setBp, selectedId, select, removeBlock, duplicateBlock, insertBlock, moveBlock, pageId, setPage } = useEditor(useShallow((s) => ({ site: s.site, load: s.load, revision: s.revision, undo: s.undo, redo: s.redo, past: s.past, future: s.future, bp: s.bp, setBp: s.setBp, selectedId: s.selectedId, select: s.select, removeBlock: s.removeBlock, duplicateBlock: s.duplicateBlock, insertBlock: s.insertBlock, moveBlock: s.moveBlock, pageId: s.pageId, setPage: s.setPage })));
  const page = useEditor(currentPage);
  const [error, setError] = useState('');
  const [panel, setPanel] = useState<PanelId | null>('add');
  const [right, setRight] = useState<'inspect' | 'ai'>('inspect');
  const [previewing, setPreviewing] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'saving' | 'dirty' | 'error'>('saved');
  const [pageMenu, setPageMenu] = useState(false);
  const [dragType, setDragType] = useState<string | null>(null);
  const picker = usePicker();
  const loadedRev = useRef(-1);
  const lastAutoVersion = useRef(Date.now());

  // Load
  useEffect(() => {
    let alive = true;
    repo.getSite(siteId).then((s) => {
      if (!alive) return;
      if (!s) return setError('This site could not be found, or you do not have access to it.');
      load(s);
      loadedRev.current = 0;
    }).catch((e) => setError(e.message));
    return () => { alive = false; };
  }, [siteId, load]);

  // Autosave (debounced) + periodic autosave version
  const saveNow = useCallback(async () => {
    const s = useEditor.getState().site;
    if (!s) return;
    setSaveState('saving');
    try {
      await repo.saveSite(s);
      setSaveState('saved');
      if (Date.now() - lastAutoVersion.current > 3 * 60_000) {
        lastAutoVersion.current = Date.now();
        repo.createVersion(s, 'Autosave', 'autosave').catch(() => {});
      }
    } catch (e: any) {
      setSaveState('error');
      toast.error(`Couldn't save: ${e.message}`);
    }
  }, []);
  useEffect(() => {
    if (!site || revision === 0 || revision === loadedRev.current) return;
    setSaveState('dirty');
    const t = setTimeout(saveNow, 900);
    return () => clearTimeout(t);
  }, [revision, site, saveNow]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (saveState === 'dirty' || saveState === 'saving') { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [saveState]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName);
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); saveNow(); return; }
      if (typing) return;
      if (mod && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if (mod && e.key.toLowerCase() === 'y') { e.preventDefault(); redo(); }
      else if (mod && e.key.toLowerCase() === 'd' && selectedId) { e.preventDefault(); duplicateBlock(selectedId); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) { e.preventDefault(); removeBlock(selectedId); }
      else if (e.key === 'Escape') { select(null); setPreviewing(false); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo, redo, selectedId, removeBlock, duplicateBlock, select, saveNow]);

  useEffect(() => { if (selectedId) setRight((r) => (r === 'ai' ? r : 'inspect')); }, [selectedId]);

  // Drag & drop: library → canvas, and reordering on canvas
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const onDragStart = (e: DragStartEvent) => setDragType(String(e.active.id).startsWith('lib:') ? String(e.active.id).slice(4) : null);
  const onDragEnd = (e: DragEndEvent) => {
    setDragType(null);
    const { active, over } = e;
    if (!over || !page) return;
    const aid = String(active.id);
    const overIdx = over.id === 'canvas-end' ? undefined : page.blocks.findIndex((b) => b.id === over.id);
    if (aid.startsWith('lib:')) {
      insertBlock(aid.slice(4) as BlockType, overIdx === -1 ? undefined : overIdx);
      return;
    }
    const from = page.blocks.findIndex((b) => b.id === aid);
    if (from >= 0 && overIdx !== undefined && overIdx >= 0 && from !== overIdx) moveBlock(from, overIdx);
  };

  if (error) return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-salt p-6 text-center dark:bg-denim-950">
      <p className="text-ink-soft dark:text-denim-100">{error}</p>
      <Button onClick={() => nav.navigate('/dashboard')}>Back to dashboard</Button>
    </div>
  );
  if (!site || !page) return <div className="flex h-screen items-center justify-center bg-salt dark:bg-denim-950"><Spinner /></div>;

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setDragType(null)}>
      <div className="flex h-screen flex-col overflow-hidden bg-salt-200/60 text-ink dark:bg-denim-950 dark:text-salt">
        {/* Top bar */}
        <header className="relative z-40 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-white px-2 dark:border-line-dark dark:bg-denim-900 sm:px-3">
          <IconButton label="Back to dashboard" onClick={() => nav.navigate('/dashboard')}><ArrowLeft className="h-4 w-4" /></IconButton>
          <Link href="/dashboard" className="hidden lg:block"><Logo className="text-ink dark:text-white [&>span>span]:hidden" /></Link>
          <div className="mx-1 hidden h-6 w-px bg-denim-100 dark:bg-denim-700 lg:block" />
          <div className="min-w-0">
            <div className="flex items-center gap-2"><span className="truncate text-sm font-semibold">{site.name}</span><Badge tone={site.status === 'published' ? 'success' : 'neutral'}>{site.status === 'published' ? 'Live' : 'Draft'}</Badge>{user?.isGuest && <Badge tone="warning">Guest</Badge>}</div>
            <div className="relative">
              <button onClick={() => setPageMenu(!pageMenu)} className="flex items-center gap-1 text-xs text-ink-faint hover:text-ink-soft dark:hover:text-salt">{page.title} <span className="opacity-60">{page.path}</span><ChevronDown className="h-3 w-3" /></button>
              {pageMenu && (
                <div className="absolute left-0 top-6 z-50 w-56 rounded-xl border border-line bg-white p-1 shadow-lift animate-scale-in dark:border-line-dark-strong dark:bg-denim-800" onMouseLeave={() => setPageMenu(false)}>
                  {site.pages.map((p) => <button key={p.id} onClick={() => { setPage(p.id); setPageMenu(false); }} className={cn('flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-salt dark:hover:bg-denim-700', p.id === pageId && 'font-semibold')}>{p.title}<span className="text-xs text-ink-faint">{p.path}</span></button>)}
                  <button onClick={() => { setPanel('pages'); setPageMenu(false); }} className="w-full rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-salt dark:text-salt dark:hover:bg-denim-800">Manage pages…</button>
                </div>
              )}
            </div>
          </div>

          <div className="mx-auto flex items-center gap-0.5 rounded-lg bg-salt p-0.5 dark:bg-denim-800">
            {([['desktop', Monitor], ['tablet', Tablet], ['mobile', Smartphone]] as const).map(([k, I]) => (
              <button key={k} onClick={() => setBp(k)} aria-label={k} title={`${k[0].toUpperCase() + k.slice(1)} view`} className={cn('flex h-8 w-9 items-center justify-center rounded-md transition', bp === k ? 'bg-white text-ink shadow-sm dark:bg-denim-600 dark:text-white' : 'text-ink-faint hover:text-ink')}><I className="h-4 w-4" /></button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            <SavingIndicator state={saveState} />
            <IconButton label="Undo (Ctrl+Z)" disabled={!past.length} onClick={undo}><Undo2 className="h-4 w-4" /></IconButton>
            <IconButton label="Redo (Ctrl+Shift+Z)" disabled={!future.length} onClick={redo}><Redo2 className="h-4 w-4" /></IconButton>
            <IconButton label="Version history" onClick={() => setVersionsOpen(true)}><History className="h-4 w-4" /></IconButton>
            <ThemeToggle className="hidden sm:inline-flex" />
            <Button variant="secondary" size="sm" onClick={() => { setPreviewing(!previewing); select(null); }} icon={previewing ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />} className="hidden sm:inline-flex">{previewing ? 'Edit' : 'Preview'}</Button>
            {user?.isAdmin && site.settings.templateDraftOf && <Button variant="secondary" size="sm" icon={<LayoutTemplate className="h-4 w-4" />} onClick={saveAsTemplate} data-testid="save-as-template">Save as template</Button>}
            {user?.isGuest && <Button variant="secondary" size="sm" onClick={() => openSignup({ reason: 'save' })} icon={<Save className="h-4 w-4" />} data-testid="guest-save">Save</Button>}
            <Button variant="accent" size="sm" onClick={() => user?.isGuest ? openSignup({ reason: 'publish', then: () => setPublishOpen(true) }) : setPublishOpen(true)} icon={<Rocket className="h-4 w-4" />}>{site.status === 'published' ? 'Update' : 'Publish'}</Button>
          </div>
        </header>
        <GuestBanner compact />
        {user?.isAdmin && site.settings.templateDraftOf && <div className="flex items-center gap-2 bg-denim-950 px-4 py-1.5 text-xs text-white/85"><LayoutTemplate className="h-3.5 w-3.5 text-white/60" />Template working copy — edit freely, then <b>Save as template</b> to update “{site.settings.templateDraftOf}” in the library.</div>}

        <div className="flex min-h-0 flex-1">
          {/* Rail */}
          {!previewing && (
            <nav className="flex w-[60px] shrink-0 flex-col items-center gap-1 border-r border-line bg-white py-2 dark:border-line-dark dark:bg-denim-900">
              {PANELS.map(({ id, label, icon: I }) => (
                <button key={id} onClick={() => setPanel(panel === id ? null : id)} className={cn('flex w-12 flex-col items-center gap-0.5 rounded-lg py-2 text-[10px] font-medium transition', panel === id ? 'bg-white text-ink shadow-[0_0_0_1px_#E4DFD5,0_1px_2px_rgba(11,23,38,.06)] dark:bg-denim-800 dark:text-white dark:shadow-none' : 'text-ink-muted hover:bg-salt hover:text-ink dark:text-denim-300 dark:hover:bg-denim-800')}>
                  <I className="h-[18px] w-[18px]" />{label}
                </button>
              ))}
            </nav>
          )}
          {/* Panel */}
          {!previewing && panel && (
            <aside className="w-[290px] shrink-0 border-r border-line bg-white animate-fade-up dark:border-line-dark dark:bg-denim-900" style={{ animationDuration: '.2s' }}>
              <SidebarPanel panel={panel} />
            </aside>
          )}
          {/* Canvas */}
          <main className="relative min-w-0 flex-1 overflow-y-auto" id="ewd-canvas-scroll">
            <Canvas previewing={previewing} />
          </main>
          {/* Right panel */}
          {!previewing && (
            <aside className="hidden w-[320px] shrink-0 flex-col border-l border-line bg-white dark:border-line-dark dark:bg-denim-900 md:flex">
              <div className="flex h-11 items-stretch gap-5 border-b border-line px-4 dark:border-line-dark">
                <button onClick={() => setRight('inspect')} className={cn('-mb-px border-b-2 text-[13px] font-medium transition', right === 'inspect' ? 'border-denim-900 text-ink dark:border-salt dark:text-white' : 'border-transparent text-ink-faint hover:text-ink-soft')}>Inspector</button>
                <button onClick={() => setRight('ai')} className={cn('-mb-px flex items-center gap-1.5 border-b-2 text-[13px] font-medium transition', right === 'ai' ? 'border-denim-900 text-ink dark:border-salt dark:text-white' : 'border-transparent text-ink-faint hover:text-ink-soft')}><Sparkles className="h-3.5 w-3.5 text-kumquat" />AI</button>
              </div>
              <div className="min-h-0 flex-1">
                {right === 'ai' ? <AIPanel /> : selectedId ? <Inspector /> : <NothingSelected onAI={() => setRight('ai')} />}
              </div>
            </aside>
          )}
        </div>
      </div>
      <DragOverlay dropAnimation={null}>
        {dragType && <div className="rounded-lg bg-denim px-3 py-2 text-sm font-medium text-white shadow-lift">{BLOCKS[dragType as BlockType]?.label}</div>}
      </DragOverlay>
      <GenerationReport siteId={site.id} />
      <PublishDialog open={publishOpen} onClose={() => setPublishOpen(false)} onPublished={() => setSaveState('saved')} />
      <VersionsDialog open={versionsOpen} onClose={() => setVersionsOpen(false)} />
      <MediaPicker open={!!picker.req} accept={picker.req?.accept} onClose={picker.close} onSelect={(url) => picker.req?.cb(url)} />
    </DndContext>
  );
}

function NothingSelected({ onAI }: { onAI: () => void }) {
  return (
    <div className="flex h-full flex-col items-center justify-center p-8 text-center">
      <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-salt dark:bg-denim-800"><Check className="h-6 w-6 text-denim-300" /></div>
      <h3 className="font-semibold">Select a section</h3>
      <p className="mt-1 text-sm text-ink-faint">Click any section on the canvas to edit its content, layout and responsive style.</p>
      <Button variant="secondary" size="sm" className="mt-5" icon={<Sparkles className="h-4 w-4 text-kumquat" />} onClick={onAI}>Ask AI instead</Button>
      <div className="mt-8 w-full space-y-1.5 text-left text-xs text-ink-faint">
        {[['Ctrl Z', 'Undo'], ['Ctrl Shift Z', 'Redo'], ['Ctrl D', 'Duplicate section'], ['Delete', 'Remove section'], ['Ctrl S', 'Save now'], ['Esc', 'Deselect']].map(([k, v]) => <div key={k} className="flex justify-between"><span>{v}</span><kbd className="rounded bg-salt px-1.5 font-mono text-[10px] dark:bg-denim-800">{k}</kbd></div>)}
      </div>
    </div>
  );
}
