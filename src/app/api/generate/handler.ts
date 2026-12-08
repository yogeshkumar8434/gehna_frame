import path from "node:path";
import { NextResponse } from "next/server";
import { loadAgentConfig, MAX_UPLOAD_BYTES, validateUpload, type AllowedMimeType } from "@/lib/agent/config";
import { AgentError, toAgentError } from "@/lib/agent/errors";
import { streamJewelleryAgent, type AgentResult } from "@/lib/agent/jewellery-agent";
import { buildReport, saveRunArtifacts } from "@/lib/agent/report";
import type { GeneratedImage, ImageInput } from "@/lib/agent/schemas";
import type { GenerationFailure, GenerationOutcome, GenerationRecorder } from "@/lib/db/generation-types";
import { verifiedImageMime } from "@/lib/storage/image-integrity";
import { extensionFor, newImageKey } from "@/lib/storage/image-keys";
import { StorageError, type ImageStore } from "@/lib/storage/types";

/**
 * POST /api/generate, with its dependencies injected so it can be tested
 * without a database, S3 or Gemini. `route.ts` wires in the real ones.
 */
export type GenerateDeps = {
  /** Resolve the signed-in user from the request (validated server-side), or null. */
  authenticate: (request: Request) => Promise<{ userId: string } | null>;
  recorder: GenerationRecorder;
  store: ImageStore;
  /** The existing LangChain agent (overridable in tests). */
  runAgent?: typeof streamJewelleryAgent;
};

/** In-progress runs allowed per user at once. */
export const MAX_ACTIVE_RUNS = 2;
/** Allowance for multipart framing on top of the image itself. */
const MULTIPART_OVERHEAD_BYTES = 512 * 1024;

const NDJSON = "application/x-ndjson";

type ErrorPayload = { status: "rejected" | "error"; error: string; errorCode: string; jewellery?: unknown };

function errorBody(error: AgentError): ErrorPayload {
  const details = error.details as { analysis?: unknown } | undefined;
  return {
    status: error.httpStatus === 422 ? "rejected" : "error",
    error: error.message,
    errorCode: error.code,
    ...(details?.analysis ? { jewellery: details.analysis } : {}),
  };
}

const STORAGE_MESSAGE = "Image storage is temporarily unavailable. Please try again shortly.";

function logStorageError(context: string, error: StorageError) {
  // Messages are generic by construction (no keys, bucket names or credentials).
  console.error(`[api/generate] ${context}: storage ${error.code} — ${error.message}`);
}

/** Client-safe error payload + HTTP status for any failure. */
function publicError(error: unknown): { body: ErrorPayload; status: number } {
  if (error instanceof StorageError) {
    logStorageError("run", error);
    return { body: { status: "error", error: STORAGE_MESSAGE, errorCode: "storage_unavailable" }, status: 503 };
  }
  const agentError = toAgentError(error, "generation_failed", "Jewellery photography");
  if (agentError.httpStatus >= 500) {
    console.error(`[api/generate] ${agentError.code}: ${agentError.message}`);
  }
  return { body: errorBody(agentError), status: agentError.httpStatus };
}

function json(body: object, status: number) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function failureFor(error: unknown, signal: AbortSignal, jewelleryType?: string): GenerationFailure {
  if (signal.aborted) return { status: "cancelled", code: "client_disconnected", message: "The request was cancelled.", jewelleryType };
  if (error instanceof StorageError) {
    return { status: "failed", code: `storage_${error.code}`, message: error.message, jewelleryType };
  }
  const agentError = toAgentError(error, "generation_failed", "Jewellery photography");
  return {
    status: agentError.httpStatus === 422 ? "rejected" : "failed",
    code: agentError.code,
    message: agentError.message,
    jewelleryType,
  };
}

/** Strip any client-supplied directory parts and cap the length before storing a name. */
function cleanFileName(name: string): string {
  return (path.basename(name.replace(/\\/g, "/")).replace(/[\u0000-\u001f]/g, "").trim() || "upload").slice(0, 200);
}

