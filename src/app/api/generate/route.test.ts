import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { MAX_UPLOAD_BYTES } from "@/lib/agent/config";
import { AgentError } from "@/lib/agent/errors";
import type { AgentEvent, AgentResult, streamJewelleryAgent } from "@/lib/agent/jewellery-agent";
import type { GenerationFailure, GenerationRecorder, GenerationStart, StoredImage } from "@/lib/db/generation-types";
import { tinyPng } from "@/lib/storage/test-images";
import { StorageError, type ImageStore } from "@/lib/storage/types";
import { createGenerateHandler, MAX_ACTIVE_RUNS, type CreditGate, type GenerateDeps } from "./handler";

// No real Gemini, S3 or MongoDB calls: the agent, store and recorder are fakes.
process.env.GEMINI_API_KEY ??= "test-key";

const USER = "0123456789abcdef01234567";
const GENERATION = "abcdefabcdefabcdefabcdef";

function fakeStore(options: { failPut?: (key: string) => StorageError | undefined } = {}) {
  const objects = new Map<string, { data: Buffer; mimeType: string }>();
  const deleted: string[] = [];
  const store: ImageStore = {
    async put(key, data, mimeType) {
      const error = options.failPut?.(key);
      if (error) throw error;
      if (objects.has(key)) throw new StorageError("conflict", "exists");
      objects.set(key, { data, mimeType });
    },
    async delete(key) {
      deleted.push(key);
      objects.delete(key);
    },
    async exists(key) {
      return objects.has(key);
    },
    async signedUrl(key, { downloadName } = {}) {
      return `https://s3.test/${key}?X-Amz-Expires=900${downloadName ? `&dl=${downloadName}` : ""}`;
    },
  };
  return { store, objects, deleted };
}

function fakeRecorder(options: { active?: number; failStart?: boolean; failGeneratedStored?: boolean } = {}) {
  const log = {
    started: [] as GenerationStart[],
    generated: [] as StoredImage[],
    succeeded: 0,
    failed: [] as { failure: GenerationFailure; imagesDeleted: boolean }[],
  };
  const recorder: GenerationRecorder = {
    async activeRuns() {
      return options.active ?? 0;
    },
    async start(run) {
      if (options.failStart) throw new Error("db down");
      log.started.push(run);
      return GENERATION;
    },
    async analysed() {},
    async generatedStored(_id, image) {
      if (options.failGeneratedStored) throw new Error("db down");
      log.generated.push(image);
    },
    async succeeded() {
      log.succeeded++;
    },
    async failed(_id, failure, { imagesDeleted }) {
      log.failed.push({ failure, imagesDeleted });
    },
  };
  return { recorder, log };
}

const generatedPng = tinyPng(8, 8);

function resultFor(image: Buffer): AgentResult {
  return {
    status: "passed",
    analysis: { jewelleryType: "solitaire ring" },
    plan: {},
    style: { id: "modern_elegant", name: "Modern Elegant" },
    finalPrompt: "prompt",
    image: { data: image, mimeType: "image/png", model: "image-model" },
    verification: { status: "passed", failedChecks: [] },
    models: { vision: "vision-model", image: "image-model" },
    timingsMs: { total: 1 },
  } as unknown as AgentResult;
}

/** Fake agent: analysis → image → complete, or throws at a given point. */
function fakeAgent(options: { image?: Buffer; failBeforeImage?: Error } = {}) {
  const image = options.image ?? generatedPng;
  return (async function* () {
    yield { type: "progress", step: "analysing" } as AgentEvent;
    yield { type: "analysis", analysis: { jewelleryType: "solitaire ring" } } as AgentEvent;
    if (options.failBeforeImage) throw options.failBeforeImage;
    yield { type: "image", image: { data: image, mimeType: "image/png", model: "image-model" }, finalPrompt: "p" } as AgentEvent;
    yield { type: "complete", result: resultFor(image) } as AgentEvent;
  }) as unknown as typeof streamJewelleryAgent;
}

