import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

const root = path.resolve(__dirname, '..');

// Builds the whole app as ONE self-contained HTML file running in demo mode
// (local storage + built-in AI engine) — used for the clickable live preview.
export default defineConfig({
  root: __dirname,
  plugins: [react(), viteSingleFile()],
  resolve: { alias: { '@': path.join(root, 'src'), 'server-only': path.join(__dirname, 'empty.ts') } },
  css: { postcss: { plugins: [require('tailwindcss')({ config: path.join(root, 'tailwind.config.ts') }), require('autoprefixer')] } },
  define: {
    'process.env.NEXT_PUBLIC_SUPABASE_URL': '""',
    'process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY': '""',
    'process.env.NEXT_PUBLIC_ROOT_DOMAIN': '"ewdmarketing.co.za"',
    'process.env.NEXT_PUBLIC_APP_URL': '""',
    'process.env.NEXT_PUBLIC_DEMO_MODE': '"1"',
    'process.env.NEXT_PUBLIC_STATIC_PREVIEW': '"1"',
    'process.env.NODE_ENV': JSON.stringify(process.env.NOMIN ? 'development' : 'production'),
  },
  build: { minify: process.env.NOMIN ? false : 'oxc', outDir: path.join(root, 'dist-preview'), emptyOutDir: true, assetsInlineLimit: 100_000_000, chunkSizeWarningLimit: 5000 },
});
