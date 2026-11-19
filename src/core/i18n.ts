/**
 * Multilingual sites. Translations are stored per language as key → text, so the design is
 * shared across languages and only words change. Keys:
 *   b:{blockId}:{prop.path}   text inside a section
 *   p:{pageId}:title | seoTitle | seoDescription
 *   post:{postId}:title | excerpt | content
 */
import { biz } from './biz/defaults';
import type { Block, Page, Site } from './types';

export const LANGUAGES: { code: string; name: string; native: string }[] = [
  { code: 'en', name: 'English', native: 'English' }, { code: 'af', name: 'Afrikaans', native: 'Afrikaans' },
  { code: 'zu', name: 'isiZulu', native: 'isiZulu' }, { code: 'xh', name: 'isiXhosa', native: 'isiXhosa' },
  { code: 'st', name: 'Sesotho', native: 'Sesotho' }, { code: 'tn', name: 'Setswana', native: 'Setswana' },
  { code: 'fr', name: 'French', native: 'Français' }, { code: 'pt', name: 'Portuguese', native: 'Português' },
  { code: 'es', name: 'Spanish', native: 'Español' }, { code: 'de', name: 'German', native: 'Deutsch' },
  { code: 'nl', name: 'Dutch', native: 'Nederlands' }, { code: 'it', name: 'Italian', native: 'Italiano' },
  { code: 'sw', name: 'Swahili', native: 'Kiswahili' }, { code: 'ar', name: 'Arabic', native: 'العربية' },
  { code: 'zh', name: 'Chinese (Simplified)', native: '中文' }, { code: 'hi', name: 'Hindi', native: 'हिन्दी' },
  { code: 'ja', name: 'Japanese', native: '日本語' }, { code: 'ko', name: 'Korean', native: '한국어' },
];
export const langName = (code: string) => LANGUAGES.find((l) => l.code === code)?.name ?? code.toUpperCase();
export const langNative = (code: string) => LANGUAGES.find((l) => l.code === code)?.native ?? code.toUpperCase();
export const defaultLang = (site: Site) => (site.settings.language || 'en').slice(0, 2).toLowerCase();

/** Props that never hold human-readable text. */
const SKIP = /(^id$|image|img|src|url|href|link|video|icon|color|colour|bg|logo|avatar|photo|cover|layout|variant|style|embed|code|html|css|js|anchor|category|slug|email|phone|map|target|serviceId|collection|eventId|size|align|font)/i;

export interface TextEntry { key: string; source: string; label: string; group: string; long: boolean }

function walk(value: any, path: string, out: { path: string; text: string }[]) {
  if (typeof value === 'string') {
    const t = value.trim();
    if (t && /\p{L}/u.test(t) && !/^(https?:|\/|#|data:|mailto:|tel:)/.test(t) && t.length < 5000) out.push({ path, text: value });
    return;
  }
  if (Array.isArray(value)) { value.forEach((v, i) => walk(v, path ? `${path}.${i}` : String(i), out)); return; }
  if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { if (!SKIP.test(k)) walk(v, path ? `${path}.${k}` : k, out); }
}

export function blockTexts(b: Block): { path: string; text: string }[] {
  if (b.type === 'custom') return [];
  const out: { path: string; text: string }[] = [];
  walk(b.props, '', out);
  return out;
}

/** Every translatable string on the site, grouped by page. */
export function textEntries(site: Site): TextEntry[] {
  const out: TextEntry[] = [];
  for (const p of site.pages) {
    const group = p.title || p.path;
    out.push({ key: `p:${p.id}:title`, source: p.title, label: 'Page name', group, long: false });
    if (p.seo.title) out.push({ key: `p:${p.id}:seoTitle`, source: p.seo.title, label: 'SEO title', group, long: false });
    if (p.seo.description) out.push({ key: `p:${p.id}:seoDescription`, source: p.seo.description, label: 'SEO description', group, long: true });
    for (const b of p.blocks) for (const t of blockTexts(b)) out.push({ key: `b:${b.id}:${t.path}`, source: t.text, label: `${b.type} · ${t.path.replace(/\.(\d+)\./g, ' $1 ').replace(/\./g, ' ')}`, group, long: t.text.length > 90 });
  }
  for (const post of site.collections.posts) {
    const group = `Blog · ${post.title}`;
    out.push({ key: `post:${post.id}:title`, source: post.title, label: 'Post title', group, long: false });
    if (post.excerpt) out.push({ key: `post:${post.id}:excerpt`, source: post.excerpt, label: 'Excerpt', group, long: true });
    if (post.content) out.push({ key: `post:${post.id}:content`, source: post.content, label: 'Content', group, long: true });
  }
  return out;
}

export function translationProgress(site: Site, lang: string) {
  const all = textEntries(site);
  const t = biz(site).i18n.translations[lang] ?? {};
  const done = all.filter((e) => t[e.key]?.trim()).length;
  return { done, total: all.length, pct: all.length ? Math.round((done / all.length) * 100) : 100 };
}

function setDeep(obj: any, path: string, value: string) {
  const keys = path.split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) { if (cur[keys[i]] == null) return; cur = cur[keys[i]]; }
  if (typeof cur[keys[keys.length - 1]] === 'string') cur[keys[keys.length - 1]] = value;
}

/** A copy of the site in another language. Missing translations fall back to the original text. */
export function translateSite(site: Site, lang: string): Site {
  const t = biz(site).i18n.translations[lang];
  if (!t || lang === defaultLang(site)) return site;
  const s: Site = structuredClone(site);
  for (const p of s.pages) {
    if (t[`p:${p.id}:title`]) p.title = t[`p:${p.id}:title`];
    if (t[`p:${p.id}:seoTitle`]) p.seo.title = t[`p:${p.id}:seoTitle`];
    if (t[`p:${p.id}:seoDescription`]) p.seo.description = t[`p:${p.id}:seoDescription`];
    for (const b of p.blocks) {
      const prefix = `b:${b.id}:`;
      for (const [k, v] of Object.entries(t)) if (k.startsWith(prefix) && v.trim()) setDeep(b.props, k.slice(prefix.length), v);
    }
  }
  for (const post of s.collections.posts) {
    for (const f of ['title', 'excerpt', 'content'] as const) { const v = t[`post:${post.id}:${f}`]; if (v?.trim()) post[f] = v; }
  }
  return s;
}

/** Split "/fr/about" into { lang: 'fr', path: '/about' } when the site offers French. */
export function splitLang(site: Site, path: string): { lang: string | null; path: string } {
  const langs = biz(site).i18n.languages;
  const m = /^\/([a-z]{2})(?=\/|$|\?)(.*)$/.exec(path);
  if (m && langs.includes(m[1]) && m[1] !== defaultLang(site)) return { lang: m[1], path: m[2] || '/' };
  return { lang: null, path };
}

export const langPath = (lang: string | null, path: string) => (lang ? `/${lang}${path === '/' ? '' : path}` : path);

/** Page → URL in every language, for hreflang alternates and sitemaps. */
export function alternates(site: Site, page: Page): { lang: string; path: string }[] {
  const langs = biz(site).i18n.languages.filter((l) => l !== defaultLang(site));
  return [{ lang: defaultLang(site), path: page.path }, ...langs.map((l) => ({ lang: l, path: langPath(l, page.path) }))];
}
