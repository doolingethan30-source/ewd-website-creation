import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
// Same rule as `isDemo` in src/lib/env.ts. Live builds don't ship the in-browser demo store.
const demoBuild = process.env.NEXT_PUBLIC_DEMO_MODE === '1' || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: { remotePatterns: [{ protocol: 'https', hostname: '**' }] },
  poweredByHeader: false,
  async headers() {
    const root = (process.env.NEXT_PUBLIC_ROOT_DOMAIN || 'ewdmarketing.co.za').replace(/\./g, '\\.');
    const everywhere = [
      { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
    ];
    return [
      { source: '/:path*', headers: everywhere },
      // The app itself can't be framed by other websites (clickjacking) and never loads plugins or a foreign <base>.
      // Customers' published sites are left frameable so they can embed them.
      ...['app\\.', 'www\\.', ''].map((p) => ({
        source: '/:path*',
        has: [{ type: 'host', value: `${p}${root}` }],
        headers: [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
        ],
      })),
    ];
  },
  webpack: (config, { webpack }) => {
    config.resolve.alias['@'] = path.join(dir, 'src');
    if (!demoBuild) config.plugins.push(new webpack.NormalModuleReplacementPlugin(/^\.\/local-repo$/, path.join(dir, 'src/data/local-repo.stub.ts')));
    return config;
  },
};
export default nextConfig;
