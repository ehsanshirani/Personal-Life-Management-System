import path from "node:path";
import type { NextConfig } from "next";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  // Only for the Docker image, because `next start` does not support it.
  output: process.env.NEXT_STANDALONE ? "standalone" : undefined,
  outputFileTracingRoot: path.join(__dirname, "../.."),
  cacheComponents: true,
  partialPrefetching: true,
  // The shared package is TypeScript source.
  transpilePackages: ["@plms/shared"],
  // The largest file for a restore. Next.js would cut off a larger body.
  experimental: { proxyClientMaxBodySize: "20mb" },
  // The browser reaches the shared API through the web origin.
  rewrites: async () => [
    { source: "/api/:path*", destination: `${API_URL}/:path*` },
  ],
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
