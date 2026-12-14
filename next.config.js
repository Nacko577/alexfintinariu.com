/** @type {import('next').NextConfig} */
const nextConfig = {
  // Lets a second dev server run alongside the main one without sharing (and corrupting)
  // the .next cache, e.g. NEXT_DIST_DIR=.next-test next dev -p 3123. Unset = default .next.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // Vercel supports full Next.js features including API routes
  images: {
    unoptimized: false, // Vercel optimizes images automatically
  },
};

module.exports = nextConfig;