function slugFor(jewelleryType: string | undefined): string {
  return (jewelleryType ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "jewellery";
}

/** Delete objects without throwing. Returns true when every delete succeeded. */
async function deleteQuietly(store: ImageStore, keys: string[], generationId: string): Promise<boolean> {
  const results = await Promise.allSettled(keys.map((key) => store.delete(key)));
  const failed = results.filter((r) => r.status === "rejected").length;
  if (failed) console.error(`[api/generate] could not delete ${failed} object(s) for generation ${generationId}`);
  return failed === 0;
}

type StoredGenerated = {
  key: string;
  mimeType: AllowedMimeType;
  /** Presigned GET URLs (15 minutes). */
  previewUrl: string;
  downloadUrl: string;
};

type Run = {
  userId: string;
  generationId: string;
  originalKey: string;
  fileName: string;
  reference: ImageInput;
  signal: AbortSignal;
};

/** What gets recorded in MongoDB on success: metadata only, never image bytes. */
function outcomeFor(result: AgentResult): GenerationOutcome {
  return {
    jewelleryType: result.analysis.jewelleryType,
    models: result.models,
    metadata: {
      qualityStatus: result.status,
      failedChecks: result.verification.failedChecks,
      timingsMs: result.timingsMs,
    },
  };
}

export function createGenerateHandler({ authenticate, recorder, store, runAgent = streamJewelleryAgent }: GenerateDeps) {
  /** Validate, upload and record the generated image; return short-lived URLs for it. */
  async function storeGenerated(run: Run, image: GeneratedImage, jewelleryType?: string): Promise<StoredGenerated> {
    // Trust the bytes, not the provider's declared type, and refuse truncated output.
    const mimeType = verifiedImageMime(image.data);
    if (!mimeType) {
      throw new AgentError("generation_failed", "The generated image was incomplete. Please try again.", 502);
    }
    const key = newImageKey("generated", run.userId, mimeType);
    await store.put(key, image.data, mimeType);
    try {
      await recorder.generatedStored(run.generationId, { key, mimeType, bytes: image.data.length }, image.model);
    } catch (error) {
      // Unrecorded objects would be orphans: remove before failing.
      console.error("[api/generate] could not record generated image:", error instanceof Error ? error.message : error);
      await deleteQuietly(store, [key], run.generationId);
      throw new AgentError("generation_failed", "We couldn't save your photo. Please try again.", 503);
    }
    const [previewUrl, downloadUrl] = await Promise.all([
      store.signedUrl(key),
      store.signedUrl(key, { downloadName: `gehnaframe-${slugFor(jewelleryType)}.${extensionFor(mimeType)}` }),
    ]);
    return { key, mimeType, previewUrl, downloadUrl };
  }

  async function completeBody(run: Run, result: AgentResult, generated: StoredGenerated) {
    // Development only: keep the existing local copy + JSON report in output/.
    const output =
      process.env.NODE_ENV === "development"
        ? await saveRunArtifacts(result, { source: run.fileName }).then(
            ({ imagePath, reportPath }) => ({ imagePath, reportPath }),
            () => undefined,
          )
        : undefined;
    return {
      ...buildReport(result, run.fileName),
      generationId: run.generationId,
      mimeType: generated.mimeType,
      /** Presigned preview URL (expires in 15 minutes). No base64. */
      image: generated.previewUrl,
      downloadUrl: generated.downloadUrl,
      ...(output ? { output } : {}),
    };
  }

  /**
   * Run the existing agent, storing the generated image in S3 as soon as it
   * exists. `emit` receives client events; resolves with the final report.
   * On failure, deletes the run's objects unless the user already received an image.
   */
  async function execute(run: Run, emit: (event: object) => void) {
    let jewelleryType: string | undefined;
    let generated: StoredGenerated | undefined;
    try {
      for await (const event of runAgent(run.reference, { signal: run.signal })) {
        switch (event.type) {
          case "progress":
          case "retrying":
            emit(event);
            break;
          case "analysis":
            jewelleryType = event.analysis.jewelleryType;
            void recorder.analysed(run.generationId, jewelleryType);
            emit({ type: "analysis", jewellery: event.analysis });
            break;
          case "plan":
            emit({ type: "plan", photographyPlan: event.plan });
            break;
          case "image":
            generated = await storeGenerated(run, event.image, jewelleryType);
            emit({
              type: "image",
              generationId: run.generationId,
              image: generated.previewUrl,
              downloadUrl: generated.downloadUrl,
              mimeType: generated.mimeType,
              model: event.image.model,
            });
            break;
          case "complete": {
            generated ??= await storeGenerated(run, event.result.image, jewelleryType);
            const body = await completeBody(run, event.result, generated);
            await recorder.succeeded(run.generationId, outcomeFor(event.result));
            return body;
          }
        }
      }
      throw new AgentError("config_error", "Agent finished without a result.", 500);
    } catch (error) {
      const imagesDeleted = generated ? false : await deleteQuietly(store, [run.originalKey], run.generationId);
      await recorder.failed(run.generationId, failureFor(error, run.signal, jewelleryType), { imagesDeleted });
      throw error;
    }
  }

  /**
   * Stream NDJSON events so the client can show progress and display the image
   * as soon as it is generated and stored, while quality verification finishes.
   *
   *   {"type":"progress","step":"analysing"|"planning"|"generating"|"verifying"}
   *   {"type":"retrying","step":…,"attempt":1,"delayMs":3000}   (provider overloaded; still trying)
   *   {"type":"analysis","jewellery":{…}}
   *   {"type":"plan","photographyPlan":{…}}
   *   {"type":"image","generationId":"…","image":"<presigned URL>","downloadUrl":"<presigned URL>","mimeType":"image/png","model":"…"}
   *   {"type":"complete", …full report}
   *   {"type":"error","status":"rejected"|"error","error":"…","errorCode":"…"}
   */
  function streamResponse(run: Run) {
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        const send = (event: object) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        try {
          send({ type: "complete", ...(await execute(run, send)) });
        } catch (error) {
          if (!run.signal.aborted) send({ type: "error", ...publicError(error).body });
        } finally {
          controller.close();
        }
      },
    });
    return new Response(body, {
      headers: { "Content-Type": `${NDJSON}; charset=utf-8`, "Cache-Control": "no-store" },
    });
  }

  /**
   * POST /api/generate — multipart/form-data with one `image` field
   * (JPEG, PNG or WebP, ≤ 8 MB, verified from the file contents). Other form
   * fields are ignored; the agent detects the jewellery type itself.
   *
   * Requires a signed-in user (401). The original and generated images are
   * stored privately in S3 under the user's id; MongoDB keeps only their keys.
   * Responses carry 15-minute presigned URLs, never base64 image data.
   *
   * Send `Accept: application/x-ndjson` to receive streamed progress events;
   * otherwise a single JSON response is returned when the run completes.
   */
  return async function POST(request: Request) {
    let user: { userId: string } | null;
    try {
      user = await authenticate(request);
    } catch (error) {
      console.error("[api/generate] session check failed:", error instanceof Error ? error.message : error);
      return json({ status: "error", error: "We couldn't verify your session. Please try again.", errorCode: "auth_unavailable" }, 503);
    }
    if (!user) {
      return json({ status: "error", error: "Please sign in to create images.", errorCode: "unauthorized" }, 401);
    }

    // Reject obviously oversized bodies before buffering them.
    const declaredLength = Number(request.headers.get("content-length"));
    if (declaredLength > MAX_UPLOAD_BYTES + MULTIPART_OVERHEAD_BYTES) {
      return json(errorBody(new AgentError("file_too_large", `Image must be ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB or smaller.`, 413)), 413);
    }

    try {
      if ((await recorder.activeRuns(user.userId)) >= MAX_ACTIVE_RUNS) {
        return json(
          { status: "error", error: "You already have photoshoots in progress. Please wait for them to finish.", errorCode: "too_many_requests" },
          429,
        );
      }
    } catch (error) {
      console.error("[api/generate] active-run check failed:", error instanceof Error ? error.message : error);
      return json({ status: "error", error: "We couldn't start your photoshoot. Please try again.", errorCode: "storage_unavailable" }, 503);
    }

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return json(errorBody(new AgentError("invalid_upload", "Send the jewellery image as multipart/form-data.", 400)), 400);
    }

    const files = form.getAll("image").filter((value): value is File => value instanceof File);
    if (files.length !== 1) {
      return json(errorBody(new AgentError("invalid_upload", "Upload exactly one jewellery image in the `image` field.", 400)), 400);
    }
    const file = files[0];
    const fileName = cleanFileName(file.name);

    let reference: ImageInput & { mimeType: AllowedMimeType };
    try {
      loadAgentConfig();
      const data = Buffer.from(await file.arrayBuffer());
      reference = { data, mimeType: validateUpload(data, file.type, fileName) };
    } catch (error) {
      const { body, status } = publicError(error);
      return json(body, status);
    }

    // Store the original (unchanged bytes) before any AI call.
    const originalKey = newImageKey("original", user.userId, reference.mimeType);
    try {
      await store.put(originalKey, reference.data, reference.mimeType);
    } catch (error) {
      const { body, status } = publicError(error);
      return json(body, status);
    }

    let generationId: string;
    try {
      generationId = await recorder.start({
        userId: user.userId,
        fileName,
        original: { key: originalKey, mimeType: reference.mimeType, bytes: reference.data.length },
      });
    } catch (error) {
      console.error("[api/generate] could not create generation record:", error instanceof Error ? error.message : error);
      await deleteQuietly(store, [originalKey], "(unrecorded)");
      return json({ status: "error", error: "We couldn't start your photoshoot. Please try again.", errorCode: "storage_unavailable" }, 503);
    }

    const run: Run = { userId: user.userId, generationId, originalKey, fileName, reference, signal: request.signal };

    if (request.headers.get("accept")?.includes(NDJSON)) {
      return streamResponse(run);
    }

    try {
      return json(await execute(run, () => {}), 200);
    } catch (error) {
      const { body, status } = publicError(error);
      return json(body, status);
    }
  };
}
