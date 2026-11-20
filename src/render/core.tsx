'use client';
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { Block, Page, Product, Site } from '@/core/types';
import { langPath, splitLang } from '@/core/i18n';

export interface RenderCtx {
  site: Site;
  page: Page;
  editable: boolean;
  currentPath: string;
  onEditText?: (blockId: string, path: string, value: string) => void;
  onPickImage?: (blockId: string, path: string) => void;
  onNavigate?: (path: string) => void;
  onSubmitForm?: (form: string, data: Record<string, string>) => Promise<void>;
  /** Visitor business actions (checkout, bookings, RSVP, members). Undefined = not live (editor/template preview). */
  onSiteAction?: (action: string, payload: any) => Promise<any>;
  /** Legacy hook kept for compatibility (template previews). */
  onCheckout?: (items: { product: Product; qty: number }[]) => Promise<string | void>;
  showBranding?: boolean;
  thumbnail?: boolean;
  /** Tokens arriving from email links (?order= / ?booking= / ?cart=). */
  linkTokens?: { order?: string; booking?: string; cart?: string };
  /** Current non-default language ("fr"), set by the renderer from the URL. */
  lang?: string | null;
}

export const Ctx = createContext<RenderCtx | null>(null);
export const BlockCtx = createContext<Block | null>(null);
export const useR = () => useContext(Ctx)!;
export const useB = () => useContext(BlockCtx)!;

export interface MemberState { token: string | null; name?: string; email?: string; progress: Record<string, string>; login: (token: string) => Promise<void>; logout: () => void; setProgress: (p: Record<string, string>) => void }
export const MemberCtx = createContext<MemberState>({ token: null, progress: {}, login: async () => {}, logout: () => {}, setProgress: () => {} });
export const useMember = () => useContext(MemberCtx);

export interface CartLineUI { product: Product; variantId?: string; qty: number; modifiers?: string[] }
export const CartCtx = createContext<{ add: (p: Product, variantId?: string, modifiers?: string[]) => void; open: () => void } | null>(null);

/** Unit price of a cart line including add-ons (display only — the server re-prices everything). */
export function lineUnit(l: CartLineUI) {
  const base = l.variantId ? l.product.variants?.find((v) => v.id === l.variantId)?.price ?? l.product.price : l.product.price;
  const extra = (l.product.modifiers ?? []).flatMap((g) => g.options).filter((o) => l.modifiers?.includes(o.id)).reduce((n, o) => n + o.price, 0);
  return base + extra;
}
export const lineLabel = (l: CartLineUI) => (l.product.modifiers ?? []).flatMap((g) => g.options).filter((o) => l.modifiers?.includes(o.id)).map((o) => o.name).join(', ');

/** Live notice used when an interactive widget is rendered in the editor or a template preview. */
export const NOT_LIVE = 'This works on your published site. Publish to try it live.';

export function getPath(obj: any, path: string): any {
  return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj);
}

export function setPath<T>(obj: T, path: string, value: any): T {
  const keys = path.split('.');
  const clone: any = Array.isArray(obj) ? [...(obj as any)] : { ...(obj as any) };
  let cur = clone;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    cur[k] = Array.isArray(cur[k]) ? [...cur[k]] : { ...cur[k] };
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = value;
  return clone;
}

export { findPage } from '@/core/pages';

export function videoEmbed(url: string, bg = false) {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0${bg ? `&mute=1&loop=1&controls=0&playlist=${yt[1]}&playsinline=1` : ''}`;
  const vm = url.match(/vimeo\.com\/(\d+)/);
  if (vm) return `https://player.vimeo.com/video/${vm[1]}?autoplay=1${bg ? '&muted=1&loop=1&background=1' : ''}`;
  return null;
}

// ---------- primitives ----------

/** Inline-editable text bound to a prop path on the current block. */
/**
 * The text the person actually typed. `innerText` applies CSS text-transform (an uppercase heading would be
 * saved in capitals), so read the raw text and keep the line breaks contentEditable inserts.
 */
function typedText(el: HTMLElement): string {
  const out: string[] = [];
  const walk = (n: Node, first: boolean) => {
    if (n.nodeType === 3) { out.push(n.nodeValue ?? ''); return; }
    if (n.nodeName === 'BR') { out.push('\n'); return; }
    const block = n !== el && /^(DIV|P|LI)$/.test(n.nodeName);
    if (block && !first) out.push('\n');
    n.childNodes.forEach((c, i) => walk(c, i === 0));
  };
  walk(el, true);
  return out.join('').replace(/\n$/, '');
}

export function T({ k, as: Tag = 'span', className, placeholder, multiline, style }: { k: string; as?: any; className?: string; placeholder?: string; multiline?: boolean; style?: CSSProperties }) {
  const { editable, onEditText } = useR();
  const block = useB();
  const value = getPath(block.props, k) ?? '';
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (ref.current && document.activeElement !== ref.current && typedText(ref.current) !== value) ref.current.innerText = value;
  }, [value]);
  const st = multiline ? { whiteSpace: 'pre-line' as const, ...style } : style;
  if (!editable) {
    if (!value) return null;
    return <Tag className={className} style={st}>{value}</Tag>;
  }
  return (
    <Tag
      ref={ref} className={className} data-edit={k} data-placeholder={placeholder ?? 'Type here…'}
      contentEditable suppressContentEditableWarning spellCheck style={st}
      onKeyDown={(e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !multiline) { e.preventDefault(); (e.target as HTMLElement).blur(); }
        if (e.key === 'Escape') (e.target as HTMLElement).blur();
        e.stopPropagation();
      }}
      onPaste={(e: React.ClipboardEvent) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); }}
      onBlur={(e: React.FocusEvent<HTMLElement>) => { const v = typedText(e.currentTarget).replace(/\u00a0/g, ' ').trimEnd(); if (v !== value) onEditText?.(block.id, k, v); }}
    >
      {value}
    </Tag>
  );
}

