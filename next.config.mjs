import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = path.dirname(fileURLToPath(import.meta.url));
// Same rule as `isDemo` in src/lib/env.ts. Live builds don't ship the in-browser demo store.
const demoBuild = process.env.NEXT_PUBLIC_DEMO_MODE === '1' || !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: { remotePatterns: [{ protocol: 'https', hostname: '**' }] },
  webpack: (config, { webpack }) => {
    config.resolve.alias['@'] = path.join(dir, 'src');
    if (!demoBuild) config.plugins.push(new webpack.NormalModuleReplacementPlugin(/^\.\/local-repo$/, path.join(dir, 'src/data/local-repo.stub.ts')));
    return config;
  },
};
export default nextConfig;
