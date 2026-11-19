import 'server-only';

/**
 * Real photography for AI-generated sites via the Pexels API (free, hotlinking allowed).
 * Set PEXELS_API_KEY to enable. Without it, "photo:" tokens fall back to on-brand illustrations.
 */
export const photosConfigured = () => !!process.env.PEXELS_API_KEY;

type Photo = { url: string; alt: string; credit: string };
const cache = new Map<string, Photo[]>();

async function search(query: string, used: Set<string>): Promise<Photo | null> {
  const key = query.toLowerCase().trim();
  if (!cache.has(key)) {
    try {
      const res = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(key)}&per_page=8&orientation=landscape`, { headers: { Authorization: process.env.PEXELS_API_KEY! }, signal: AbortSignal.timeout(6000) });
      const data: any = res.ok ? await res.json() : null;
      cache.set(key, (data?.photos ?? []).map((p: any) => ({ url: String(p.src.large2x || p.src.large), alt: p.alt || query, credit: `Photo by ${p.photographer} on Pexels` })));
    } catch { cache.set(key, []); }
  }
  const list = cache.get(key) ?? [];
  return list.find((p) => !used.has(p.url)) ?? list[0] ?? null;
}

/** Replace "photo:<query>" tokens with real photo URLs (unique within the page). */
export async function resolvePhotos<T>(blocks: T): Promise<T> {
  if (!photosConfigured()) return blocks;
  const used = new Set<string>();
  const walk = async (v: any): Promise<any> => {
    if (typeof v === 'string' && v.startsWith('photo:')) { const hit = await search(v.slice(6).slice(0, 80), used); if (hit) { used.add(hit.url); return hit.url; } return v; }
    if (Array.isArray(v)) { const out = []; for (const x of v) out.push(await walk(x)); return out; }
    if (v && typeof v === 'object') { const out: any = {}; for (const [k, x] of Object.entries(v)) out[k] = await walk(x); return out; }
    return v;
  };
  return walk(blocks);
}
