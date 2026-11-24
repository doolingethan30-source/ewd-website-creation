import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { HttpError } from './http';

export const supabaseConfigured = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/** Supabase client bound to the signed-in user's cookies (RLS applies). */
export async function userClient(): Promise<SupabaseClient> {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => { try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* called from a Server Component */ } },
    },
  });
}

let admin: SupabaseClient | null = null;
/** Service-role client — bypasses RLS. Server only; never expose. */
export function serviceClient(): SupabaseClient {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) throw new HttpError(503, 'Server is missing SUPABASE_SERVICE_ROLE_KEY.');
  if (!admin) admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  return admin;
}

export async function requireUser() {
  if (!supabaseConfigured()) throw new HttpError(503, 'Supabase is not configured.');
  const sb = await userClient();
  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) throw new HttpError(401, 'Please sign in to continue.');
  return { user: data.user, sb };
}

export async function getProfile(userId: string) {
  const { data } = await serviceClient().from('profiles').select('*').eq('id', userId).single();
  if (!data) throw new HttpError(404, 'Profile not found.');
  return data as { id: string; email: string; full_name?: string; plan: 'free' | 'starter' | 'pro' | 'business'; stripe_customer_id: string | null; ai_credits_used: number; created_at: string; premium_sites: string[] | null; welcome_claimed_at: string | null; welcome_used_at: string | null; billing_provider: string | null };
}

/** Like requireUser, but guests (anonymous sessions) are asked to create a free account. */
export async function requireAccount(action = 'do this') {
  const r = await requireUser();
  if (r.user.is_anonymous) throw new HttpError(403, `Create a free account to ${action}. Your project is saved and comes with you.`, 'signup');
  return r;
}