const signedIn = async () => ({ userId: USER });

function upload(file?: File, headers: Record<string, string> = {}) {
  const form = new FormData();
  if (file) form.append("image", file);
  return new Request("http://localhost/api/generate", { method: "POST", body: form, headers });
}

const pngFile = () => new File([new Uint8Array(tinyPng())], "../../My Ring.png", { type: "image/png" });

function setup(deps: Partial<GenerateDeps> = {}, store = fakeStore(), rec = fakeRecorder()) {
  const POST = createGenerateHandler({
    authenticate: signedIn,
    recorder: rec.recorder,
    store: store.store,
    runAgent: fakeAgent(),
    ...deps,
  });
  return { POST, ...store, log: rec.log };
}

async function readEvents(response: Response) {
  return (await response.text())
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line) as Record<string, unknown>);
}

describe("POST /api/generate — auth and limits", () => {
  it("rejects unauthenticated requests before reading or storing anything", async () => {
    const { POST, objects, log } = setup({ authenticate: async () => null });
    const response = await POST(upload(pngFile()));
    assert.equal(response.status, 401);
    assert.equal((await response.json()).errorCode, "unauthorized");
    assert.equal(objects.size, 0);
    assert.equal(log.started.length, 0);
  });

  it("returns 503 when the session cannot be checked", async () => {
    const { POST } = setup({
      authenticate: async () => {
        throw new Error("db down");
      },
    });
    const response = await POST(upload());
    assert.equal(response.status, 503);
    assert.equal((await response.json()).errorCode, "auth_unavailable");
  });

  it("limits concurrent runs per user", async () => {
    const { POST, objects } = setup({}, fakeStore(), fakeRecorder({ active: MAX_ACTIVE_RUNS }));
    const response = await POST(upload(pngFile()));
    assert.equal(response.status, 429);
    assert.equal(objects.size, 0);
  });
});

describe("POST /api/generate — upload validation", () => {
  it("requires exactly one image", async () => {
    const { POST } = setup();
    const response = await POST(upload());
    assert.equal(response.status, 400);
    assert.equal((await response.json()).errorCode, "invalid_upload");
  });

  it("rejects unsupported types and fake extensions by content, storing nothing", async () => {
    const { POST, objects, log } = setup();
    const gif = await POST(upload(new File(["GIF89a"], "x.gif", { type: "image/gif" })));
    assert.equal(gif.status, 415);
    const disguised = await POST(upload(new File(["<html>not an image</html>"], "photo.png", { type: "image/png" })));
    assert.equal(disguised.status, 415);
    assert.equal((await disguised.json()).errorCode, "unsupported_file_type");
    assert.equal(objects.size, 0);
    assert.equal(log.started.length, 0);
  });

  it("rejects images over 8 MB", async () => {
    const { POST, objects } = setup();
    const big = new File([new Uint8Array(Buffer.concat([tinyPng(), Buffer.alloc(MAX_UPLOAD_BYTES)]))], "big.png", { type: "image/png" });
    const response = await POST(upload(big));
    assert.equal(response.status, 413);
    assert.equal((await response.json()).errorCode, "file_too_large");
    assert.equal(objects.size, 0);
    assert.equal(MAX_UPLOAD_BYTES, 8 * 1024 * 1024);
  });

  it("rejects non-multipart bodies", async () => {
    const { POST } = setup();
    const response = await POST(
      new Request("http://localhost/api/generate", { method: "POST", body: "{}", headers: { "content-type": "application/json" } }),
    );
    assert.equal(response.status, 400);
  });
});

