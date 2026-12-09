import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Old WordPress URLs end in a slash; keep them identical so rankings carry over.
  trailingSlash: true,
  poweredByHeader: false,
  // Local dev runs behind nginx at silverwebbuzz.test:8090 (docker compose); allow it to load dev assets and HMR.
  allowedDevOrigins: ['silverwebbuzz.test'],
  images: { formats: ['image/avif', 'image/webp'] },
  cacheComponents: true,
  partialPrefetching: true,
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
