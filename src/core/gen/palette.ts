/**
 * Colour intelligence: builds a brand palette from a base hue and an art direction, then
 * enforces WCAG contrast for every pairing the renderer uses (text on background, white
 * text on primary/accent buttons and bands, text on surface).
 */
import type { SiteTheme } from '../types';

export function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export const rgbToHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('').toUpperCase();

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b); const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min; const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}
export function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return rgbToHex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}
export const hexToHsl = (hex: string) => rgbToHsl(...hexToRgb(hex));

export function luminance(hex: string) {
  const [r, g, b] = hexToRgb(hex).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}

/** Darken (or lighten) a colour step by step until it reaches the target contrast against `against`. */
export function ensureContrast(fg: string, against: string, target = 4.5): string {
  if (contrast(fg, against) >= target) return fg;
  const [h, s, l0] = hexToHsl(fg);
  const darker = luminance(against) > 0.4;
  for (let i = 1; i <= 50; i++) {
    const c = hslToHex(h, s, darker ? l0 - i * 0.02 : l0 + i * 0.02);
    if (contrast(c, against) >= target) return c;
  }
  return darker ? '#111111' : '#FFFFFF';
}

const isHex = (v: unknown): v is string => typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);

export const COLOR_WORDS: Record<string, string> = {
  red: '#C0392B', crimson: '#9B1C31', burgundy: '#6D1A36', maroon: '#5E1A26', orange: '#E2711D', kumquat: '#F7882F', terracotta: '#B5562F', rust: '#A0461F',
  yellow: '#D4A20B', mustard: '#C99A2E', gold: '#B8913E', green: '#2F7A4D', emerald: '#0F7B5F', olive: '#5B6B2F', sage: '#7C9473', forest: '#1F4D36', teal: '#0E7C7B',
  turquoise: '#1497A3', blue: '#2554C7', navy: '#1B2A4A', denim: '#1E3A5F', cobalt: '#1F4DD6', sky: '#3A8DDE', purple: '#6A3FB5', violet: '#7044C9', lavender: '#8E7CC3',
  plum: '#5E2B57', pink: '#D3457F', blush: '#D9A3A0', rose: '#B5536B', brown: '#6B4129', chocolate: '#4A2C1D', beige: '#C8B497', sand: '#C9A97E', cream: '#EFE6D2',
  black: '#111111', charcoal: '#2B2F36', grey: '#5B6470', gray: '#5B6470', silver: '#9AA1AA', white: '#FFFFFF',
};

/** A designer's accent for a base hue: cool bases get warm accents, warm bases get deep cool ones. */
export function accentFor(h: number, s: number, variant = 0): string {
  const v = Math.abs(Math.round(variant)) % 3;
  if (s < 0.12) return [hslToHex(28, 0.78, 0.5), hslToHex(8, 0.62, 0.5), hslToHex(150, 0.4, 0.34)][v]; // neutrals → warm, coral or green
  if (h >= 160 && h < 270) return [hslToHex(28, 0.74, 0.5), hslToHex(10, 0.66, 0.52), hslToHex(43, 0.7, 0.45)][v]; // blues/teals → amber, coral or gold
  if (h >= 270 && h < 340) return [hslToHex(42, 0.68, 0.46), hslToHex(16, 0.6, 0.5), hslToHex(170, 0.45, 0.34)][v]; // purples → gold, coral or teal
  if (h >= 70 && h < 160) return [hslToHex(16, 0.62, 0.48), hslToHex(38, 0.7, 0.46), hslToHex(350, 0.5, 0.45)][v]; // greens → terracotta, ochre or berry
  return [hslToHex(178, 0.5, 0.32), hslToHex(210, 0.45, 0.38), hslToHex(140, 0.35, 0.32)][v]; // reds/browns → teal, slate blue or forest
}

export interface PaletteInput { base: string; accent?: string; mood: 'light' | 'dark' | 'tinted'; fixed?: Partial<SiteTheme>; variant?: number }

/** Generate a complete, accessible theme palette. */
export function buildPalette({ base, accent, mood, fixed, variant = 0 }: PaletteInput): Pick<SiteTheme, 'primary' | 'accent' | 'background' | 'surface' | 'text'> {
  const [h, s] = hexToHsl(isHex(base) ? base : '#1E3A5F');
  const sat = Math.min(s, 0.55);
  let primary = isHex(fixed?.primary) ? fixed!.primary : hslToHex(h, sat, mood === 'dark' ? 0.34 : 0.26);
  let acc = isHex(fixed?.accent) ? fixed!.accent : isHex(accent) ? accent! : accentFor(h, s, variant);
  let background: string, surface: string, text: string;
  if (mood === 'dark') { background = isHex(fixed?.background) ? fixed!.background : hslToHex(h, Math.min(sat, 0.25), 0.07); surface = isHex(fixed?.surface) ? fixed!.surface : hslToHex(h, Math.min(sat, 0.22), 0.12); text = isHex(fixed?.text) ? fixed!.text : '#F2F0EC'; }
  else if (mood === 'tinted') { background = isHex(fixed?.background) ? fixed!.background : hslToHex(h + 20, 0.3, 0.975); surface = isHex(fixed?.surface) ? fixed!.surface : hslToHex(h + 20, 0.24, 0.93); text = isHex(fixed?.text) ? fixed!.text : hslToHex(h, 0.25, 0.12); }
  else { background = isHex(fixed?.background) ? fixed!.background : '#FFFFFF'; surface = isHex(fixed?.surface) ? fixed!.surface : hslToHex(h, 0.18, 0.955); text = isHex(fixed?.text) ? fixed!.text : hslToHex(h, 0.3, 0.11); }
  const { _changes, ...clean } = enforceContrast({ primary, accent: acc, background, surface, text }, mood === 'dark');
  return clean;
}

/** Make an existing theme accessible without changing its character. Returns the fixed theme and what changed. */
export function enforceContrast<T extends Pick<SiteTheme, 'primary' | 'accent' | 'background' | 'surface' | 'text'>>(t: T, dark = luminance(t.background) < 0.35): T & { _changes?: string[] } {
  const { _changes: _ignored, ...rest } = t as T & { _changes?: string[] };
  const out = { ...rest } as unknown as T & { _changes?: string[] };
  const changes: string[] = [];
  const fix = (key: keyof T, value: string, why: string) => { if (value.toUpperCase() !== String(out[key]).toUpperCase()) { (out as any)[key] = value; changes.push(why); } };
  fix('text', ensureContrast(out.text, out.background, 7), 'Body text darkened for readability');
  fix('text', ensureContrast(out.text, out.surface, 4.5), 'Body text adjusted for muted sections');
  // Primary bands carry white body text (AA 4.5); primary buttons are white text on the accent (bold UI text, 3:1 minimum).
  fix('primary', ensureContrast(out.primary, '#FFFFFF', 4.5), 'Primary colour deepened so white text on it is readable');
  fix('accent', ensureContrast(out.accent, '#FFFFFF', 3), 'Accent deepened so button labels stay legible');
  if (dark) fix('accent', ensureContrast(out.accent, out.background, 3), 'Accent adjusted to stand out on the dark background');
  if (changes.length) out._changes = changes;
  return out;
}
