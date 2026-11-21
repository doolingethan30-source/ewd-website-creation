/**
 * Generation orchestrator (runs in the browser). Stages: understand → art direction & plan →
 * write pages → self-review. Progress is real (each stage reports when it finishes), every
 * completed stage is saved so a failed or interrupted generation resumes where it stopped,
 * and credits are charged once per generation — never on retries or resume.
 */
import type { Site } from '../types';
import { localBrief, type Brief } from './brief';
import { composeSite, type AIBlock } from './compose';
import { localPlan, type Plan } from './plan';
import { reviewSite, type QualityReport } from './quality';
import { applyHintsToBrief, composePrompt, type GenHints } from './hints';

export type StageId = 'understand' | 'direct' | 'pages' | 'review';
export interface GenJob {
  v: 2; id: string; prompt: string; seed: string; ownerId: string;
  engine: 'claude' | 'local' | null; charged: boolean;
  brief?: Brief; plan?: Plan; ticket?: string;
  hints?: GenHints; aiPages: Record<number, AIBlock[]>; fallbackPages: number[];
  stage: StageId; status: 'running' | 'failed' | 'done'; error?: string; startedAt: string;
}
export interface Progress { stage: StageId; detail: string; pageIndex?: number; pageCount?: number }
export interface Deps {
  strategy: (prompt: string) => Promise<{ engine: 'claude'; brief: Brief; plan: Plan; ticket: string } | { engine: 'local' }>;
  page: (req: { ticket: string; brief: Brief; plan: Plan; pageIndex: number }) => Promise<{ blocks: AIBlock[] }>;
  onProgress: (p: Progress, job: GenJob) => void;
  save: (job: GenJob | null) => void;
}

export const JOB_KEY = 'ewd:genjob:v2';
export function loadJob(): GenJob | null { try { const j = JSON.parse(localStorage.getItem(JOB_KEY) || 'null'); return j?.v === 2 ? j : null; } catch { return null; } }
export function saveJob(job: GenJob | null) { try { if (job) localStorage.setItem(JOB_KEY, JSON.stringify(job)); else localStorage.removeItem(JOB_KEY); } catch { /* storage full or private mode */ } }

export function newJob(prompt: string, ownerId: string, hints?: GenHints): GenJob {
  return { v: 2, hints, id: Math.random().toString(36).slice(2), prompt: prompt.trim(), seed: prompt.trim() + ':' + Date.now(), ownerId, engine: null, charged: false, aiPages: {}, fallbackPages: [], stage: 'understand', status: 'running', startedAt: new Date().toISOString() };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function runPipeline(job: GenJob, deps: Deps): Promise<{ site: Site; report: QualityReport; job: GenJob }> {
  const step = (p: Progress) => { job.stage = p.stage; deps.save(job); deps.onProgress(p, job); };
  job.status = 'running'; job.error = undefined;
  try {
    // 1 + 2. Understand the brief, choose a direction, plan the site.
    if (!job.brief || !job.plan) {
      step({ stage: 'understand', detail: 'Reading your description' });
      if (!job.charged) {
        const r = await deps.strategy(composePrompt(job.prompt, job.hints));
        job.charged = true;
        if (r.engine === 'claude') { job.engine = 'claude'; job.brief = r.brief; job.plan = r.plan; job.ticket = r.ticket; }
        else { job.engine = 'local'; job.brief = applyHintsToBrief(localBrief(composePrompt(job.prompt, job.hints)), job.hints); job.plan = localPlan(job.brief, job.seed, job.hints?.pages); }
      } else {
        job.engine = 'local'; job.brief = applyHintsToBrief(localBrief(composePrompt(job.prompt, job.hints)), job.hints); job.plan = localPlan(job.brief, job.seed, job.hints?.pages);
      }
      deps.save(job);
      step({ stage: 'direct', detail: `${job.plan!.direction} direction · ${job.plan!.pages.length} pages planned` });
      await sleep(250);
    }
    const brief = job.brief!, plan = job.plan!;
    // 3. Write every page (Claude), keeping finished pages if a later one fails.
    if (job.engine === 'claude' && job.ticket) {
      for (let i = 0; i < plan.pages.length; i++) {
        if (job.aiPages[i] || job.fallbackPages.includes(i)) continue;
        step({ stage: 'pages', detail: `Writing ${plan.pages[i].title}`, pageIndex: i, pageCount: plan.pages.length });
        let ok = false;
        for (let attempt = 0; attempt < 2 && !ok; attempt++) {
          try { const r = await deps.page({ ticket: job.ticket, brief, plan, pageIndex: i }); job.aiPages[i] = r.blocks; ok = true; }
          catch (e: any) { if (/expired/i.test(e?.message ?? '')) throw e; if (attempt === 0) await sleep(800); }
        }
        if (!ok) job.fallbackPages.push(i); // the built-in engine writes this page so the site is never incomplete
        deps.save(job);
      }
    } else {
      for (let i = 0; i < plan.pages.length; i++) { step({ stage: 'pages', detail: `Composing ${plan.pages[i].title}`, pageIndex: i, pageCount: plan.pages.length }); await sleep(120); }
    }
    // 4. Assemble and self-review.
    step({ stage: 'review', detail: 'Checking design, content, accessibility and SEO' });
    const site = composeSite(brief, plan, job.ownerId, job.seed, job.engine === 'claude' ? job.aiPages : undefined);
    const { site: reviewed, report } = reviewSite(site, job.prompt);
    if (job.fallbackPages.length) report.checks.push({ id: 'fallback', group: 'Content', label: 'Pages written by the built-in engine', status: 'warn', detail: `The AI couldn’t finish ${job.fallbackPages.map((i) => plan.pages[i].title).join(', ')}, so EWD’s built-in engine wrote ${job.fallbackPages.length > 1 ? 'them' : 'it'}. Ask the AI assistant to rewrite ${job.fallbackPages.length > 1 ? 'them' : 'it'} anytime.` });
    job.status = 'done'; deps.save(job);
    return { site: reviewed, report, job };
  } catch (e: any) {
    job.status = 'failed'; job.error = e?.message ?? 'Generation failed.'; deps.save(job);
    throw e;
  }
}
