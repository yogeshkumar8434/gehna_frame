import { brandWithUserLogo } from "@/lib/branding/service";
import { applyWatermark } from "@/lib/branding/watermark";
import { getRequestSession } from "@/lib/auth/session";
import { creditGate } from "@/lib/billing/credit-gate";
import { generationRecorder } from "@/lib/db/generations";
import { getServerFlag } from "@/lib/posthog/flags-server";
import { imageStore } from "@/lib/storage/s3";
import { storePreview } from "@/lib/storage/previews";
import { createGenerateHandler } from "./handler";
import { withApiMonitoring } from "@/lib/monitoring/api-monitor";

// 3 vision steps + 1 image step, each with a retry budget for provider overload
// (see GEHNAFRAME_*_RETRY_BUDGET_MS). Raised so retries are not cut off mid-run.
export const maxDuration = 600;

/** See ./handler.ts for the request/response contract. */
export const POST = withApiMonitoring(
  createGenerateHandler({
  authenticate: async (request) => {
    const session = await getRequestSession(request);
    return session ? { userId: session.user.id } : null;
  },
  recorder: generationRecorder,
  store: imageStore,
  credits: creditGate(),
  isPaused: (userId) => getServerFlag("pause-generation", userId),
  makePreview: (store, key, data) => storePreview(store, key, data),
  brand: (userId, data, position) => brandWithUserLogo(userId, data, undefined, position),
  watermark: (data) => applyWatermark(data),
  }),
);
