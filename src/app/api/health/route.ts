import { connection } from "next/server";
import { withApiMonitoring } from "@/lib/monitoring/api-monitor";

/**
 * GET /api/health — liveness check for Docker / Coolify / uptime monitors.
 *
 * Deliberately touches no database or external service, so a provider outage
 * never makes the orchestrator restart a healthy container. Returns the
 * release (git SHA baked in at build) to confirm which image is live.
 */
export const GET = withApiMonitoring(async () => {
  // Render per request (Cache Components would otherwise prerender this at build time).
  await connection();
  return Response.json(
    {
      status: "ok",
      release: process.env.DEPLOYMENT_VERSION || null,
      uptimeSeconds: Math.round(process.uptime()),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
});

export async function HEAD() {
  await connection();
  return new Response(null, { status: 200, headers: { "Cache-Control": "no-store" } });
}
