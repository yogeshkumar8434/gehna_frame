import path from "node:path";
import { NextResponse } from "next/server";
import { imageSizeEnv, loadAgentConfig, MAX_UPLOAD_BYTES, primaryImageModel, validateUpload, type AllowedMimeType } from "@/lib/agent/config";
import { AgentError, toAgentError } from "@/lib/agent/errors";
import { streamJewelleryAgent, type AgentResult } from "@/lib/agent/jewellery-agent";
import {
  DEFAULT_PHOTO_FORMAT,
  isJewelleryCategoryId,
  isPhotoFormatId,
  type JewelleryCategoryId,
  type PhotoFormatId,
} from "@/lib/agent/photo-options";
import { buildReport, saveRunArtifacts } from "@/lib/agent/report";
import { DEFAULT_STYLE_ID, isStyleId, STYLE_IDS, type StyleId } from "@/lib/agent/photography-styles";
import type { GeneratedImage, ImageInput } from "@/lib/agent/schemas";
import type { GenerationFailure, GenerationOutcome, GenerationRecorder } from "@/lib/db/generation-types";
import { imageDimensions, verifiedImageMime } from "@/lib/storage/image-integrity";
import { estimateImageCostUsd } from "@/lib/monitoring/ai-costs";
import { extensionFor, newImageKey, previewKeyFor } from "@/lib/storage/image-keys";
import { StorageError, type ImageStore } from "@/lib/storage/types";
import { logger } from "@/lib/logger";
import { runWithTelemetry } from "@/lib/posthog/context";
import { captureServerEvent } from "@/lib/posthog/server";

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
  /** Credit billing. When omitted, generation is free (tests / local tools). */
  credits?: CreditGate;
  /** Remote kill switch (PostHog flag "pause-generation"). When omitted, never paused. */
  isPaused?: (userId: string) => Promise<boolean>;
  /** Store a small WebP preview next to the photo (src/lib/storage/previews.ts). Never throws; false if skipped. */
  makePreview?: (store: ImageStore, generatedKey: string, data: Buffer) => Promise<boolean>;
  /** Put the shop's logo bottom-right (src/lib/branding/service.ts). Never throws; returns the input when there is no logo. */
  brand?: (userId: string, data: Buffer, position?: "bottom-right" | "bottom-left") => Promise<{ data: Buffer; branded: boolean }>;
  /**
   * Burn the GehnaFrame watermark into a photo paid for with free credits
   * (src/lib/branding/watermark.ts). MUST throw on failure, so a free photo
   * never goes out clean (the run fails and the credit is refunded).
   */
  watermark?: (data: Buffer) => Promise<Buffer>;
};

/**
 * Credits for photos. Charged once the run is recorded (before any AI call) and
 * refunded automatically when no photo is delivered.
 */
export type CreditGate = {
  /** Credits one photo costs. */
  cost: number;
  balance(userId: string): Promise<number>;
  /**
   * Atomically spend `cost`; `ok: false` when the balance is too low. Idempotent per generation.
   * `free: true` when free sign-up credits paid for it (the photo gets watermarked);
   * `freeBalance` is how many free credits are left.
   */
  charge(userId: string, generationId: string): Promise<ChargeResult>;
  /** Give the credits back. Idempotent; returns the new balance, or null if nothing was charged. */
  refund(userId: string, generationId: string): Promise<number | null>;
};

export type ChargeResult = { ok: boolean; balance: number; free?: boolean; freeBalance?: number };

const OUT_OF_CREDITS = "You're out of credits. Add credits to keep creating.";

function outOfCredits(balance: number) {
  return json({ status: "error", error: OUT_OF_CREDITS, errorCode: "insufficient_credits", balance }, 402);
}

/** In-progress runs allowed per user at once. */
export const MAX_ACTIVE_RUNS = 2;
/** Allowance for multipart framing on top of the image itself. */
const MULTIPART_OVERHEAD_BYTES = 512 * 1024;

const NDJSON = "application/x-ndjson";
/** Keep-alive interval for the progress stream (well under Cloudflare's ~100s idle limit). */
const HEARTBEAT_MS = 15_000;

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
  logger.error("api/generate", `${context}: storage ${error.code}`, error, { storage_code: error.code });
}

