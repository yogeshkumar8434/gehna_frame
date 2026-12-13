import { isAdminUser } from "@/lib/admin/guard";
import { getRequestSession } from "@/lib/auth/session";
import { findFeedbackPhoto } from "@/lib/feedback/store";
import { withApiMonitoring } from "@/lib/monitoring/api-monitor";
import { imageStore } from "@/lib/storage/s3";
import { createFeedbackImageHandler } from "./handler";

const handle = createFeedbackImageHandler({
  isAdmin: async (request) => {
    const session = await getRequestSession(request);
    return !!session && isAdminUser(session.user);
  },
  findFeedbackPhoto,
  store: imageStore,
});

/** See ./handler.ts. Admin-only view of a photo attached to a feedback message. */
export const GET = withApiMonitoring(async (request: Request, context: RouteContext<"/api/admin/feedback/[id]/image">) => {
  const { id } = await context.params;
  return handle(request, id);
});
