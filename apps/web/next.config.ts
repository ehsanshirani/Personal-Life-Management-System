import type { NextConfig } from "next";

const API_URL = process.env.API_URL ?? "http://localhost:4000";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // The shared package is TypeScript source.
  transpilePackages: ["@plms/shared"],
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
