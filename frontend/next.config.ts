import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    const backend = (process.env.FLEETOPS_BACKEND_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");
    return ["auth/:path*", "reports/operations", "trips", "alerts"].map((path) => ({
      source: `/api/v1/${path}`,
      destination: `${backend}/api/v1/${path}`,
    }));
  },
  /* config options here */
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
