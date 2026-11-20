import type { Config } from 'tailwindcss';

/**
 * EWD design system tokens — Stealth / Titanium / Venom.
 * 60% Stealth Black #0A0D0C (backgrounds) · 30% Titanium Grey (surfaces, panels, structure) · 10% Venom Green #39FF7A (actions, highlights).
 * The legacy scale names (denim, salt, kumquat, ink) are kept as aliases so every screen picks up the brand at once:
 *   denim → stealth/titanium ramp, salt → light-mode titanium surfaces, kumquat → venom, ink → stealth text.
 * Customer websites never use these tokens — they render from their own theme.
 */
const stealth = { DEFAULT: '#0A0D0C', 50: '#F2F4F3', 100: '#E3E7E5', 200: '#C6CDCA', 300: '#9BA5A1', 400: '#6F7A76', 500: '#4B5551', 600: '#2C3431', 700: '#232A28', 800: '#1A201E', 850: '#151A18', 900: '#111513', 950: '#0A0D0C' };
const titanium = { DEFAULT: '#8C9592', 50: '#FAFBFA', 100: '#F3F5F4', 200: '#E6EAE8', 300: '#D4DAD7', 400: '#B8C0BC', 500: '#8C9592', 600: '#6B7470', 700: '#3A423F', 800: '#262D2B', 900: '#1A1F1D' };
const venom = { DEFAULT: '#39FF7A', 50: '#ECFFF2', 100: '#C9FFDA', 200: '#9BFFBA', 300: '#6BFF9C', 400: '#52FF8B', 500: '#39FF7A', 600: '#1FE064', 700: '#0B8A3E', 800: '#086A30', 900: '#064D23' };

export default {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}', './preview/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        stealth, titanium, venom,
        denim: stealth,
        salt: { DEFAULT: titanium[100], 50: titanium[50], 100: titanium[100], 200: titanium[200], 300: titanium[300], 400: titanium[400] },
        kumquat: venom,
        line: { DEFAULT: '#E0E5E2', strong: '#CBD2CF', dark: 'rgba(255,255,255,.08)', 'dark-strong': 'rgba(255,255,255,.14)' },
        ink: { DEFAULT: '#0A0D0C', soft: '#252D2A', muted: '#56605C', faint: '#88918E' },
      },
      fontFamily: {
        sans: ['Geist', '"Inter Tight"', 'system-ui', '-apple-system', '"Segoe UI"', 'sans-serif'],
        display: ['"Instrument Serif"', '"Iowan Old Style"', 'Georgia', 'serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      fontSize: {
        '2xs': ['11px', { lineHeight: '16px' }],
        xs: ['12px', { lineHeight: '16px' }],
        sm: ['13.5px', { lineHeight: '20px' }],
        base: ['15px', { lineHeight: '24px' }],
      },
      letterSpacing: { tightest: '-.035em', label: '.08em' },
      // A restrained radius scale: interfaces read as engineered, not bubbly.
      borderRadius: { md: '6px', lg: '8px', xl: '10px', '2xl': '12px', '3xl': '16px' },
      boxShadow: {
        soft: '0 1px 2px rgba(11,23,38,.04)',
        card: '0 1px 2px rgba(11,23,38,.04), 0 1px 0 rgba(11,23,38,.02)',
        lift: '0 0 0 1px rgba(11,23,38,.06), 0 12px 32px -12px rgba(11,23,38,.22)',
        pop: '0 0 0 1px rgba(11,23,38,.06), 0 24px 64px -24px rgba(11,23,38,.35)',
        focus: '0 0 0 3px rgba(57,255,122,.22)',
        glow: '0 0 0 1px rgba(57,255,122,.35), 0 8px 30px -8px rgba(57,255,122,.45)',
        metal: 'inset 0 1px 0 rgba(255,255,255,.08), inset 0 -1px 0 rgba(0,0,0,.4), 0 20px 50px -20px rgba(0,0,0,.7)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(6px)' }, '100%': { opacity: '1', transform: 'none' } },
        'scale-in': { '0%': { opacity: '0', transform: 'scale(.98)' }, '100%': { opacity: '1', transform: 'none' } },
        shimmer: { '0%': { backgroundPosition: '-400px 0' }, '100%': { backgroundPosition: '400px 0' } },
        float: { '0%,100%': { transform: 'translate3d(0,0,0)' }, '50%': { transform: 'translate3d(0,-10px,0)' } },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
        sheen: { '0%': { transform: 'translateX(-120%) skewX(-18deg)' }, '60%,100%': { transform: 'translateX(220%) skewX(-18deg)' } },
        'page-in': { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
      },
      animation: {
        'fade-up': 'fade-up .4s cubic-bezier(.2,.7,.2,1) backwards',
        'scale-in': 'scale-in .18s cubic-bezier(.2,.7,.2,1) both',
        shimmer: 'shimmer 1.4s linear infinite',
        float: 'float 7s ease-in-out infinite',
        'spin-slow': 'spin-slow 24s linear infinite',
        sheen: 'sheen 5.5s ease-in-out infinite',
        'page-in': 'page-in .45s cubic-bezier(.2,.7,.2,1) backwards',
      },
    },
  },
  plugins: [],
} satisfies Config;
