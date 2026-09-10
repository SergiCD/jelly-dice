import type { NextConfig } from 'next';

const nextConfig: NextConfig =
  process.env.JELLY_DEPLOY_TARGET === 'vercel' ? { output: 'export' } : {};

export default nextConfig;
