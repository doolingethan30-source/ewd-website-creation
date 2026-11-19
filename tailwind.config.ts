import type { Config } from 'tailwindcss';

/**
 * EWD design system tokens.
 * Palette: 60% Sea Salt (surfaces), 30% Denim Navy (ink, structure), 10% Kumquat (intentional accent only).
 * Type: Geist for the product UI, Instrument Serif reserved for marketing display headlines, Geist Mono for data.
 */
export default {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}', './preview/**/*.{ts,tsx,html}'],
  theme: {
    extend: {
      colors: {
        salt: { DEFAULT: '#F5F2EC', 50: '#FBFAF7', 100: '#F5F2EC', 200: '#ECE7DE', 300: '#DED7CA', 400: '#C9C0AF' },
        denim: { DEFAULT: '#1E3A5F', 50: '#EEF2F7', 100: '#D5DEEA', 200: '#B3C2D6', 300: '#8094B0', 400: '#5B7193', 500: '#3A557B', 600: '#1E3A5F', 700: '#172E4B', 800: '#112238', 850: '#0E1C2F', 900: '#0B1726', 950: '#070F1A' },
        kumquat: { DEFAULT: '#F7882F', 50: '#FFF5EC', 100: '#FEE4CC', 400: '#FA9C4F', 500: '#F7882F', 600: '#E57414', 700: '#B9570C' },
        // Warm hairlines that sit naturally on Sea Salt (cool blue borders looked foreign on warm surfaces).
        line: { DEFAULT: '#E4DFD5', strong: '#D4CCBD', dark: 'rgba(255,255,255,.08)', 'dark-strong': 'rgba(255,255,255,.14)' },
        ink: { DEFAULT: '#0B1726', soft: '#2B3F5C', muted: '#5D6E86', faint: '#8A97AA' },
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
        focus: '0 0 0 3px rgba(30,58,95,.16)',
      },
      keyframes: {
        'fade-up': { '0%': { opacity: '0', transform: 'translateY(6px)' }, '100%': { opacity: '1', transform: 'none' } },
        'scale-in': { '0%': { opacity: '0', transform: 'scale(.98)' }, '100%': { opacity: '1', transform: 'none' } },
        shimmer: { '0%': { backgroundPosition: '-400px 0' }, '100%': { backgroundPosition: '400px 0' } },
      },
      animation: {
        'fade-up': 'fade-up .4s cubic-bezier(.2,.7,.2,1) both',
        'scale-in': 'scale-in .18s cubic-bezier(.2,.7,.2,1) both',
        shimmer: 'shimmer 1.4s linear infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
