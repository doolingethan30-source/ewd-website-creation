import 'server-only';
import type { Site } from '@/core/types';
import { HttpError } from './http';
import type { SupabaseClient } from '@supabase/supabase-js';

export function rowToSite(row: any, domain?: any): Site {
  const d = Array.isArray(domain) ? domain[0] : domain;
  return {
    ...(row.document as Site), id: row.id, ownerId: row.owner_id, name: row.name, slug: row.slug, status: row.status,
    publishedAt: row.published_at ?? undefined, createdAt: row.created_at, updatedAt: row.updated_at,
    customDomain: d ? { domain: d.domain, status: d.status, verificationToken: d.verification_token, sslStatus: d.ssl_status, checkedAt: d.checked_at ?? undefined, purchased: !!d.purchased } : undefined,
  };
}

/** Loads a site through the user's RLS-bound client — proves ownership. */
export async function loadOwnedSite(sb: SupabaseClient, siteId: string) {
  const { data, error } = await sb.from('sites').select('*, domain:domains(*)').eq('id', siteId).maybeSingle();
  if (error) throw new HttpError(500, error.message);
  if (!data) throw new HttpError(404, 'Site not found.');
  return rowToSite(data, (data as any).domain);
}

/** Write the live snapshot of a site for the given plan tier (premium sites get the account's plan, others Free). */
export async function writePublished(site: Site, ownerId: string, tier: import('@/core/types').PlanId, now = new Date().toISOString(), label = 'Published') {
  const [{ publishSnapshot }, { splitPublic }, { serviceClient }] = await Promise.all([import('@/core/publish'), import('@/core/biz/defaults'), import('./supabase')]);
  const admin = serviceClient();
  const snapshot = publishSnapshot(site, tier, now);
  const active = site.customDomain?.status === 'active' ? site.customDomain.domain : null;
  const { pub, priv } = splitPublic(snapshot);
  const { error } = await admin.from('published_sites').upsert({ site_id: site.id, owner_id: ownerId, slug: site.slug, custom_domain: active, document: pub, private_document: priv, published_at: now });
  if (error) throw new Error(error.message);
  await admin.from('sites').update({ status: 'published', published_at: now }).eq('id', site.id);
  await admin.from('site_versions').insert({ id: 'ver' + crypto.randomUUID().replace(/-/g, '').slice(0, 12), site_id: site.id, owner_id: ownerId, label, kind: 'publish', snapshot });
  return snapshot;
}

/** Re-apply the Free tier to what is live now (no draft changes go live): EWD banner on, paid features off. */
export async function downgradeLive(siteId: string) {
  const [{ publishSnapshot }, { splitPublic, mergePrivate }, { serviceClient }] = await Promise.all([import('@/core/publish'), import('@/core/biz/defaults'), import('./supabase')]);
  const admin = serviceClient();
  const { data } = await admin.from('published_sites').select('document, private_document, published_at').eq('site_id', siteId).maybeSingle();
  if (!data?.document) return;
  const live = data.private_document ? mergePrivate(data.document as Site, data.private_document as any) : (data.document as Site);
  const { pub, priv } = splitPublic(publishSnapshot(live, 'free', data.published_at ?? undefined));
  await admin.from('published_sites').update({ document: pub, private_document: priv }).eq('site_id', siteId);
}
