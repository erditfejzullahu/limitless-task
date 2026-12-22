import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Keeps the dev-only badge off the zoom controls.
  devIndicators: { position: "top-left" },
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
