import { z } from 'zod';
import { langName } from '@/core/i18n';
import { AI_COST } from '@/core/plans';
import { authorizeAIDeferred } from '@/server/ai-guard';
import { claudeJson } from '@/server/claude';
import { HttpError, handler, json } from '@/server/http';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Body = z.object({
  siteName: z.string().max(120),
  from: z.string().regex(/^[a-z]{2}$/),
  to: z.string().regex(/^[a-z]{2}$/),
  items: z.array(z.object({ key: z.string().max(200), text: z.string().max(6000) })).min(1).max(120),
});

/** Translate website text with Claude. Keys are returned unchanged; only listed keys are accepted back. */
export const POST = handler(async (req: Request) => {
  const body = Body.parse(await req.json());
  if (JSON.stringify(body.items).length > 60_000) throw new HttpError(413, 'Too much text in one go — translate a page at a time.');
  const auth = await authorizeAIDeferred(req, AI_COST.translateBatch, 'translate');
  const system = `You are a professional website translator. Translate from ${langName(body.from)} to ${langName(body.to)} for the website "${body.siteName}".
Rules: keep the meaning, tone and brand voice; sound natural to native speakers; keep proper nouns, brand names, prices, emails, URLs and placeholders like {{name}} unchanged; keep line breaks; keep roughly the same length for headings and buttons.
Reply with ONLY a JSON object mapping each key to its translation: {"key": "translation", ...}.`;
  const raw = (await claudeJson(system, JSON.stringify(Object.fromEntries(body.items.map((i) => [i.key, i.text]))), 12000, { userId: auth.userId, action: 'translate' })) as Record<string, unknown>;
  const allowed = new Set(body.items.map((i) => i.key));
  const result = Object.fromEntries(Object.entries(raw ?? {}).filter(([k, v]) => allowed.has(k) && typeof v === 'string' && v.trim()).map(([k, v]) => [k, String(v).slice(0, 8000)]));
  if (!Object.keys(result).length) throw new HttpError(502, 'The AI returned no translations. Please try again.');
  await auth.charge(); // only after translations came back
  return json({ result, creditsUsed: AI_COST.translateBatch });
});
