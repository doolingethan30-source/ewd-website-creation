/** Google Fonts used by templates and offered in the editor, with the weights each family actually ships. */
export interface FontInfo { name: string; kind: 'serif' | 'sans' | 'display' | 'mono'; weights: number[] }

const F = (name: string, kind: FontInfo['kind'], weights = [400, 500, 600, 700]): FontInfo => ({ name, kind, weights });

export const FONT_CATALOG: FontInfo[] = [
  F('Fraunces', 'serif'), F('Playfair Display', 'serif'), F('Cormorant Garamond', 'serif'), F('DM Serif Display', 'serif', [400]), F('Lora', 'serif'), F('Source Sans 3', 'sans'),
  F('Libre Baskerville', 'serif', [400, 700]), F('EB Garamond', 'serif'), F('Bodoni Moda', 'serif'), F('Gloock', 'serif', [400]), F('Young Serif', 'serif', [400]),
  F('Instrument Serif', 'serif', [400]), F('Marcellus', 'serif', [400]), F('Italiana', 'serif', [400]), F('Abril Fatface', 'display', [400]),
  F('Inter', 'sans'), F('Inter Tight', 'sans'), F('Manrope', 'sans'), F('DM Sans', 'sans'), F('Poppins', 'sans'), F('Outfit', 'sans'), F('Jost', 'sans'),
  F('Figtree', 'sans'), F('Plus Jakarta Sans', 'sans'), F('Work Sans', 'sans'), F('Karla', 'sans'), F('Nunito', 'sans'), F('Rubik', 'sans'), F('Lexend', 'sans'),
  F('Urbanist', 'sans'), F('Sora', 'sans'), F('Montserrat', 'sans'), F('Raleway', 'sans'), F('Josefin Sans', 'sans'), F('Quicksand', 'sans'), F('IBM Plex Sans', 'sans'),
  F('Space Grotesk', 'display'), F('Syne', 'display'), F('Unbounded', 'display'), F('Archivo', 'sans'), F('Archivo Black', 'display', [400]), F('Bebas Neue', 'display', [400]),
  F('Oswald', 'display'), F('Anton', 'display', [400]), F('Barlow Condensed', 'display'), F('Big Shoulders Display', 'display'),
  F('JetBrains Mono', 'mono'), F('IBM Plex Mono', 'mono', [400, 500, 600, 700]),
];

export const FONT_NAMES = FONT_CATALOG.map((f) => f.name);
export const fontInfo = (name: string) => FONT_CATALOG.find((f) => f.name === name);

/** Fallback stack so text keeps its character before (or without) the web font. */
export function fontStack(name: string) {
  const k = fontInfo(name)?.kind ?? 'sans';
  const fb = k === 'serif' ? 'Georgia,"Times New Roman",serif' : k === 'mono' ? 'ui-monospace,Menlo,monospace' : k === 'display' ? '"Arial Narrow","Helvetica Neue",Arial,sans-serif' : 'system-ui,-apple-system,"Segoe UI",sans-serif';
  return `"${name}",${fb}`;
}

/** Google Fonts css2 URL — only requests weights each family has (unknown weights make the API fail). */
export function googleFontsUrl(names: string[]) {
  const fams = Array.from(new Set(names.filter(Boolean))).filter((f) => !['system-ui', 'Georgia'].includes(f));
  if (!fams.length) return '';
  return `https://fonts.googleapis.com/css2?${fams.map((f) => {
    const w = fontInfo(f)?.weights;
    return `family=${encodeURIComponent(f).replace(/%20/g, '+')}${w && w.length > 1 ? `:wght@${w.join(';')}` : w ? '' : ':wght@400;500;600;700'}`;
  }).join('&')}&display=swap`;
}
