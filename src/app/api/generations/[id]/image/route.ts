import { getRequestSession } from "@/lib/auth/session";
import { findOwnedImage } from "@/lib/db/generations";
import { imageStore } from "@/lib/storage/s3";
import { storePreview } from "@/lib/storage/previews";
import { createImageAccessHandler } from "./handler";
import { withApiMonitoring } from "@/lib/monitoring/api-monitor";

const handle = createImageAccessHandler({
  authenticate: async (request) => {
    const session = await getRequestSession(request);
    return session ? { userId: session.user.id } : null;
  },
  findOwnedImage,
  store: imageStore,
  ensurePreview: (store, key) => storePreview(store, key),
});

/** See ./handler.ts. Redirects the owner to a 15-minute presigned S3 URL. */
export const GET = withApiMonitoring(async (request: Request, context: RouteContext<"/api/generations/[id]/image">) => {
  const { id } = await context.params;
  return handle(request, id);
});
