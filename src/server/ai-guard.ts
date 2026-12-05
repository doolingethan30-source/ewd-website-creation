import 'server-only';
import { claudeConfigured, CLAUDE_MODEL } from './claude';
import { HttpError, clientIp, rateLimit, rateLimitShared } from './http';
import { requireUser, serviceClient, supabaseConfigured } from './supabase';

/**
 * Authorise an AI request and charge credits atomically.
 * Without Supabase (local demo), Claude can still be used in development or
 * when ALLOW_DEMO_AI=1 — the browser falls back to the built-in engine otherwise.
 */
export async function authorizeAI(req: Request, cost: number, action: string) {
  const a = await authorizeAIDeferred(req, cost, action);
  await a.charge();
  return { userId: a.userId };
}

/**
 * Same checks, but credits are only taken when `charge()` is called — after the AI work succeeded —
 * so a failed generation never costs the customer anything. Balance is checked up front.
 */
export async function authorizeAIDeferred(req: Request, cost: number, action: string) {
  if (!claudeConfigured()) throw new HttpError(503, 'AI is not configured.');
  if (!supabaseConfigured()) {
    if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_AI !== '1') throw new HttpError(503, 'Demo AI disabled in production.');
    rateLimit('demo-ai:' + clientIp(req), 20, 60 * 60_000);
    return { userId: null as string | null, charge: async () => {} };
  }
  const { user } = await requireUser();
  await rateLimitShared('ai:' + user.id, 30, 60_000);
  // Guest sessions are free to create, so a whole website generation is also capped per network per day.
  if (user.is_anonymous && action === 'generate_site') await rateLimitShared('ai-guest-gen:' + clientIp(req), 6, 864e5);
  const admin = serviceClient();
  const [{ data: prof }, { data: plan }] = await Promise.all([
    admin.from('profiles').select('ai_credits_used, ai_credits_period_start').eq('id', user.id).maybeSingle(),
    admin.rpc('effective_plan', { p_user: user.id }),
  ]);
  if (prof && plan) {
    const { data: lim } = await admin.from('plan_limits').select('ai_credits').eq('plan', plan).maybeSingle();
    const fresh = new Date(prof.ai_credits_period_start).getTime() < Date.now() - 30 * 864e5;
    const used = fresh ? 0 : prof.ai_credits_used;
    if (lim && used + cost > lim.ai_credits) throw new HttpError(402, `AI credit limit reached (${lim.ai_credits} per month). ${user.is_anonymous ? 'Create a free account for more.' : 'Upgrade your plan for more.'}`);
  }
  return {
    userId: user.id as string | null,
    charge: async () => {
      const { error } = await admin.rpc('charge_ai_credits', { p_user: user.id, p_cost: cost, p_action: action, p_model: CLAUDE_MODEL });
      if (error) throw new HttpError(/limit/i.test(error.message) ? 402 : 500, error.message);
    },
  };
}
