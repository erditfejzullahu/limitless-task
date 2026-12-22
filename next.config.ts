import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Stops `next dev` from writing an AGENTS.md into the project.
  agentRules: false,
  // Keeps the dev-only badge off the zoom controls.
  devIndicators: { position: "top-left" },
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
