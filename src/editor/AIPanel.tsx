'use client';
import { useShallow } from 'zustand/react/shallow';
import { ArrowUp, Crosshair, RotateCcw, Sparkles, X } from 'lucide-react';
import { memo, useEffect, useRef, useState } from 'react';
import { BLOCKS } from '@/core/blocks';
import { applyOps } from '@/core/ops';
import { PLANS, limitsFor } from '@/core/plans';
import { repo } from '@/data';
import { useSession } from '@/ui/brand';
import { Badge, cn, toast } from '@/ui/kit';
import { currentPage, selectedBlock, useEditor } from './store';

interface Msg { role: 'user' | 'ai'; text: string; changes?: number; engine?: 'claude' | 'demo'; undoable?: boolean; scope?: string }

const SUGGESTIONS_SITE = ['Adapt this template to my business: ', 'Completely redesign my homepage', 'Make this website look more luxurious', 'Improve the typography and spacing', 'Add an animated hero section', 'Optimise my website for mobile', 'Add a booking section', 'Add animations', 'Write SEO for this page'];
const SUGGESTIONS_BLOCK = ['Redesign this section', 'Make this shorter', 'Give it a dark background', 'Centre this section', 'Add more space'];

export const AIPanel = memo(function AIPanel({ onClose }: { onClose?: () => void }) {
  const site = useEditor((s) => s.site)!;
  const page = useEditor(currentPage)!;
  const block = useEditor(selectedBlock);
  const { replaceSite, undo, select } = useEditor(useShallow((s) => ({ replaceSite: s.replaceSite, undo: s.undo, select: s.select })));
  const { user, refresh } = useSession();
  const [msgs, setMsgs] = useState<Msg[]>([{ role: 'ai', text: `Hi${user?.fullName ? ' ' + user.fullName.split(' ')[0] : ''}! Tell me what to change and I'll edit your site directly — only the parts you mention. Select a section first to focus my changes there.` }]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [msgs, busy]);

  const limit = limitsFor(user).aiCreditsPerMonth;
  const send = async (text: string) => {
    const instruction = text.trim();
    if (!instruction || busy) return;
    setInput('');
    const scope = block ? BLOCKS[block.type].label : `${page.title} page`;
    setMsgs((m) => [...m, { role: 'user', text: instruction, scope }]);
    setBusy(true);
    try {
      const { result, engine } = await repo.aiEdit({ site, pageId: page.id, instruction, selectedBlockId: block?.id });
      if (!result.ops.length) {
        setMsgs((m) => [...m, { role: 'ai', text: result.summary, engine }]);
      } else {
        const { site: next, applied, skipped } = applyOps(site, result.ops);
        replaceSite(next, 'AI edit');
        repo.createVersion(next, `AI: ${instruction.slice(0, 60)}`, 'ai').catch(() => {});
        setMsgs((m) => [...m.map((x) => ({ ...x, undoable: false })), { role: 'ai', text: result.summary + (skipped.length ? ` (${skipped.length} change${skipped.length > 1 ? 's' : ''} skipped)` : ''), changes: applied, engine, undoable: true }]);
      }
      refresh();
    } catch (e: any) {
      setMsgs((m) => [...m, { role: 'ai', text: e.message ?? 'Something went wrong.' }]);
      if (e.code === 'limit') toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-4 py-3 dark:border-line-dark">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-denim-900 text-white dark:bg-salt dark:text-denim-900"><Sparkles className="h-4 w-4" /></span>
          <div><div className="text-sm font-semibold text-ink dark:text-white">AI assistant</div><div className="text-[11px] text-ink-faint">{user ? `${Math.max(0, limit - user.aiCreditsUsed)} of ${limit} credits left` : ''}</div></div>
        </div>
        {onClose && <button onClick={onClose} className="rounded-md p-1 text-ink-faint hover:bg-salt" aria-label="Close"><X className="h-4 w-4" /></button>}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {msgs.map((m, i) => (
          <div key={i} className={cn('flex flex-col', m.role === 'user' ? 'items-end' : 'items-start')}>
            {m.scope && <span className="mb-1 text-[10px] uppercase tracking-wider text-denim-300">{m.scope}</span>}
            <div className={cn('max-w-[92%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed', m.role === 'user' ? 'rounded-br-md bg-denim text-white dark:bg-salt dark:text-denim-900' : 'rounded-bl-md bg-salt text-ink dark:bg-denim-800 dark:text-salt')}>
              {m.text}
              {(m.changes || m.engine) && (
                <div className="mt-2 flex items-center gap-2">
                  {m.changes ? <Badge tone="accent">{m.changes} change{m.changes > 1 ? 's' : ''}</Badge> : null}
                  {m.engine && <Badge>{m.engine === 'claude' ? 'Claude' : 'Demo engine'}</Badge>}
                  {m.undoable && <button className="flex items-center gap-1 text-[11px] font-medium text-ink underline decoration-line-strong underline-offset-[3px] hover:decoration-ink dark:text-white dark:decoration-white/30 dark:hover:decoration-white" onClick={() => { undo(); setMsgs((x) => x.map((y, j) => (j === i ? { ...y, undoable: false, text: y.text + ' — undone.' } : y))); }}><RotateCcw className="h-3 w-3" />Undo</button>}
                </div>
              )}
            </div>
          </div>
        ))}
        {busy && <div className="flex items-center gap-2 text-xs text-ink-faint"><span className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-kumquat" style={{ animationDelay: `${i * 120}ms` }} />)}</span>Working on it…</div>}
        <div ref={end} />
      </div>
      <div className="border-t border-line p-3 dark:border-line-dark">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {(block ? SUGGESTIONS_BLOCK : SUGGESTIONS_SITE).slice(0, 6).map((s) => <button key={s} onClick={() => (s.endsWith(': ') ? setInput(s) : send(s))} disabled={busy} className="rounded-full border border-line px-2.5 py-1 text-[11px] text-ink-soft transition hover:border-line-strong hover:text-ink dark:hover:text-white dark:border-line-dark-strong dark:text-denim-100">{s}</button>)}
        </div>
        {block && (
          <div className="mb-2 flex items-center justify-between rounded-lg bg-salt px-2.5 py-1.5 text-xs text-ink-soft dark:bg-denim-800 dark:text-denim-200">
            <span className="flex items-center gap-1.5"><Crosshair className="h-3.5 w-3.5" />Focused on: <b>{BLOCKS[block.type].label}</b></span>
            <button onClick={() => select(null)} className="hover:underline">Whole page</button>
          </div>
        )}
        <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
            rows={2}
            placeholder={block ? `Change the ${BLOCKS[block.type].label.toLowerCase()}…` : 'Describe a change…'}
            className="w-full resize-none rounded-lg border border-line bg-white py-2.5 pl-3 pr-11 text-sm focus:border-denim-400 focus:ring-[3px] focus:ring-denim-500/[.12] focus:outline-none dark:border-line-dark-strong dark:bg-denim-900"
          />
          <button type="submit" disabled={!input.trim() || busy} className="absolute bottom-2.5 right-2 flex h-8 w-8 items-center justify-center rounded-lg bg-kumquat text-stealth transition hover:bg-kumquat-600 disabled:opacity-40" aria-label="Send"><ArrowUp className="h-4 w-4" /></button>
        </form>
      </div>
    </div>
  );
});
