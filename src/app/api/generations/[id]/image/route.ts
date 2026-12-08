import { getRequestSession } from "@/lib/auth/session";
import { findOwnedImage } from "@/lib/db/generations";
import { imageStore } from "@/lib/storage/s3";
import { createImageAccessHandler } from "./handler";

const handle = createImageAccessHandler({
  authenticate: async (request) => {
    const session = await getRequestSession(request);
    return session ? { userId: session.user.id } : null;
  },
  findOwnedImage,
  store: imageStore,
});

/** See ./handler.ts. Redirects the owner to a 15-minute presigned S3 URL. */
export async function GET(request: Request, context: RouteContext<"/api/generations/[id]/image">) {
  const { id } = await context.params;
  return handle(request, id);
}