/** Client-safe error payload + HTTP status for any failure. */
function publicError(error: unknown): { body: ErrorPayload; status: number } {
  if (error instanceof StorageError) {
    logStorageError("run", error);
    return { body: { status: "error", error: STORAGE_MESSAGE, errorCode: "storage_unavailable" }, status: 503 };
  }
  const agentError = toAgentError(error, "generation_failed", "Jewellery photography");
  if (agentError.httpStatus >= 500) {
    logger.error("api/generate", agentError.code, agentError, { error_code: agentError.code, http_status: agentError.httpStatus });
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
  if (failed) logger.error("api/generate", `could not delete ${failed} object(s) for generation ${generationId}`, new Error("S3 delete failed"), { generation_id: generationId });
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
  style: StyleId;
  format: PhotoFormatId;
  category: JewelleryCategoryId | undefined;
  /** Stamp the shop logo on the photo (on by default; the studio can turn it off per photo). */
  useLogo: boolean;
  signal: AbortSignal;
  /** Balance after this run was charged (undefined when billing is off). */
  balance?: number;
  /** Free credits left after the charge (undefined when billing is off). */
  freeBalance?: number;
  /** Paid for with free credits: the photo carries the GehnaFrame watermark. */
  watermark: boolean;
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

export function createGenerateHandler({ authenticate, recorder, store, runAgent = streamJewelleryAgent, credits, isPaused, makePreview, brand, watermark }: GenerateDeps) {
  /** Refund a run that delivered no photo. Never throws; returns the new balance if known. */
  async function refundQuietly(run: Run): Promise<number | undefined> {
    if (!credits || run.balance === undefined) return undefined;
    try {
      return (await credits.refund(run.userId, run.generationId)) ?? undefined;
    } catch (error) {
      logger.error("api/generate", `refund failed for generation ${run.generationId}`, error);
      return undefined;
    }
  }

  /** Resolution, fallback and cost facts for analytics. No image content, URLs or personal data. */
  function outputTelemetry(image: GeneratedImage, run: Run) {
    const requested = imageSizeEnv();
    const size = imageDimensions(image.data);
    const longEdge = size ? Math.max(size.width, size.height) : null;
    // 2K output has a long edge of about 2048 px (1K about 1024, 4K about 4096).
    const expected = { "512": 512, "1K": 1024, "2K": 2048, "4K": 4096 }[requested];
    if (longEdge !== null && longEdge < expected * 0.75) {
      logger.warn("api/generate", `image smaller than requested ${requested}: ${size!.width}x${size!.height} from ${image.model}`);
    }
    return {
      image_size_requested: requested,
      output_width: size?.width ?? null,
      output_height: size?.height ?? null,
      output_bytes: image.data.length,
      fallback_used: image.model !== primaryImageModel(),
      credits_charged: run.balance === undefined ? 0 : 1,
      watermarked: run.watermark,
      estimated_cost_usd: estimateImageCostUsd(image.model),
    };
  }

  const creditsInfo = (run: Run) =>
    run.balance === undefined
      ? {}
      : { credits: { balance: run.balance, ...(run.freeBalance !== undefined ? { freeBalance: run.freeBalance } : {}), watermarked: run.watermark } };

  /** Validate, upload and record the generated image; return short-lived URLs for it. */
  async function storeGenerated(run: Run, image: GeneratedImage, jewelleryType?: string): Promise<StoredGenerated> {
    // The shop logo is composited onto the pixels (not drawn by the AI), so the jewellery itself is untouched.
    // On free photos the GehnaFrame logo takes the bottom-right corner, so the shop logo moves to bottom-left.
    let data = run.useLogo && brand ? (await brand(run.userId, image.data, run.watermark ? "bottom-left" : "bottom-right")).data : image.data;
    // Free-credit photos: the watermark goes on last, over everything. Never skipped silently.
    if (run.watermark) {
      if (!watermark) throw new AgentError("config_error", "Watermarking is not configured.", 500);
      try {
        data = await watermark(data);
      } catch (error) {
        logger.error("api/generate", "watermark failed", error);
        throw new AgentError("generation_failed", "We couldn't finish your photo. Your credit has been returned, please try again.", 502);
      }
    }
    // Trust the bytes, not the provider's declared type, and refuse truncated output.
    const mimeType = verifiedImageMime(data);
    if (!mimeType) {
      throw new AgentError("generation_failed", "The generated image was incomplete. Please try again.", 502);
    }
    const key = newImageKey("generated", run.userId, mimeType);
    await store.put(key, data, mimeType);
    try {
      await recorder.generatedStored(run.generationId, { key, mimeType, bytes: data.length, ...(run.watermark ? { watermarked: true } : {}) }, image.model);
    } catch (error) {
      // Unrecorded objects would be orphans: remove before failing.
      logger.error("api/generate", "could not record generated image", error);
      await deleteQuietly(store, [key], run.generationId);
      throw new AgentError("generation_failed", "We couldn't save your photo. Please try again.", 503);
    }
    // A small WebP for showing on screen (fast on phones); the download is always the original.
    const previewKey = makePreview ? previewKeyFor(key) : null;
    const hasPreview = previewKey ? await makePreview!(store, key, data) : false;
    const [previewUrl, downloadUrl] = await Promise.all([
      store.signedUrl(hasPreview && previewKey ? previewKey : key, { stable: true }),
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
  function execute(run: Run, emit: (event: object) => void) {
    // AI calls and errors inside the run are attributed to this user and generation.
    return runWithTelemetry({ distinctId: run.userId, traceId: run.generationId }, () => executeRun(run, emit));
  }

  async function executeRun(run: Run, emit: (event: object) => void) {
    const startedAt = Date.now();
    let jewelleryType: string | undefined;
    let generated: StoredGenerated | undefined;
    try {
      for await (const event of runAgent(run.reference, { signal: run.signal, style: run.style, format: run.format, category: run.category })) {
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
              ...creditsInfo(run),
            });
            break;
          case "complete": {
            generated ??= await storeGenerated(run, event.result.image, jewelleryType);
            const body = await completeBody(run, event.result, generated);
            await recorder.succeeded(run.generationId, outcomeFor(event.result));
            captureServerEvent(run.userId, "photo_generation_completed", {
              generation_id: run.generationId,
              style: run.style,
              format: run.format,
              type: jewelleryType ?? run.category ?? "unknown",
              duration_ms: Date.now() - startedAt,
              image_model: event.result.image.model,
              ...outputTelemetry(event.result.image, run),
            });
            return { ...body, ...creditsInfo(run) };
          }
        }
      }
      throw new AgentError("config_error", "Agent finished without a result.", 500);
    } catch (error) {
      const imagesDeleted = generated ? false : await deleteQuietly(store, [run.originalKey], run.generationId);
      const failure = failureFor(error, run.signal, jewelleryType);
      await recorder.failed(run.generationId, failure, { imagesDeleted });
      // No photo delivered → no charge.
      let refunded = false;
      if (!generated) {
        const balance = await refundQuietly(run);
        if (balance !== undefined) run.balance = balance;
        refunded = balance !== undefined;
        // A free photo's refund gives the free credit back.
        if (refunded && run.watermark && run.freeBalance !== undefined && credits) run.freeBalance += credits.cost;
      }
      captureServerEvent(run.userId, "photo_generation_failed", {
        generation_id: run.generationId,
        style: run.style,
        format: run.format,
        error_code: failure.code,
        outcome: failure.status,
        duration_ms: Date.now() - startedAt,
        image_size_requested: imageSizeEnv(),
        credits_refunded: refunded ? 1 : 0,
      });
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
   *   {"type":"heartbeat"}   (every 15s while working; clients ignore it)
   */
  function streamResponse(run: Run) {
    const encoder = new TextEncoder();
    const body = new ReadableStream<Uint8Array>({
      async start(controller) {
        let open = true;
        const send = (event: object) => {
          if (!open) return;
          try {
            controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
          } catch {
            open = false; // the client went away; the run is cancelled via run.signal
          }
        };
        // Proxies (Cloudflare: ~100s) drop connections that stay silent. Image
        // generation can be quiet for longer, so send a tiny line regularly.
        const heartbeat = setInterval(() => send({ type: "heartbeat" }), HEARTBEAT_MS);
        try {
          send({ type: "complete", ...(await execute(run, send)) });
        } catch (error) {
          if (!run.signal.aborted) send({ type: "error", ...publicError(error).body, ...creditsInfo(run) });
        } finally {
          clearInterval(heartbeat);
          open = false;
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
   * (JPEG, PNG or WebP, ≤ 8 MB, verified from the file contents) and an
   * optional `style` field (one of STYLE_IDS; default "modern_elegant"). The
   * agent detects the jewellery type itself; other fields are ignored.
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
      logger.error("api/generate", "session check failed", error);
      return json({ status: "error", error: "We couldn't verify your session. Please try again.", errorCode: "auth_unavailable" }, 503);
    }
    if (!user) {
      return json({ status: "error", error: "Please sign in to create images.", errorCode: "unauthorized" }, 401);
    }

    // Emergency stop, checked before anything is uploaded or charged. Fails open (not paused).
    if (isPaused && (await isPaused(user.userId).catch(() => false))) {
      return json(
        { status: "error", error: "Photo creation is paused for a short while. No credits were used, so please try again soon.", errorCode: "generation_paused" },
        503,
      );
    }

    // Reject obviously oversized bodies before buffering them.
    const declaredLength = Number(request.headers.get("content-length"));
    if (declaredLength > MAX_UPLOAD_BYTES + MULTIPART_OVERHEAD_BYTES) {
      return json(errorBody(new AgentError("file_too_large", `Image must be ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB or smaller.`, 413)), 413);
    }

    // Cheap early check so an empty balance doesn't upload anything.
    if (credits) {
      try {
        const balance = await credits.balance(user.userId);
        if (balance < credits.cost) return outOfCredits(balance);
      } catch (error) {
        logger.error("api/generate", "credit check failed", error);
        return json({ status: "error", error: "We couldn't check your credits. Please try again.", errorCode: "billing_unavailable" }, 503);
      }
    }

    try {
      if ((await recorder.activeRuns(user.userId)) >= MAX_ACTIVE_RUNS) {
        return json(
          { status: "error", error: "You already have photoshoots in progress. Please wait for them to finish.", errorCode: "too_many_requests" },
          429,
        );
      }
    } catch (error) {
      logger.error("api/generate", "active-run check failed", error);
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

    const styleField = form.get("style");
    const style: StyleId | null =
      styleField === null || styleField === "" ? DEFAULT_STYLE_ID : isStyleId(styleField) ? styleField : null;
    if (!style) {
      return json(
        errorBody(new AgentError("invalid_style", `Choose a valid photography style (${STYLE_IDS.join(", ")}).`, 400)),
        400,
      );
    }

    // Optional: output size and jewellery type. Unknown values fall back to defaults.
    const formatField = form.get("format");
    const format: PhotoFormatId = isPhotoFormatId(formatField) ? formatField : DEFAULT_PHOTO_FORMAT;
    const categoryField = form.get("category");
    const category = isJewelleryCategoryId(categoryField) && categoryField !== "other" ? categoryField : undefined;
    const useLogo = form.get("useLogo") !== "0";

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
        style,
        format,
        category: category ?? null,
      });
    } catch (error) {
      logger.error("api/generate", "could not create generation record", error);
      await deleteQuietly(store, [originalKey], "(unrecorded)");
      return json({ status: "error", error: "We couldn't start your photoshoot. Please try again.", errorCode: "storage_unavailable" }, 503);
    }

    const run: Run = { userId: user.userId, generationId, originalKey, fileName, reference, style, format, category, useLogo, signal: request.signal, watermark: false };

    // Reserve the credits atomically (a concurrent run may have spent them since the early check).
    if (credits) {
      let charged: ChargeResult;
      try {
        charged = await credits.charge(user.userId, generationId);
      } catch (error) {
        logger.error("api/generate", "credit charge failed", error);
        await recorder.failed(generationId, { status: "failed", code: "billing_unavailable", message: "Credit charge failed." }, {
          imagesDeleted: await deleteQuietly(store, [originalKey], generationId),
        });
        return json({ status: "error", error: "We couldn't check your credits. Please try again.", errorCode: "billing_unavailable" }, 503);
      }
      if (!charged.ok) {
        await recorder.failed(generationId, { status: "failed", code: "insufficient_credits", message: OUT_OF_CREDITS }, {
          imagesDeleted: await deleteQuietly(store, [originalKey], generationId),
        });
        return outOfCredits(charged.balance);
      }
      run.balance = charged.balance;
      run.freeBalance = charged.freeBalance;
      run.watermark = charged.free === true;
    }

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
