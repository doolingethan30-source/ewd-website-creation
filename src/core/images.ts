/**
 * Deterministic, dependency-free artwork used as placeholder imagery.
 * Generated as SVG data URIs so templates and AI-generated sites render
 * offline and in sandboxed previews. Users replace them from the media library.
 */

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: string) {
  let x = hash(seed) || 1;
  return () => {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}

const PALETTES: Record<string, string[]> = {
  warm: ['#F7882F', '#F5C26B', '#E85D3F', '#1E3A5F', '#F5F2EC'],
  ocean: ['#1E3A5F', '#2D6A8F', '#7FB7BE', '#E6F1F2', '#F7882F'],
  forest: ['#1F3B2D', '#3E6B48', '#A3C585', '#F0EAD6', '#D98E04'],
  dusk: ['#2B1B3D', '#6B3F69', '#D97B66', '#F2C6A0', '#F5F2EC'],
  sand: ['#EAD9C2', '#C9A27E', '#8C5E3C', '#2F2A26', '#F7F2EA'],
  mono: ['#111827', '#374151', '#9CA3AF', '#E5E7EB', '#F7882F'],
};

import { ART_KINDS, type ExtraArtKind, type Pal } from './art-kinds';

export type ArtKind = 'scene' | 'abstract' | 'product' | 'avatar' | 'food' | 'interior' | ExtraArtKind;
export type PaletteName = 'warm' | 'ocean' | 'forest' | 'dusk' | 'sand' | 'mono';
export const ALL_ART_KINDS: ArtKind[] = ['scene', 'abstract', 'product', 'avatar', 'food', 'interior', ...(Object.keys(ART_KINDS) as ExtraArtKind[])];

const enc = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

export function art(seed: string, kind: ArtKind = 'scene', palette?: PaletteName | string[], w = 1200, h = 800): string {
  const r = rng(seed + kind);
  const keys = Object.keys(PALETTES);
  const p = Array.isArray(palette) && palette.length >= 5 ? palette : PALETTES[(palette as string) ?? (keys[Math.floor(r() * keys.length)] as keyof typeof PALETTES)] ?? PALETTES.warm;
  const id = 'g' + (hash(seed + kind) % 99999);
  const extra = ART_KINDS[kind as ExtraArtKind];
  if (extra) return enc(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice">${extra(w, h, p as Pal, r, id)}</svg>`);

  if (kind === 'avatar') {
    const initials = seed.split(/\s+/).map((s) => s[0]).join('').slice(0, 2).toUpperCase() || 'EW';
    return enc(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p[1]}"/><stop offset="1" stop-color="${p[0]}"/></linearGradient></defs><rect width="200" height="200" fill="url(#${id})"/><circle cx="100" cy="80" r="34" fill="${p[4]}" opacity=".9"/><path d="M30 200c8-46 38-70 70-70s62 24 70 70z" fill="${p[4]}" opacity=".9"/><text x="100" y="92" font-family="Georgia,serif" font-size="30" text-anchor="middle" fill="${p[0]}">${initials}</text></svg>`);
  }

  if (kind === 'product') {
    const c = p[Math.floor(r() * 3)];
    const shape = r() > 0.5
      ? `<rect x="${w * 0.36}" y="${h * 0.22}" width="${w * 0.28}" height="${h * 0.56}" rx="${w * 0.04}" fill="${c}"/><rect x="${w * 0.44}" y="${h * 0.14}" width="${w * 0.12}" height="${h * 0.1}" rx="8" fill="${p[3]}"/>`
      : `<circle cx="${w / 2}" cy="${h / 2}" r="${h * 0.26}" fill="${c}"/><circle cx="${w / 2 - h * 0.08}" cy="${h / 2 - h * 0.08}" r="${h * 0.07}" fill="#fff" opacity=".35"/>`;
    return enc(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${p[4]}"/><ellipse cx="${w / 2}" cy="${h * 0.82}" rx="${w * 0.22}" ry="${h * 0.04}" fill="#000" opacity=".12"/>${shape}</svg>`);
  }

  let shapes = '';
  if (kind === 'scene') {
    // Layered hills under a sun — reads as "photo" at a glance.
    const sunX = w * (0.2 + r() * 0.6);
    shapes += `<circle cx="${sunX}" cy="${h * 0.34}" r="${h * 0.12}" fill="${p[4]}" opacity=".85"/>`;
    for (let i = 0; i < 4; i++) {
      const base = h * (0.5 + i * 0.13);
      const amp = h * (0.06 + r() * 0.08);
      let d = `M0 ${base}`;
      for (let x = 0; x <= w; x += w / 6) d += ` Q${x + w / 12} ${base - amp * (r() * 2 - 0.5)} ${x + w / 6} ${base}`;
      d += ` L${w} ${h} L0 ${h}Z`;
      shapes += `<path d="${d}" fill="${p[Math.min(i, 3)]}" opacity="${0.55 + i * 0.15}"/>`;
    }
  } else if (kind === 'interior') {
    shapes += `<rect x="0" y="${h * 0.68}" width="${w}" height="${h * 0.32}" fill="${p[2]}"/>`;
    shapes += `<rect x="${w * 0.1}" y="${h * 0.15}" width="${w * 0.28}" height="${h * 0.38}" fill="${p[4]}" stroke="${p[0]}" stroke-width="8"/>`;
    shapes += `<rect x="${w * 0.5}" y="${h * 0.46}" width="${w * 0.38}" height="${h * 0.22}" rx="24" fill="${p[0]}"/>`;
    shapes += `<rect x="${w * 0.48}" y="${h * 0.56}" width="${w * 0.42}" height="${h * 0.12}" rx="20" fill="${p[1]}"/>`;
    shapes += `<circle cx="${w * 0.24}" cy="${h * 0.6}" r="${h * 0.09}" fill="${p[1]}"/><rect x="${w * 0.235}" y="${h * 0.6}" width="10" height="${h * 0.08}" fill="${p[0]}"/>`;
  } else if (kind === 'food') {
    shapes += `<circle cx="${w / 2}" cy="${h / 2}" r="${h * 0.38}" fill="#fff" opacity=".95"/><circle cx="${w / 2}" cy="${h / 2}" r="${h * 0.3}" fill="${p[3]}"/>`;
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2, d = r() * h * 0.2;
      shapes += `<circle cx="${w / 2 + Math.cos(a) * d}" cy="${h / 2 + Math.sin(a) * d}" r="${h * (0.03 + r() * 0.05)}" fill="${p[Math.floor(r() * 3)]}"/>`;
    }
  } else {
    for (let i = 0; i < 7; i++) {
      shapes += `<circle cx="${r() * w}" cy="${r() * h}" r="${h * (0.1 + r() * 0.35)}" fill="${p[Math.floor(r() * 5)]}" opacity="${0.35 + r() * 0.5}"/>`;
    }
  }

  return enc(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p[3]}"/><stop offset="1" stop-color="${p[4]}"/></linearGradient><filter id="${id}b"><feGaussianBlur stdDeviation="${kind === 'abstract' ? 40 : 0}"/></filter></defs><rect width="${w}" height="${h}" fill="url(#${id})"/><g filter="url(#${id}b)">${shapes}</g></svg>`,
  );
}

export const isPlaceholderArt = (url: string) => url.startsWith('data:image/svg+xml');
