import type { NextConfig } from "next";
import path from "node:path";

const isDev = process.env.NODE_ENV !== "production";

const contentSecurityPolicy = [
  "default-src 'self'",
  // React's dev-mode debugging tooling (stack-trace reconstruction, HMR)
  // requires eval() and is only present when NODE_ENV !== "production" —
  // React itself never uses eval() in a production build, so this widening
  // is dev-only and doesn't weaken the deployed CSP.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.coingecko.com https://query1.finance.yahoo.com https://api.alternative.me",
  "frame-src https://s.tradingview.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  // Produces a self-contained .next/standalone build (server + only the node_modules
  // it actually needs) — the Dockerfile copies just that output, not the full repo.
  output: "standalone",
  // Pins the workspace root to this project explicitly, so builds are
  // deterministic regardless of sibling lockfiles on the host machine (see
  // the "workspace root" warning this silences) — otherwise the standalone
  // output's directory layout can vary by environment.
  turbopack: {
    root: path.resolve(__dirname),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
