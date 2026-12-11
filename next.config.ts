import type { NextConfig } from "next";

/**
 * Sent on every response. No script-src policy: Next.js inline scripts would need
 * per-request nonces, which disable static rendering. The directives below are
 * the ones that matter for phishing/clickjacking and cannot break the app.
 */
const securityHeaders = [
  // HTTPS only, for a year, on the domain and its subdomains (no preload commitment).
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; upgrade-insecure-requests",
  },
  // Older browsers' equivalent of frame-ancestors: our sign-in pages can't be framed.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Reset/verify links carry tokens in the URL: never send full URLs to other sites.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Popups stay allowed for Google sign-in and Razorpay checkout.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
];

const nextConfig: NextConfig = {
  // Self-contained server (.next/standalone/server.js) for the Docker image.
  output: "standalone",
  // Set at build time (the Docker build passes the git SHA). Enables version-skew
  // protection while Coolify swaps the old and new containers.
  deploymentId: process.env.DEPLOYMENT_VERSION || undefined,
  // Release id on every analytics event and error (src/lib/posthog/config.ts).
  env: { NEXT_PUBLIC_APP_VERSION: process.env.DEPLOYMENT_VERSION || "dev" },
  poweredByHeader: false,
  images: {
    // Every next/image on the site is a local asset already shipped as compressed
    // WebP (src/assets). Serving those files as-is makes them static
    // /_next/static/media/*.webp URLs that Cloudflare caches at the edge, instead of
    // resizing them with sharp on the 2 GB server on every first request (~1 s each).
    unoptimized: true,
  },
  // The dev-only artefact writer (src/lib/agent/report.ts writes under
  // process.cwd()) makes file tracing copy project sources into the bundle.
  // Nothing reads them at runtime, so keep source code out of the image.
  outputFileTracingExcludes: {
    "/api/generate": ["./src/**/*", "./output/**/*"],
  },
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // Progress events are streamed as NDJSON; ask proxies not to buffer them.
        source: "/api/generate",
        headers: [{ key: "X-Accel-Buffering", value: "no" }],
      },
    ];
  },
  async redirects() {
    // One canonical host: www would otherwise serve a second copy of the site whose
    // sign-in cannot work (auth only trusts https://gehnaframe.in).
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.gehnaframe.in" }],
        destination: "https://gehnaframe.in/:path*",
        permanent: true,
      },
    ];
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
