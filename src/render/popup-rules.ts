/** Pop-up targeting and frequency rules (pure, testable). */
import type { Popup } from '@/core/biz/types';

const seenKey = (siteId: string, id: string) => `ewd:pop:${siteId}:${id}`;

export function popupEligible(p: Popup, siteId: string, path: string, mobile: boolean, storage: Pick<Storage, 'getItem'> | null): boolean {
  if (!p.active) return false;
  if (p.pages.length && !p.pages.includes(path)) return false;
  if (p.devices === 'desktop' && mobile) return false;
  if (p.devices === 'mobile' && !mobile) return false;
  if (p.frequency === 'always' || !storage) return true;
  let v: string | null = null;
  try { v = storage.getItem(seenKey(siteId, p.id)); } catch { return true; }
  if (!v) return true;
  if (p.frequency === 'once') return false;
  if (p.frequency === 'session') return v !== 'session:' + sessionId();
  if (p.frequency === 'days') return Date.now() - Number(v.split(':')[1] || 0) > Math.max(1, p.frequencyDays) * 864e5;
  return true;
}

function sessionId() {
  try { let s = sessionStorage.getItem('ewd:sid'); if (!s) { s = Math.random().toString(36).slice(2); sessionStorage.setItem('ewd:sid', s); } return s; } catch { return 'x'; }
}

export function markSeen(siteId: string, p: Popup) {
  try { localStorage.setItem(seenKey(siteId, p.id), p.frequency === 'session' ? 'session:' + sessionId() : `t:${Date.now()}`); } catch { /* private mode */ }
}