describe("POST /api/generate — S3 flow", () => {
  it("stores the original and generated images under the session user and returns URLs, not base64", async () => {
    const { POST, objects, log } = setup();
    const response = await POST(upload(pngFile()));
    assert.equal(response.status, 200);
    const text = await response.text();
    assert.doesNotMatch(text, /data:image|base64/);
    const body = JSON.parse(text);

    const [original] = log.started;
    assert.match(original.original.key, new RegExp(`^originals/${USER}/[0-9a-f-]{36}\\.png$`));
    assert.equal(original.fileName, "My Ring.png", "file name is cleaned and display-only");
    assert.ok(!original.original.key.includes("Ring"), "file name is never part of the key");
    assert.deepEqual(objects.get(original.original.key)?.data, tinyPng(), "original bytes unchanged");

    const [generated] = log.generated;
    assert.match(generated.key, new RegExp(`^generated/${USER}/[0-9a-f-]{36}\\.png$`));
    assert.deepEqual(objects.get(generated.key)?.data, generatedPng, "generated bytes unchanged");
    assert.equal(generated.mimeType, "image/png");

    assert.equal(body.generationId, GENERATION);
    assert.equal(body.image, `https://s3.test/${generated.key}?X-Amz-Expires=900`);
    assert.match(body.downloadUrl, /dl=gehnaframe-solitaire-ring\.png$/);
    assert.equal(log.succeeded, 1);
    assert.equal(log.failed.length, 0);
  });

  it("stamps the shop logo on the stored photo by default, and skips it when the studio sends useLogo=0", async () => {
    const calls: string[] = [];
    const branded = Buffer.concat([generatedPng]); // same valid PNG, distinct object
    const brand = async (userId: string, data: Buffer) => {
      calls.push(userId);
      assert.deepEqual(data, generatedPng, "the AI output is what gets branded");
      return { data: branded, branded: true };
    };
    const on = setup({ brand });
    assert.equal((await on.POST(upload(pngFile()))).status, 200);
    assert.deepEqual(calls, [USER]);
    assert.equal(on.objects.get(on.log.generated[0].key)?.data, branded, "the branded bytes are stored");

    const off = setup({ brand });
    const form = new FormData();
    form.append("image", pngFile());
    form.append("useLogo", "0");
    const response = await off.POST(new Request("http://localhost/api/generate", { method: "POST", body: form }));
    assert.equal(response.status, 200);
    assert.deepEqual(calls, [USER], "not called again when the logo is turned off");
  });

  it("streams the stored image's URL in the image event", async () => {
    const { POST } = setup();
    const events = await readEvents(await POST(upload(pngFile(), { Accept: "application/x-ndjson" })));
    const image = events.find((e) => e.type === "image");
    assert.ok(image);
    assert.match(String(image.image), /^https:\/\/s3\.test\/generated\//);
    assert.equal(image.generationId, GENERATION);
    assert.equal(events.at(-1)?.type, "complete");
  });

  it("deletes the original when the agent rejects or fails before producing an image", async () => {
    const { POST, objects, deleted, log } = setup({
      runAgent: fakeAgent({ failBeforeImage: new AgentError("not_jewellery", "No jewellery found.", 422) }),
    });
    const response = await POST(upload(pngFile()));
    assert.equal(response.status, 422);
    assert.equal(objects.size, 0);
    assert.equal(deleted.length, 1);
    assert.equal(log.failed[0].failure.status, "rejected");
    assert.equal(log.failed[0].imagesDeleted, true);
  });

  it("rejects an incomplete generated image and leaves no objects behind", async () => {
    const truncated = generatedPng.subarray(0, generatedPng.length - 6);
    const { POST, objects, log } = setup({ runAgent: fakeAgent({ image: truncated }) });
    const response = await POST(upload(pngFile()));
    assert.equal(response.status, 502);
    assert.equal(objects.size, 0);
    assert.equal(log.generated.length, 0);
    assert.equal(log.failed[0].failure.code, "generation_failed");
  });

  it("returns a generic 503 when S3 refuses the original upload", async () => {
    const store = fakeStore({ failPut: () => new StorageError("access_denied", "S3 denied the request (check the IAM policy).") });
    const { POST, log } = setup({}, store);
    const response = await POST(upload(pngFile()));
    assert.equal(response.status, 503);
    const body = await response.json();
    assert.equal(body.errorCode, "storage_unavailable");
    assert.doesNotMatch(JSON.stringify(body), /IAM|bucket|originals\//);
    assert.equal(log.started.length, 0);
  });

  it("removes the original if the generation record cannot be created", async () => {
    const { POST, objects, deleted } = setup({}, fakeStore(), fakeRecorder({ failStart: true }));
    const response = await POST(upload(pngFile()));
    assert.equal(response.status, 503);
    assert.equal(objects.size, 0);
    assert.equal(deleted.length, 1);
  });

  it("removes both objects if the generated image cannot be recorded", async () => {
    const { POST, objects, log } = setup({}, fakeStore(), fakeRecorder({ failGeneratedStored: true }));
    const response = await POST(upload(pngFile()));
    assert.equal(response.status, 503);
    assert.doesNotMatch(await response.text(), /db down/);
    assert.equal(objects.size, 0);
    assert.equal(log.failed[0].imagesDeleted, true);
  });

  it("fails cleanly when the generated image upload fails", async () => {
    const store = fakeStore({
      failPut: (key) => (key.startsWith("generated/") ? new StorageError("unavailable", "S3 request failed (SlowDown).") : undefined),
    });
    const { POST, objects, log } = setup({}, store);
    const response = await POST(upload(pngFile()));
    assert.equal(response.status, 503);
    assert.equal(objects.size, 0, "original removed too");
    assert.equal(log.failed[0].failure.code, "storage_unavailable");
  });
});

describe("POST /api/generate — photography style", () => {
  function uploadWithStyle(style?: string) {
    const form = new FormData();
    form.append("image", pngFile());
    if (style !== undefined) form.append("style", style);
    return new Request("http://localhost/api/generate", { method: "POST", body: form });
  }

  function recordingAgent(seen: Array<string | undefined>) {
    const inner = fakeAgent();
    return ((reference: Parameters<typeof streamJewelleryAgent>[0], options?: Parameters<typeof streamJewelleryAgent>[1]) => {
      seen.push(options?.style);
      return inner(reference, options);
    }) as typeof streamJewelleryAgent;
  }

  it("passes the chosen style to the agent and records it", async () => {
    const seen: Array<string | undefined> = [];
    const { POST, log } = setup({ runAgent: recordingAgent(seen) });
    const response = await POST(uploadWithStyle("royal_rajasthan"));
    assert.equal(response.status, 200);
    assert.deepEqual(seen, ["royal_rajasthan"]);
    assert.equal(log.started[0].style, "royal_rajasthan");
  });

  it("defaults to Modern Elegant when no style is sent", async () => {
    const seen: Array<string | undefined> = [];
    const { POST, log } = setup({ runAgent: recordingAgent(seen) });
    assert.equal((await POST(uploadWithStyle())).status, 200);
    assert.deepEqual(seen, ["modern_elegant"]);
    assert.equal(log.started[0].style, "modern_elegant");
  });

  it("passes the chosen photo size and jewellery type to the agent and records them", async () => {
    const seen: Array<{ format?: string; category?: string }> = [];
    const inner = fakeAgent();
    const runAgent = ((reference: Parameters<typeof streamJewelleryAgent>[0], options?: Parameters<typeof streamJewelleryAgent>[1]) => {
      seen.push({ format: options?.format, category: options?.category });
      return inner(reference, options);
    }) as typeof streamJewelleryAgent;
    const { POST, log } = setup({ runAgent });
    const form = new FormData();
    form.append("image", pngFile());
    form.append("format", "story");
    form.append("category", "maang_tikka");
    assert.equal((await POST(new Request("http://localhost/api/generate", { method: "POST", body: form }))).status, 200);
    assert.deepEqual(seen, [{ format: "story", category: "maang_tikka" }]);
    assert.equal(log.started[0].format, "story");
    assert.equal(log.started[0].category, "maang_tikka");
  });

  it("falls back to the catalogue size and no hint for unknown or 'other' values", async () => {
    const seen: Array<{ format?: string; category?: string }> = [];
    const inner = fakeAgent();
    const runAgent = ((reference: Parameters<typeof streamJewelleryAgent>[0], options?: Parameters<typeof streamJewelleryAgent>[1]) => {
      seen.push({ format: options?.format, category: options?.category });
      return inner(reference, options);
    }) as typeof streamJewelleryAgent;
    const { POST } = setup({ runAgent });
    const form = new FormData();
    form.append("image", pngFile());
    form.append("format", "billboard");
    form.append("category", "other");
    assert.equal((await POST(new Request("http://localhost/api/generate", { method: "POST", body: form }))).status, 200);
    assert.deepEqual(seen, [{ format: "catalogue", category: undefined }]);
  });

  it("rejects an unknown style before storing anything", async () => {
    const { POST, objects, log } = setup();
    const response = await POST(uploadWithStyle("vaporwave"));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).errorCode, "invalid_style");
    assert.equal(objects.size, 0);
    assert.equal(log.started.length, 0);
  });
});

