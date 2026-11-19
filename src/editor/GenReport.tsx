'use client';
import { AlertTriangle, CheckCircle2, ShieldCheck, Sparkles, Wrench, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DIRECTIONS } from '@/core/design';
import type { QualityReport } from '@/core/gen/quality';
import { Badge, Button, cn } from '@/ui/kit';

interface Saved { report: QualityReport; engine: 'claude' | 'local' | null; direction?: string; rationale?: string; assumptions: string[]; pages: number }

/** Shown once after AI generation: what the engine decided and what its self-review found and fixed. */
export function GenerationReport({ siteId }: { siteId: string }) {
  const [data, setData] = useState<Saved | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => { try { const raw = sessionStorage.getItem(`ewd:gen-report:${siteId}`); if (raw) setData(JSON.parse(raw)); } catch { /* ignore */ } }, [siteId]);
  if (!data) return null;
  const close = () => { try { sessionStorage.removeItem(`ewd:gen-report:${siteId}`); } catch { /* ignore */ } setData(null); };
  const { report } = data;
  const passed = report.checks.filter((c) => c.status === 'pass').length;
  const dir = DIRECTIONS.find((d) => d.id === data.direction);
  return (
    <>
      {!open && (
        <div className="fixed bottom-4 left-4 z-40 w-[340px] rounded-xl border border-line bg-white p-4 shadow-pop dark:border-line-dark dark:bg-denim-900" data-testid="gen-report-card">
          <button aria-label="Dismiss" onClick={close} className="absolute right-2 top-2 rounded p-1 text-ink-faint hover:text-ink"><X className="h-4 w-4" /></button>
          <div className="flex items-center gap-2 text-[13.5px] font-semibold"><Sparkles className="h-4 w-4 text-kumquat" />Your site is ready</div>
          <p className="mt-1 text-[13px] text-ink-muted dark:text-denim-300">{dir ? `${dir.name} direction · ` : ''}{data.pages} pages. Self-review: {passed} passed, {report.fixes} fixed{report.warnings ? `, ${report.warnings} for you to check` : ''}.</p>
          <Button size="xs" variant="secondary" className="mt-3" onClick={() => setOpen(true)} data-testid="open-gen-report">View quality report</Button>
        </div>
      )}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-denim-950/50 p-4" onClick={() => setOpen(false)}>
          <div role="dialog" aria-label="Generation report" className="max-h-[85vh] w-full max-w-2xl overflow-auto rounded-2xl bg-white p-6 shadow-pop dark:bg-denim-900" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div><div className="t-label">Generation report</div><h2 className="t-title mt-1">Quality review · {report.score}/100</h2><p className="mt-1 text-[13px] text-ink-muted">Built with {data.engine === 'claude' ? 'Claude' : 'EWD’s built-in engine'}. Everything below was checked automatically{report.checks.some((c) => c.id === 'rendered') ? ', including a real render of every page at phone, tablet and desktop width' : ''}.</p></div>
              <button aria-label="Close" onClick={() => setOpen(false)} className="rounded p-1 text-ink-faint hover:text-ink"><X className="h-5 w-5" /></button>
            </div>
            {data.rationale && <p className="mt-4 rounded-lg bg-salt-50 px-4 py-3 text-[13.5px] dark:bg-denim-800"><b>{dir?.name ?? 'Art direction'}:</b> {data.rationale.replace(/^[^:]*:\s*/, '')}</p>}
            <ul className="mt-4 divide-y divide-line dark:divide-line-dark" data-testid="gen-report-checks">
              {report.checks.map((c) => (
                <li key={c.id} className="flex gap-3 py-3">
                  {c.status === 'pass' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : c.status === 'fixed' ? <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-denim-600" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />}
                  <div className="min-w-0 flex-1"><div className="flex items-center gap-2 text-[13.5px] font-medium">{c.label}<Badge tone={c.status === 'pass' ? 'success' : c.status === 'fixed' ? 'neutral' : 'warning'}>{c.status === 'pass' ? 'Passed' : c.status === 'fixed' ? 'Fixed automatically' : 'Check'}</Badge></div><p className="text-[13px] text-ink-muted dark:text-denim-300">{c.detail}</p></div>
                </li>
              ))}
            </ul>
            {data.assumptions.length > 0 && <div className="mt-4"><div className="t-label mb-2">Assumptions made</div><ul className="list-disc space-y-1 pl-5 text-[13px] text-ink-muted">{data.assumptions.map((a) => <li key={a}>{a}</li>)}</ul></div>}
            <p className={cn('mt-5 flex items-center gap-2 text-[12.5px] text-ink-faint')}><ShieldCheck className="h-4 w-4" />Hidden sections (reviews, team) are waiting for your real content — select them in the Layers panel to fill them in.</p>
            <div className="mt-5 flex justify-end"><Button onClick={() => { setOpen(false); close(); }}>Got it</Button></div>
          </div>
        </div>
      )}
    </>
  );
}
