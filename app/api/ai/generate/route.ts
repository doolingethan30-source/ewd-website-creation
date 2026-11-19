import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
import { generateSystemPrompt } from '@/core/ai-prompts';
import { SiteSpecSchema } from '@/core/ai-spec';
import { BriefSchema, localBrief } from '@/core/gen/brief';
import { normalisePlan, PlanSchema } from '@/core/gen/plan';
import { pagePrompt, strategyPrompt } from '@/core/gen/prompts';
import { AI_COST } from '@/core/plans';
import { authorizeAI } from '@/server/ai-guard';
import { claudeConfigured, claudeJson } from '@/server/claude';
import { HttpError, clientIp, handler, json, rateLimit } from '@/server/http';
import { resolvePhotos, photosConfigured } from '@/server/photos';

export const runtime = 'nodejs';
export const maxDuration = 120;

const secret = () => process.env.MEMBER_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.ANTHROPIC_API_KEY || 'dev';
/** A short-lived ticket proving this generation was paid for (credits are charged once, at the strategy stage). */
function signTicket(p: { gen: string; user: string; pages: number }) {
  const body = Buffer.from(JSON.stringify({ ...p, exp: Date.now() + 45 * 60_000 })).toString('base64url');
  return `${body}.${createHmac('sha256', secret()).update(body).digest('base64url')}`;
}
function verifyTicket(t: string): { gen: string; user: string; pages: number } {
  const [body, sig] = String(t).split('.');
  const want = body ? createHmac('sha256', secret()).update(body).digest('base64url') : '';
  if (!body || !sig || sig.length !== want.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(want))) throw new HttpError(401, 'This generation has expired. Start again — you won’t be charged twice for the same prompt within 45 minutes.');
  const p = JSON.parse(Buffer.from(body, 'base64url').toString());
  if (Number(p.exp) < Date.now()) throw new HttpError(401, 'This generation has expired. Please start again.');
  return p;
}

const Legacy = z.object({ prompt: z.string().min(8).max(2000) });
const Strategy = z.object({ stage: z.literal('strategy'), prompt: z.string().min(8).max(2000) });
const Page = z.object({ stage: z.literal('page'), ticket: z.string().max(2000), brief: BriefSchema, plan: PlanSchema, pageIndex: z.number().int().min(0).max(7) });
const PageOut = z.object({ blocks: z.array(z.object({ type: z.string().max(30), props: z.record(z.string(), z.any()).optional(), style: z.record(z.string(), z.any()).optional() })).min(1).max(14) });

export const POST = handler(async (req: Request) => {
  const raw = await req.json();
  if (raw?.stage === 'strategy') {
    const { prompt } = Strategy.parse(raw);
    const auth = await authorizeAI(req, AI_COST.generateSite, 'generate_site');
    const draft = localBrief(prompt);
    const out = (await claudeJson(strategyPrompt(), `User's description:\n"""${prompt}"""\n\nA quick automatic reading (correct or improve it):\n${JSON.stringify({ industry: draft.industry, name: draft.name, location: draft.location, features: draft.features })}`, 7000)) as any;
    const brief = BriefSchema.safeParse({ ...draft, ...(out?.brief ?? {}) });
    const plan = PlanSchema.safeParse(out?.plan);
    if (!brief.success || !plan.success) throw new HttpError(502, 'The AI returned an incomplete plan. Please try again.');
    const ticket = signTicket({ gen: randomUUID(), user: auth.userId ?? `ip:${clientIp(req)}`, pages: plan.data.pages.length });
    return json({ brief: brief.data, plan: normalisePlan(plan.data, brief.data), ticket, photos: photosConfigured(), creditsUsed: AI_COST.generateSite });
  }
  if (raw?.stage === 'page') {
    const { ticket, brief, plan, pageIndex } = Page.parse(raw);
    const t = verifyTicket(ticket);
    if (pageIndex >= t.pages) throw new HttpError(400, 'Page out of range for this generation.');
    rateLimit(`gen-page:${t.gen}`, t.pages * 3, 45 * 60_000); // each page may be retried a couple of times
    if (!claudeConfigured()) throw new HttpError(503, 'AI is not configured.');
    const page = plan.pages[pageIndex];
    const sitemap = plan.pages.map((p) => `${p.title} → ${p.path} (${p.purpose})`).join('\n');
    const user = [
      `Brief:\n${JSON.stringify(brief)}`,
      `Art direction: ${plan.direction} — ${plan.rationale}\nDesign: ${JSON.stringify(plan.design)}`,
      `Sitemap (use these paths for links):\n${sitemap}\nPrimary call to action: "${plan.navCta.label}" → ${plan.navCta.path}`,
      `Write this page now: "${page.title}" (${page.path}) — purpose: ${page.purpose}\nPlanned sections in order: ${JSON.stringify(page.sections)}`,
    ].join('\n\n');
    const out = PageOut.safeParse(await claudeJson(pagePrompt(photosConfigured()), user, 8000));
    if (!out.success) throw new HttpError(502, `The AI returned an invalid “${page.title}” page. Retrying usually fixes this.`);
    const blocks = await resolvePhotos(out.data.blocks);
    return json({ blocks });
  }
  // Legacy single-shot generation (kept for older clients).
  const { prompt } = Legacy.parse(raw);
  await authorizeAI(req, AI_COST.generateSite, 'generate_site');
  const spec = await claudeJson(generateSystemPrompt(), `Build a complete website for this brief:\n\n"""${prompt}"""`);
  const parsed = SiteSpecSchema.safeParse(spec);
  if (!parsed.success) throw new HttpError(502, 'The AI produced an incomplete site. Please try again.');
  return json({ spec: parsed.data, creditsUsed: AI_COST.generateSite });
});
