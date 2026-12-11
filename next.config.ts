import type { NextConfig } from 'next';

// The site is a static export: the physics and the 3D scene run in the browser.
const nextConfig: NextConfig = { output: 'export' };

export default nextConfig;