/**
 * In-memory credit gate with the same contract as the MongoDB one: `free` of
 * the `start` credits are free sign-up credits, and paid credits are spent first.
 */
function fakeCredits(start: number, cost = 1, free = 0) {
  const state = { balance: start, free, charged: new Map<string, boolean>(), refunded: new Set<string>() };
  const credits: CreditGate = {
    cost,
    async balance() {
      return state.balance;
    },
    async charge(_userId, generationId) {
      if (state.charged.has(generationId)) return { ok: true, balance: state.balance, free: state.charged.get(generationId), freeBalance: state.free };
      if (state.balance < cost) return { ok: false, balance: state.balance };
      const usesFree = state.balance - state.free < cost;
      state.balance -= cost;
      if (usesFree) state.free -= cost;
      state.charged.set(generationId, usesFree);
      return { ok: true, balance: state.balance, free: usesFree, freeBalance: state.free };
    },
    async refund(_userId, generationId) {
      if (!state.charged.has(generationId) || state.refunded.has(generationId)) return null;
      state.balance += cost;
      if (state.charged.get(generationId)) state.free += cost;
      state.refunded.add(generationId);
      return state.balance;
    },
  };
  return { credits, state };
}

/** Watermark spy: marks the bytes so the test can see what was stored. */
function fakeWatermark(options: { fail?: boolean } = {}) {
  const calls: Buffer[] = [];
  const watermark = async (data: Buffer) => {
    calls.push(data);
    if (options.fail) throw new Error("sharp exploded");
    return data; // still a valid PNG; the call itself is what we assert on
  };
  return { watermark, calls };
}

