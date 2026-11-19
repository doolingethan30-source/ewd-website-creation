import 'server-only';
import type { Site } from '@/core/types';
import { HttpError } from './http';
import type { SupabaseClient } from '@supabase/supabase-js';

export function rowToSite(row: any, domain?: any): Site {
  const d = Array.isArray(domain) ? domain[0] : domain;
  return {
    ...(row.document as Site), id: row.id, ownerId: row.owner_id, name: row.name, slug: row.slug, status: row.status,
    publishedAt: row.published_at ?? undefined, createdAt: row.created_at, updatedAt: row.updated_at,
    customDomain: d ? { domain: d.domain, status: d.status, verificationToken: d.verification_token, sslStatus: d.ssl_status, checkedAt: d.checked_at ?? undefined } : undefined,
  };
}

/** Loads a site through the user's RLS-bound client — proves ownership. */
export async function loadOwnedSite(sb: SupabaseClient, siteId: string) {
  const { data, error } = await sb.from('sites').select('*, domain:domains(*)').eq('id', siteId).maybeSingle();
  if (error) throw new HttpError(500, error.message);
  if (!data) throw new HttpError(404, 'Site not found.');
  return rowToSite(data, (data as any).domain);
}
