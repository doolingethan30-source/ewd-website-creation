import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { cache } from 'react';
import type { Site } from '@/core/types';
import { supabaseConfigured } from './supabase';

/** Public lookup of a published snapshot by slug or (when it contains a dot) custom domain. */
export const getPublished = cache(async (slugOrDomain: string): Promise<Site | null | undefined> => {
  if (!supabaseConfigured()) return undefined; // demo mode: the client loads from local storage
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
  const key = decodeURIComponent(slugOrDomain).toLowerCase();
  const q = sb.from('published_sites').select('document');
  const { data } = key.includes('.') ? await q.or(`custom_domain.eq.${key},custom_domain.eq.${key.replace(/^www\./, '')},custom_domain.eq.www.${key.replace(/^www\./, '')}`).limit(1).maybeSingle() : await q.eq('slug', key).maybeSingle();
  return (data?.document as Site) ?? null;
});
