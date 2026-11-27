/** Live visitor count: who may see it, and how "live" is defined. */
export const LIVE_ADMIN_EMAIL = 'ewdmarketingteam@gmail.com';
/** A visitor counts as live if their tab pinged within this window. */
export const LIVE_WINDOW_MS = 60_000;
/** How often an open tab pings. */
export const LIVE_PING_MS = 25_000;

export const canSeeLive = (email?: string | null, allowed: string = LIVE_ADMIN_EMAIL) =>
  !!email && email.trim().toLowerCase() === allowed.trim().toLowerCase();

/** Top pages by live visitors. */
export function topPages(rows: { path: string }[], limit = 3) {
  const m = new Map<string, number>();
  for (const r of rows) m.set(r.path, (m.get(r.path) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([path, n]) => ({ path, n }));
}
