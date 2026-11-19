/** Portable site backups: a JSON file with the full design, pages, content and settings. */
import { uid } from './blocks';
import type { Site } from './types';

export const BACKUP_FORMAT = 'ewd-site-backup';

export function backupJson(site: Site): string {
  return JSON.stringify({ format: BACKUP_FORMAT, version: 1, exportedAt: new Date().toISOString(), site }, null, 2);
}

/** Validate a backup file and turn it into a fresh draft site (new id, never published, no domain). */
export function siteFromBackup(text: string, ownerId: string): Site {
  let raw: any;
  try { raw = JSON.parse(text); } catch { throw new Error('That file isn’t a valid EWD backup (not JSON).'); }
  if (raw?.format !== BACKUP_FORMAT || !raw.site) throw new Error('That file isn’t an EWD site backup.');
  const s = raw.site as Site;
  if (typeof s.name !== 'string' || !Array.isArray(s.pages) || !s.pages.length || !s.theme || !s.collections) throw new Error('The backup is incomplete or damaged.');
  if (!s.pages.every((p) => typeof p.id === 'string' && typeof p.path === 'string' && Array.isArray(p.blocks))) throw new Error('The backup has invalid pages.');
  if (text.length > 15_000_000) throw new Error('Backup is too large to restore (15 MB max).');
  const now = new Date().toISOString();
  return {
    ...s, id: uid('site'), ownerId, name: `${s.name} (restored)`, slug: s.slug, status: 'draft',
    publishedAt: undefined, publishedVersionId: undefined, customDomain: undefined, createdAt: now, updatedAt: now,
    settings: { ...s.settings, templateDraftOf: undefined },
  };
}
