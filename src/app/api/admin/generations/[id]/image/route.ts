import { recordPhotoView } from "@/lib/admin/data";
import { isAdminUser } from "@/lib/admin/guard";
import { getGenerationForAdmin } from "@/lib/admin/lists";
import { getRequestSession } from "@/lib/auth/session";
import { withApiMonitoring } from "@/lib/monitoring/api-monitor";
import { storePreview } from "@/lib/storage/previews";
import { imageStore } from "@/lib/storage/s3";
import { createAdminImageHandler } from "./handler";

const handle = createAdminImageHandler({
  getAdmin: async (request) => {
    const session = await getRequestSession(request);
    return session && isAdminUser(session.user) ? { id: session.user.id, email: session.user.email } : null;
  },
  findPhoto: async (id) => {
    const doc = await getGenerationForAdmin(id);
    return doc && { userId: doc.userId.toHexString(), generatedImageKey: doc.generatedImageKey ?? null, originalImageKey: doc.originalImageKey ?? null };
  },
  recordView: recordPhotoView,
  store: imageStore,
  ensurePreview: (store, key) => storePreview(store, key),
});

/** See ./handler.ts. Admin-only view of any customer's photo. */
export const GET = withApiMonitoring(async (request: Request, context: RouteContext<"/api/admin/generations/[id]/image">) => {
  const { id } = await context.params;
  return handle(request, id);
});