/** Thumbnails are shown ~3× smaller than the real site, so request a much smaller photo (saves memory on phones). */
export function thumbSrc(src: string): string {
  if (!/^https:\/\/images\.(unsplash|pexels)\.com\//.test(src)) return src;
  return src.replace(/([?&])w=(\d+)/, (_, p, w) => `${p}w=${Math.min(+w, 640)}`).replace(/([?&])h=(\d+)/, (m, p, h) => {
    const w = +(src.match(/[?&]w=(\d+)/)?.[1] ?? 0); return w > 640 ? `${p}h=${Math.round((+h * 640) / w)}` : m;
  });
}

export function Img({ k, className, alt = '', style }: { k: string; className?: string; alt?: string; style?: CSSProperties }) {
  const { editable, onPickImage, thumbnail } = useR();
  const block = useB();
  const raw = getPath(block.props, k);
  const src = raw && thumbnail ? thumbSrc(raw) : raw;
  const [failed, setFailed] = useState<string | null>(null);
  if (!src) return editable ? <div data-img={k} onClick={() => onPickImage?.(block.id, k)} className={className} style={{ ...style, background: 'var(--c-surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 120, opacity: 0.7 }}>+ Add image</div> : null;
  // If a photo can't load (offline, removed), show a calm on-brand surface instead of a broken-image icon.
  if (failed === src) return <div role={alt ? 'img' : undefined} aria-label={alt || undefined} data-img={editable ? k : undefined} onClick={editable ? () => onPickImage?.(block.id, k) : undefined} className={className} style={{ ...style, background: 'linear-gradient(135deg, var(--c-surface), color-mix(in srgb, var(--c-accent) 16%, var(--c-surface)))', minHeight: 80, width: '100%', height: '100%' }} />;
  return <img src={src} alt={alt} className={className} style={style} loading="lazy" decoding="async" onError={() => setFailed(src)} data-img={editable ? k : undefined} onClick={editable ? () => onPickImage?.(block.id, k) : undefined} />;
}

/** Plain <img> for data-driven images (products, events, posts) — downsized automatically inside thumbnails. */
export function PImg({ src, ...rest }: React.ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  const { thumbnail } = useR();
  return <img src={thumbnail ? thumbSrc(src) : src} decoding="async" loading="lazy" {...rest} />;
}

export function A({ href, className, children, style, ...rest }: { href?: string; className?: string; children: ReactNode; style?: CSSProperties } & React.HTMLAttributes<HTMLAnchorElement>) {
  const { editable, onNavigate, thumbnail, lang } = useR();
  const internal = href?.startsWith('/') || href?.startsWith('#');
  if (lang && href?.startsWith('/') && !href.startsWith('//')) href = langPath(lang, href);
  if (thumbnail) return <span className={className} style={style}>{children}</span>;
  return (
    <a
      href={href || '#'} className={className} style={style}
      target={!internal && href ? '_blank' : undefined}
      rel={!internal && href ? 'noopener noreferrer' : undefined}
      onClick={(e) => {
        if (editable) { e.preventDefault(); return; }
        if (href?.startsWith('#')) { e.preventDefault(); document.getElementById(href.slice(1))?.scrollIntoView({ behavior: 'smooth' }); return; }
        if (internal && href && onNavigate) { e.preventDefault(); onNavigate(href); }
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

export function Btn({ label, href, variant = 'primary', k }: { label?: string; href?: string; variant?: 'primary' | 'secondary'; k: string }) {
  if (!label) return null;
  return <A href={href} className={`ewd-btn ewd-btn-${variant}`}><T k={k} /></A>;
}

export function Head({ eyebrow, title, subtitle }: { eyebrow?: boolean; title?: boolean; subtitle?: boolean }) {
  const b = useB();
  const { editable } = useR();
  const has = (k: string) => editable || !!b.props[k];
  if (!has('title') && !has('subtitle') && !has('eyebrow')) return null;
  return (
    <div className="ewd-head">
      {eyebrow && has('eyebrow') && <T k="eyebrow" className="ewd-eyebrow" as="div" placeholder="Eyebrow" />}
      {title && has('title') && <T k="title" as="h2" className="ewd-h2" placeholder="Section title" />}
      {subtitle && has('subtitle') && <T k="subtitle" as="p" className="ewd-lead" multiline placeholder="Subtitle" />}
    </div>
  );
}

/** Tiny form primitives for business widgets (styled by site CSS). */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="ewd-field"><span>{label}</span>{children}</label>;
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success'; children: ReactNode }) {
  return <div className={`ewd-notice ewd-notice-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>{children}</div>;
}
