import { NextResponse } from 'next/server';
import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(public status: number, message: string, public code?: string) { super(message); }
}

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

/** Wrap a route handler with consistent error handling. */
export function handler<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try {
      return await fn(...args);
    } catch (e: any) {
      if (e instanceof HttpError) return json({ error: e.message, code: e.code }, e.status);
      if (e instanceof ZodError) return json({ error: 'Invalid request', issues: e.issues.slice(0, 5) }, 400);
      if (e instanceof SyntaxError) return json({ error: 'Invalid request: the body must be valid JSON.' }, 400);
      const msg = String(e?.message ?? e);
      if (/limit reached/i.test(msg)) return json({ error: msg.replace(/^.*?:\s*/, '') }, 402);
      console.error('[api]', e);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  };
}

const buckets = new Map<string, { n: number; reset: number }>();
/** Simple in-memory rate limiter (per instance). Use Upstash/Redis for multi-region production. */
export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) { buckets.set(key, { n: 1, reset: now + windowMs }); return; }
  if (++b.n > max) throw new HttpError(429, 'Too many requests — please slow down.');
}

export const clientIp = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() || req.headers.get('x-real-ip') || '0.0.0.0';

/**
 * Rate limit shared by every server instance (Supabase `rate_hit`, migration 0017), with the per-instance
 * limiter as a quick first check. If the database function isn't there yet, the per-instance limit still applies.
 */
export async function rateLimitShared(key: string, max: number, windowMs: number) {
  rateLimit(key, max, windowMs);
  try {
    const { serviceClient } = await import('./supabase');
    const { data, error } = await serviceClient().rpc('rate_hit', { p_key: key.slice(0, 200), p_max: max, p_window_s: Math.ceil(windowMs / 1000) });
    if (!error && data === false) throw new HttpError(429, 'Too many requests — please slow down.');
  } catch (e) {
    if (e instanceof HttpError && e.status === 429) throw e;
  }
}
