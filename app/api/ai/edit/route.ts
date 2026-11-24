import { z } from 'zod';
import { editSystemPrompt } from '@/core/ai-prompts';
import { EditResultSchema, siteOutline } from '@/core/ops';
import { AI_COST } from '@/core/plans';
import type { Site } from '@/core/types';
import { authorizeAIDeferred } from '@/server/ai-guard';
import { claudeJson } from '@/server/claude';
import { HttpError, handler, json } from '@/server/http';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Body = z.object({
  site: z.object({ id: z.string(), name: z.string(), theme: z.record(z.string(), z.any()), pages: z.array(z.any()).min(1) }).passthrough(),
  pageId: z.string(),
  instruction: z.string().min(2).max(1500),
  selectedBlockId: z.string().nullish(),
});

export const POST = handler(async (req: Request) => {
  const body = Body.parse(await req.json());
  const auth = await authorizeAIDeferred(req, AI_COST.editSite, 'edit_site');
  const site = body.site as unknown as Site;
  const outline = siteOutline(site, body.pageId);
  const user = [
    `Website outline (JSON):\n${JSON.stringify(outline)}`,
    `Current page id: ${body.pageId}`,
    body.selectedBlockId ? `Selected block id: ${body.selectedBlockId} (scope changes to this block unless the user clearly means more)` : 'No block selected.',
    `Instruction: """${body.instruction}"""`,
  ].join('\n\n');
  const raw = await claudeJson(editSystemPrompt(), user, 8000, { userId: auth.userId, action: 'edit_site' });
  const parsed = EditResultSchema.safeParse(raw);
  if (!parsed.success) throw new HttpError(502, 'The AI returned an invalid change set. Nothing was changed.');
  // Reject ops that reference ids not in this site (defence in depth against hallucinated ids).
  const ids = new Set(site.pages.flatMap((p) => [p.id, ...p.blocks.map((b) => b.id)]));
  const ops = parsed.data.ops.filter((o) => !('blockId' in o) || ids.has(o.blockId)).filter((o) => !('pageId' in o) || ids.has(o.pageId));
  await auth.charge(); // only after a valid result — failed edits are free
  return json({ result: { summary: parsed.data.summary, ops }, creditsUsed: AI_COST.editSite });
});
