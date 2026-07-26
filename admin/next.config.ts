import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the workspace root to this app so Next.js ignores the repo-root
  // lockfile (the Expo app has its own package-lock.json at the repo root).
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
