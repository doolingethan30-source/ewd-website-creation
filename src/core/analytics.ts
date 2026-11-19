/** Privacy-friendly site analytics: no cookies, no raw IPs — page path, a daily-rotating visitor hash, traffic source and device type. */
import type { AnalyticsSummary } from './types';

export interface ViewRow { path: string; visitor: string; at: string; source?: string | null; device?: string | null }

const SOURCES: [RegExp, string][] = [
  [/(^|\.)google\./, 'Google'], [/(^|\.)bing\.com$/, 'Bing'], [/duckduckgo\.com$/, 'DuckDuckGo'], [/(^|\.)yahoo\./, 'Yahoo'],
  [/(^|\.)(facebook|fb)\.com$|^l\.facebook\.com$|^m\.facebook\.com$/, 'Facebook'], [/instagram\.com$/, 'Instagram'],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, 'WhatsApp'], [/(^|\.)linkedin\.com$|lnkd\.in$/, 'LinkedIn'], [/(^|\.)(t\.co|twitter\.com|x\.com)$/, 'X (Twitter)'],
  [/tiktok\.com$/, 'TikTok'], [/youtube\.com$|youtu\.be$/, 'YouTube'], [/pinterest\./, 'Pinterest'], [/chatgpt\.com$|openai\.com$|perplexity\.ai$|claude\.ai$/, 'AI assistants'],
];

/** Where a visit came from: UTM source wins, then the referrer host, else Direct. */
export function classifySource(referrer: string | null | undefined, utmSource: string | null | undefined, ownHost?: string): string {
  const utm = (utmSource ?? '').trim().toLowerCase().replace(/[^a-z0-9._ -]/g, '').slice(0, 40);
  if (utm) { const hit = SOURCES.find(([, n]) => n.toLowerCase().startsWith(utm)); return hit ? hit[1] : utm[0].toUpperCase() + utm.slice(1); }
  if (!referrer) return 'Direct';
  let host = '';
  try { host = new URL(referrer).hostname.replace(/^www\./, '').toLowerCase(); } catch { return 'Direct'; }
  if (!host || (ownHost && host === ownHost.replace(/^www\./, ''))) return 'Direct';
  return SOURCES.find(([re]) => re.test(host))?.[1] ?? host.slice(0, 60);
}

export function deviceFromUA(ua: string | null | undefined): 'mobile' | 'tablet' | 'desktop' {
  const u = (ua ?? '').toLowerCase();
  if (/ipad|tablet|(android(?!.*mobile))/.test(u)) return 'tablet';
  if (/mobi|iphone|android|phone/.test(u)) return 'mobile';
  return 'desktop';
}

const rank = (m: Record<string, number>, n = 8) => Object.entries(m).map(([name, visits]) => ({ name, visits })).sort((a, b) => b.visits - a.visits).slice(0, n);

export function summarize(rows: ViewRow[], submissions: number, days = 30, now = Date.now()): AnalyticsSummary {
  const since = new Date(now - days * 864e5).toISOString();
  const list = rows.filter((r) => r.at >= since);
  const series = Array.from({ length: days }, (_, i) => {
    const date = new Date(now - (days - 1 - i) * 864e5).toISOString().slice(0, 10);
    const day = list.filter((v) => v.at.startsWith(date));
    return { date, views: day.length, visitors: new Set(day.map((v) => v.visitor)).size };
  });
  const pages: Record<string, number> = {}; const sources: Record<string, number> = {}; const devices: Record<string, number> = {};
  for (const v of list) {
    pages[v.path] = (pages[v.path] ?? 0) + 1;
    if (v.source) sources[v.source] = (sources[v.source] ?? 0) + 1;
    if (v.device) devices[v.device] = (devices[v.device] ?? 0) + 1;
  }
  const visitors = new Set(list.map((v) => v.visitor)).size;
  return {
    views: list.length, visitors, submissions,
    series: series.map(({ date, views }) => ({ date, views })),
    daily: series,
    topPages: rank(pages, 5).map((p) => ({ path: p.name, views: p.visits })),
    sources: rank(sources),
    devices: rank(devices, 3),
    pagesPerVisitor: visitors ? Math.round((list.length / visitors) * 10) / 10 : 0,
  };
}

export interface Insight { tone: 'good' | 'watch' | 'idea'; text: string }

/** Plain-language observations computed from the real numbers (no guessing). */
export function insights(a: AnalyticsSummary, biz: { revenue30: number; revenuePrev30: number; orders30: number; bookings30: number; contacts30: number; fmt: (n: number) => string }): Insight[] {
  const out: Insight[] = [];
  const s = a.series;
  const last7 = s.slice(-7).reduce((n, d) => n + d.views, 0), prev7 = s.slice(-14, -7).reduce((n, d) => n + d.views, 0);
  if (prev7 > 20) {
    const ch = Math.round(((last7 - prev7) / prev7) * 100);
    if (ch >= 15) out.push({ tone: 'good', text: `Traffic is up ${ch}% this week (${last7} views vs ${prev7}).` });
    else if (ch <= -15) out.push({ tone: 'watch', text: `Traffic is down ${Math.abs(ch)}% this week (${last7} views vs ${prev7}). Share a post or run a campaign to bring people back.` });
  }
  if (biz.revenuePrev30 > 0) {
    const ch = Math.round(((biz.revenue30 - biz.revenuePrev30) / biz.revenuePrev30) * 100);
    out.push({ tone: ch >= 0 ? 'good' : 'watch', text: `Revenue is ${ch >= 0 ? 'up' : 'down'} ${Math.abs(ch)}% on the previous 30 days (${biz.fmt(biz.revenue30)}).` });
  }
  if (a.visitors >= 30 && biz.orders30 + biz.bookings30 > 0) {
    const rate = ((biz.orders30 + biz.bookings30) / a.visitors) * 100;
    out.push({ tone: rate >= 2 ? 'good' : 'idea', text: `${rate.toFixed(1)}% of visitors ordered or booked. ${rate >= 2 ? 'That’s healthy for a small business site.' : 'A clear offer above the fold or a pop-up discount can lift this.'}` });
  }
  const top = a.sources?.[0];
  if (top && a.sources!.reduce((n, x) => n + x.visits, 0) >= 20) out.push({ tone: 'idea', text: `${top.name} brings the most visitors (${top.visits}). ${top.name === 'Direct' ? 'Most people type your address or follow shared links — keep sharing on WhatsApp.' : 'Put more effort where it’s already working.'}` });
  const mob = a.devices?.find((d) => d.name === 'mobile'), all = a.devices?.reduce((n, d) => n + d.visits, 0) ?? 0;
  if (mob && all >= 20) out.push({ tone: 'idea', text: `${Math.round((mob.visits / all) * 100)}% of visits are on phones — preview your site in mobile view after every change.` });
  const tp = a.topPages[0];
  if (tp && a.views >= 30 && tp.path !== '/') out.push({ tone: 'idea', text: `“${tp.path}” is your most-visited page after your home page — make sure it has a clear call to action.` });
  if (!out.length) out.push({ tone: 'idea', text: a.views ? 'Not enough data for trends yet — insights appear as visits grow.' : 'Publish and share your site to start collecting insights.' });
  return out.slice(0, 5);
}
