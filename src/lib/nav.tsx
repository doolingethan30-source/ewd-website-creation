'use client';
import { createContext, useContext, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from 'react';

/**
 * Router abstraction so every screen works both inside Next.js (App Router)
 * and inside the single-file hash-routed preview build.
 */
export interface Nav {
  path: string;
  navigate: (path: string, opts?: { replace?: boolean }) => void;
  back: () => void;
}

const NavCtx = createContext<Nav>({ path: '/', navigate: () => {}, back: () => {} });
export const NavProvider = ({ value, children }: { value: Nav; children: ReactNode }) => <NavCtx.Provider value={value}>{children}</NavCtx.Provider>;
export const useNav = () => useContext(NavCtx);

export function Link({ href, children, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  const nav = useNav();
  const external = /^(https?:|mailto:|tel:)/.test(href);
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || external || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    nav.navigate(href);
  };
  return <a href={external ? href : hrefFor(href)} onClick={handle} {...rest}>{children}</a>;
}

// --- Hash mapping used by the static preview (artifact pages only allow #name) ---
export const isHashMode = () => typeof window !== 'undefined' && (window as any).__EWD_HASH_ROUTER__ === true;

export function pathToHash(path: string): string {
  const clean = path.split('?')[0].replace(/\/+$/, '') || '/';
  if (clean === '/') return '';
  if (clean.startsWith('/s/')) {
    const [, , slug, ...rest] = clean.split('/');
    return `s-${slug}${rest.length ? '--' + rest.join('--') : ''}`;
  }
  return clean.slice(1).replace(/\//g, '-');
}

export function hashToPath(hash: string): string {
  const h = hash.replace(/^#/, '');
  if (!h) return '/';
  if (h.startsWith('s-')) {
    const [slug, ...rest] = h.slice(2).split('--');
    return `/s/${slug}${rest.length ? '/' + rest.join('/') : ''}`;
  }
  if (h.startsWith('editor-')) return `/editor/${h.slice(7)}`;
  if (h.startsWith('dashboard-sites-')) { const [id, ...rest] = h.slice(16).split('-'); return `/dashboard/sites/${id}${rest.length ? '/' + rest.join('/') : ''}`; }
  return '/' + h.replace(/-/g, '/');
}

export const hrefFor = (path: string) => (isHashMode() ? `#${pathToHash(path)}` || '#' : path);