describe("POST /api/generate — credits", () => {
  it("returns 402 with the balance and stores nothing when the user has no credits", async () => {
    const { credits } = fakeCredits(0);
    const { POST, objects, log } = setup({ credits });
    const response = await POST(upload(pngFile()));
    assert.equal(response.status, 402);
    const body = await response.json();
    assert.equal(body.errorCode, "insufficient_credits");
    assert.equal(body.balance, 0);
    assert.equal(objects.size, 0);
    assert.equal(log.started.length, 0);
  });

  it("charges one photo and reports the new balance on success", async () => {
    const { credits, state } = fakeCredits(5);
    const { POST } = setup({ credits });
    const events = await readEvents(await POST(upload(pngFile(), { Accept: "application/x-ndjson" })));
    assert.equal(state.balance, 4);
    const image = events.find((e) => e.type === "image");
    const complete = events.find((e) => e.type === "complete");
    assert.deepEqual(image?.credits, { balance: 4, freeBalance: 0, watermarked: false });
    assert.deepEqual(complete?.credits, { balance: 4, freeBalance: 0, watermarked: false });
  });

  it("refunds the credit when no photo is delivered", async () => {
    const { credits, state } = fakeCredits(2);
    const { POST } = setup({
      credits,
      runAgent: fakeAgent({ failBeforeImage: new AgentError("generation_failed", "Image generation failed.", 502) }),
    });
    const events = await readEvents(await POST(upload(pngFile(), { Accept: "application/x-ndjson" })));
    assert.equal(state.balance, 2);
    const error = events.find((e) => e.type === "error");
    assert.deepEqual(error?.credits, { balance: 2, freeBalance: 0, watermarked: false });
  });

  it("watermarks a photo paid for with free credits and records it", async () => {
    const { credits, state } = fakeCredits(2, 1, 2);
    const wm = fakeWatermark();
    const { POST, log } = setup({ credits, watermark: wm.watermark });
    const events = await readEvents(await POST(upload(pngFile(), { Accept: "application/x-ndjson" })));
    assert.equal(wm.calls.length, 1, "watermark applied once");
    assert.equal(state.balance, 1);
    assert.equal(state.free, 1);
    assert.equal(log.generated[0]?.watermarked, true);
    const complete = events.find((e) => e.type === "complete");
    assert.deepEqual(complete?.credits, { balance: 1, freeBalance: 1, watermarked: true });
  });

  it("never watermarks a photo paid for with paid credits, even when free credits remain", async () => {
    const { credits, state } = fakeCredits(5, 1, 2); // 3 paid + 2 free
    const wm = fakeWatermark();
    const { POST, log } = setup({ credits, watermark: wm.watermark });
    const events = await readEvents(await POST(upload(pngFile(), { Accept: "application/x-ndjson" })));
    assert.equal(wm.calls.length, 0);
    assert.equal(state.free, 2, "free credits untouched");
    assert.equal(log.generated[0]?.watermarked, undefined);
    assert.deepEqual(events.find((e) => e.type === "complete")?.credits, { balance: 4, freeBalance: 2, watermarked: false });
  });

  it("fails and refunds the free credit if the watermark can't be applied (no clean free photo)", async () => {
    const { credits, state } = fakeCredits(1, 1, 1);
    const wm = fakeWatermark({ fail: true });
    const { POST, objects, log } = setup({ credits, watermark: wm.watermark });
    const events = await readEvents(await POST(upload(pngFile(), { Accept: "application/x-ndjson" })));
    assert.equal(events.find((e) => e.type === "image"), undefined, "no photo sent");
    const error = events.find((e) => e.type === "error");
    assert.equal(error?.errorCode, "generation_failed");
    assert.equal(log.generated.length, 0);
    assert.equal(objects.size, 0, "nothing left in storage");
    assert.equal(state.balance, 1);
    assert.equal(state.free, 1, "the free credit came back");
    assert.deepEqual(error?.credits, { balance: 1, freeBalance: 1, watermarked: true });
  });

  it("refuses to deliver a free photo when no watermark is configured", async () => {
    const { credits, state } = fakeCredits(1, 1, 1);
    const { POST, log } = setup({ credits });
    const events = await readEvents(await POST(upload(pngFile(), { Accept: "application/x-ndjson" })));
    assert.equal(events.find((e) => e.type === "error")?.errorCode, "config_error");
    assert.equal(log.generated.length, 0);
    assert.equal(state.free, 1);
  });

  it("refuses the run if credits ran out between the check and the charge", async () => {
    const { credits, state } = fakeCredits(1);
    const racing: CreditGate = {
      ...credits,
      cost: 1,
      async charge(userId, generationId) {
        state.balance = 0; // another tab spent the last credit
        return credits.charge(userId, generationId);
      },
    };
    const { POST, objects, log } = setup({ credits: racing });
    const response = await POST(upload(pngFile()));
    assert.equal(response.status, 402);
    assert.equal(objects.size, 0, "the stored original is removed");
    assert.equal(log.failed[0]?.failure.code, "insufficient_credits");
  });
});
