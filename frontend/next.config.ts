import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old WordPress URLs end in a slash; keep them identical so rankings carry over.
  trailingSlash: true,
  poweredByHeader: false,
  // Local dev runs behind nginx at silverwebbuzz.test:8090 (docker compose); allow it to load dev assets and HMR.
  allowedDevOrigins: ['silverwebbuzz.test'],
  images: { formats: ['image/avif', 'image/webp'] },
  cacheComponents: true,
  experimental: {
    // Prerendering a few hundred CMS pages: keep the load on the CMS API steady and retry a slow page.
    staticGenerationMaxConcurrency: 6,
    staticGenerationRetryCount: 2,
  },
  partialPrefetching: true,
  // nginx serves /media in Docker and production. When Next.js runs without nginx in front
  // (e.g. `next start` for a local Lighthouse run), MEDIA_ORIGIN proxies /media to the CMS host.
  async rewrites() {
    const origin = process.env.MEDIA_ORIGIN?.replace(/\/$/, '');
    return origin ? [{ source: '/media/:path*', destination: `${origin}/media/:path*` }] : [];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
