import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server (.next/standalone/server.js) for the Docker image.
  output: "standalone",
  // Set at build time (the Docker build passes the git SHA). Enables version-skew
  // protection while Coolify swaps the old and new containers.
  deploymentId: process.env.DEPLOYMENT_VERSION || undefined,
  poweredByHeader: false,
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
      {
        // Progress events are streamed as NDJSON; ask proxies not to buffer them.
        source: "/api/generate",
        headers: [{ key: "X-Accel-Buffering", value: "no" }],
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
