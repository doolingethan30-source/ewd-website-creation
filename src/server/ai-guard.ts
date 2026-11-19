import 'server-only';
import { claudeConfigured, CLAUDE_MODEL } from './claude';
import { HttpError, clientIp, rateLimit } from './http';
import { requireUser, serviceClient, supabaseConfigured } from './supabase';

/**
 * Authorise an AI request and charge credits atomically.
 * Without Supabase (local demo), Claude can still be used in development or
 * when ALLOW_DEMO_AI=1 — the browser falls back to the built-in engine otherwise.
 */
export async function authorizeAI(req: Request, cost: number, action: string) {
  if (!claudeConfigured()) throw new HttpError(503, 'AI is not configured.');
  if (!supabaseConfigured()) {
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_AI !== '1') throw new HttpError(503, 'Demo AI disabled in production.');
    rateLimit('demo-ai:' + clientIp(req), 20, 60 * 60_000);
    return { userId: null as string | null };
  }
  const { user } = await requireUser();
  rateLimit('ai:' + user.id, 30, 60_000);
  const { error } = await serviceClient().rpc('charge_ai_credits', { p_user: user.id, p_cost: cost, p_action: action, p_model: CLAUDE_MODEL });
  if (error) throw new HttpError(/limit/i.test(error.message) ? 402 : 500, error.message);
  return { userId: user.id };
}
