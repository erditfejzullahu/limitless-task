import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Which servers the page may load from and talk to. Next.js needs inline
 * scripts for prerendered pages, and its dev server needs `eval` and `ws:`.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  // jsDelivr has the data for the emoji picker in Liveblocks' composer.
  `connect-src 'self' https://api.liveblocks.io wss://api.liveblocks.io https://cdn.jsdelivr.net${isDev ? " ws:" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: contentSecurityPolicy },
        { key: "X-Content-Type-Options", value: "nosniff" },
      ],
    },
  ],
  // Together these stop `next dev` from writing an AGENTS.md into the project.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // Every corner is in use, so the dev-only badge would cover something.
  devIndicators: false,
  turbopack: { root: import.meta.dirname },
};

export default nextConfig;
