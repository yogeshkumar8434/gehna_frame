import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import type { GenerateContentParameters, GenerateContentResponse } from "@google/genai";
import { MAX_UPLOAD_BYTES, validateUpload, type AgentConfig } from "./config";
import { AgentError } from "./errors";
import { analyseJewellery, assertGeneratable } from "./jewellery-analyzer";
import { runJewelleryAgent, streamJewelleryAgent, type AgentDependencies } from "./jewellery-agent";
import { summariseReport } from "./quality-verifier";
import type { JewelleryAnalysis, PhotographyPlan, QualityReport } from "./schemas";
import { generateJewelleryImage, type ImageGenerationClient } from "@/lib/gemini/image-generator";
import { orderByHealth, resetModelHealth } from "@/lib/gemini/model-health";
import type { StructuredRunner } from "@/lib/gemini/vision-model";

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(32),
]);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]);

const config: AgentConfig = {
  apiKey: "test-key",
  visionModel: "vision-test",
  imageModel: "image-test",
  minConfidence: 0.6,
  visionTimeoutMs: 1000,
  imageTimeoutMs: 1000,
  maxRetries: 0,
  visionFallbackModels: [],
  imageFallbackModels: [],
  // No retry waits in unit tests unless a test opts in.
  retryBudgetMs: { analysis: 0, planning: 0, generation: 0, verification: 0 },
};

const analysis: JewelleryAnalysis = {
  isJewellery: true,
  jewelleryType: "kundan choker necklace",
  jewelleryDescription: "A gold kundan choker with green drops.",
  metalColour: "yellow gold",
  gemstoneDetails: "about 20 white kundan stones, 7 green bead drops",
  designDetails: "symmetrical floral motifs, bezel-set kundan",
  visibleComponents: ["choker band", "bead drops"],
  wornOnBodyArea: "neck and collarbone",
  confidence: 0.92,
  rejectionReason: null,
};

const plan: PhotographyPlan = {
  aesthetic: "heritage bridal editorial",
  modelStyling: "adult Indian model, warm skin tone, hair tied back",
  bodyArea: "neck and collarbone",
  cameraAngle: "slight 15-degree side angle",
  cameraDistance: "close-up, 100mm macro",
  composition: "choker centred in upper third",
  wardrobe: "deep maroon silk blouse with a modest neckline",
  background: "soft warm beige",
  lighting: "large softbox key, gentle fill",
  focusAndDepthOfField: "focus on central motif, f/8",
  rationale: "Heritage piece suits warm bridal styling.",
  imagePrompt: "A macro close-up photograph of an Indian bride wearing the reference choker.",
};

function report(failing: Array<keyof QualityReport["checks"]> = []): QualityReport {
  const check = (key: keyof QualityReport["checks"]) => ({
    pass: !failing.includes(key),
    reason: failing.includes(key) ? "mismatch" : "ok",
  });
  return {
    checks: {
      jewelleryRecognisable: check("jewelleryRecognisable"),
      gemstoneCountAndArrangement: check("gemstoneCountAndArrangement"),
      metalColour: check("metalColour"),
      shapePreserved: check("shapePreserved"),
      correctBodyArea: check("correctBodyArea"),
      sharpFocus: check("sharpFocus"),
      closeFraming: check("closeFraming"),
      realisticAnatomy: check("realisticAnatomy"),
      appropriateClothing: check("appropriateClothing"),
      commercialQuality: check("commercialQuality"),
    },
    confidence: "medium",
    summary: "Looks good.",
    issues: [],
  };
}

function runner<T>(value: T | (() => T | Promise<T>)) {
  let calls = 0;
  const r: StructuredRunner<T> & { calls: () => number } = {
    async invoke() {
      calls += 1;
      return typeof value === "function" ? (value as () => T)() : value;
    },
    calls: () => calls,
  };
  return r;
}

function imageResponse(parts: unknown[]): GenerateContentResponse {
  return { candidates: [{ content: { role: "model", parts } }] } as unknown as GenerateContentResponse;
}

function imageClient(response: GenerateContentResponse) {
  const requests: GenerateContentParameters[] = [];
  const client: ImageGenerationClient & { requests: GenerateContentParameters[] } = {
    requests,
    async generateContent(params) {
      requests.push(params);
      return response;
    },
  };
  return client;
}

async function assertAgentError(promise: Promise<unknown>, code: string) {
  await assert.rejects(promise, (error: unknown) => {
    assert.ok(error instanceof AgentError, `expected AgentError, got ${String(error)}`);
    assert.equal(error.code, code);
    return true;
  });
}

describe("upload validation", () => {
  it("accepts real PNG and JPEG bytes and trusts content over the declared type", () => {
    assert.equal(validateUpload(PNG, "image/png", "a.png"), "image/png");
    assert.equal(validateUpload(JPEG, "image/png", "a.png"), "image/jpeg");
  });

  it("rejects unsupported, spoofed, empty and oversized files", () => {
    assert.throws(() => validateUpload(PNG, "image/gif", "a.gif"), { code: "unsupported_file_type" });
    assert.throws(() => validateUpload(Buffer.from("hello"), "image/png", "a.png"), {
      code: "unsupported_file_type",
    });
    assert.throws(() => validateUpload(Buffer.alloc(0), "image/png", "a.png"), { code: "invalid_upload" });
    const big = Buffer.concat([PNG, Buffer.alloc(MAX_UPLOAD_BYTES)]);
    assert.throws(() => validateUpload(big, "image/png", "a.png"), { code: "file_too_large" });
  });
});

describe("jewellery analysis", () => {
  it("rejects non-jewellery and unclear products before generation", () => {
    assert.throws(
      () => assertGeneratable({ ...analysis, isJewellery: false, rejectionReason: "A coffee mug." }, 0.6),
      { code: "not_jewellery", message: "A coffee mug." },
    );
    assert.throws(() => assertGeneratable({ ...analysis, confidence: 0.3 }, 0.6), {
      code: "unclear_product",
    });
    assert.doesNotThrow(() => assertGeneratable(analysis, 0.6));
  });

  it("rejects structurally invalid model output via Zod", async () => {
    const bad = runner({ isJewellery: "yes" } as unknown as JewelleryAnalysis);
    await assertAgentError(analyseJewellery({ data: PNG, mimeType: "image/png" }, bad), "analysis_failed");
  });

  it("does not leak the API key in errors", async () => {
    process.env.GEMINI_API_KEY = "secret-key-123";
    const failing = runner<JewelleryAnalysis>(() => {
      throw new Error("Request failed for key=secret-key-123: 500");
    });
    await assert.rejects(analyseJewellery({ data: PNG, mimeType: "image/png" }, failing), (error: Error) => {
      assert.ok(!error.message.includes("secret-key-123"));
      return true;
    });
    delete process.env.GEMINI_API_KEY;
  });
});

describe("image generation", () => {
  it("requests one 4:5 2K image with the reference and returns the final (non-thought) image", async () => {
    const client = imageClient(
      imageResponse([
        { thought: true, inlineData: { mimeType: "image/png", data: Buffer.from("draft").toString("base64") } },
        { text: "Here is your photo." },
        { inlineData: { mimeType: "image/png", data: Buffer.from("final").toString("base64") } },
      ]),
    );
    const { image, prompt } = await generateJewelleryImage(
      { reference: { data: PNG, mimeType: "image/png" }, analysis, plan, model: "image-test", timeoutMs: 1000, maxRetries: 0 },
      client,
    );

    assert.equal(image.data.toString(), "final");
    assert.equal(image.mimeType, "image/png");
    assert.equal(image.modelText, "Here is your photo.");
    assert.match(prompt, /kundan choker necklace/);
    assert.match(prompt, /Do not redesign/);

    const request = client.requests[0];
    assert.equal(request.model, "image-test");
    assert.equal(request.config?.candidateCount, 1);
    assert.deepEqual(request.config?.imageConfig, { aspectRatio: "4:5", imageSize: "2K" });
    const parts = (request.contents as Array<{ parts: Array<{ inlineData?: { data: string } }> }>)[0].parts;
    assert.equal(parts[1].inlineData?.data, PNG.toString("base64"));
  });

  it("reports blocked responses without an image", async () => {
    const client = imageClient({
      candidates: [{ finishReason: "IMAGE_SAFETY", content: { parts: [] } }],
    } as unknown as GenerateContentResponse);
    await assertAgentError(
      generateJewelleryImage(
        { reference: { data: PNG, mimeType: "image/png" }, analysis, plan, model: "m", timeoutMs: 1000, maxRetries: 0 },
        client,
      ),
      "generation_blocked",
    );
  });
});

describe("image model fallback", () => {
  beforeEach(() => resetModelHealth());

  const ok = imageResponse([{ inlineData: { mimeType: "image/png", data: Buffer.from("fb").toString("base64") } }]);
  function flaky(status: number) {
    const models: string[] = [];
    const client: ImageGenerationClient = {
      async generateContent(params) {
        models.push(params.model);
        if (params.model === "primary") {
          throw Object.assign(new Error('{"error":{"code":503,"message":"high demand"}}'), { status });
        }
        return ok;
      },
    };
    return { client, models };
  }
  const base = { reference: { data: PNG, mimeType: "image/png" }, analysis, plan, timeoutMs: 1000, maxRetries: 0 };

  it("falls back once when the primary model is overloaded", async () => {
    const { client, models } = flaky(503);
    const { image } = await generateJewelleryImage({ ...base, model: "primary", fallbackModels: ["backup"] }, client);
    assert.deepEqual(models, ["primary", "backup"]);
    assert.equal(image.model, "backup");
  });

  it("does not retry an overloaded model that has a fallback", async () => {
    const attempts: Array<number | undefined> = [];
    const client: ImageGenerationClient = {
      async generateContent(params) {
        attempts.push(params.config?.httpOptions?.retryOptions?.attempts);
        if (params.model === "primary") throw Object.assign(new Error("high demand"), { status: 503 });
        return ok;
      },
    };
    await generateJewelleryImage({ ...base, maxRetries: 2, model: "primary", fallbackModels: ["backup"] }, client);
    assert.deepEqual(attempts, [1, 3]);
  });

  it("skips a recently overloaded model on the next request", async () => {
    const first = flaky(503);
    await generateJewelleryImage({ ...base, model: "primary", fallbackModels: ["backup"] }, first.client);
    const second = flaky(503);
    await generateJewelleryImage({ ...base, model: "primary", fallbackModels: ["backup"] }, second.client);
    assert.deepEqual(second.models, ["backup"]);
    assert.deepEqual(orderByHealth(["primary", "backup"], Date.now() + 10 * 60_000), ["primary", "backup"]);
  });

  it("moves to the next model when a model rejects the 2K setting", async () => {
    const models: string[] = [];
    const client: ImageGenerationClient = {
      async generateContent(params) {
        models.push(params.model);
        if (params.model === "primary") throw Object.assign(new Error("Image size 2K is not supported for this model"), { status: 400 });
        return ok;
      },
    };
    const { image } = await generateJewelleryImage({ ...base, model: "primary", fallbackModels: ["backup"] }, client);
    assert.deepEqual(models, ["primary", "backup"]);
    assert.equal(image.model, "backup");
  });

  it("does not fall back on client errors", async () => {
    const { client, models } = flaky(400);
    await assertAgentError(
      generateJewelleryImage({ ...base, model: "primary", fallbackModels: ["backup"] }, client),
      "generation_failed",
    );
    assert.deepEqual(models, ["primary"]);
  });
});

describe("quality verification", () => {
  it("derives status from individual checks", () => {
    assert.equal(summariseReport(report()).status, "passed");
    const result = summariseReport(report(["metalColour", "closeFraming"]));
    assert.equal(result.status, "needs_review");
    assert.deepEqual(result.failedChecks, ["metalColour", "closeFraming"]);
  });
});

describe("jewellery agent graph", () => {
  function deps<O extends Partial<AgentDependencies> = Record<never, never>>(overrides?: O) {
    return {
      analysisModel: runner(analysis),
      planningModel: runner(plan),
      verificationModel: runner(report(["sharpFocus"])),
      imageClient: imageClient(
        imageResponse([{ inlineData: { mimeType: "image/png", data: Buffer.from("img").toString("base64") } }]),
      ),
      ...(overrides as O),
    };
  }

  it("runs analyse → plan → generate → verify exactly once each", async () => {
    const d = deps();
    const result = await runJewelleryAgent({ data: PNG, mimeType: "image/png" }, { config, deps: d });

    assert.equal(result.status, "needs_review");
    assert.deepEqual(result.verification.failedChecks, ["sharpFocus"]);
    assert.equal(result.analysis.jewelleryType, "kundan choker necklace");
    assert.equal(result.plan.aesthetic, "heritage bridal editorial");
    assert.equal(result.image.data.toString(), "img");
    assert.ok(result.finalPrompt.startsWith(plan.imagePrompt));
    assert.equal(d.analysisModel.calls(), 1);
    assert.equal(d.planningModel.calls(), 1);
    assert.equal(d.verificationModel.calls(), 1);
    assert.equal(d.imageClient.requests.length, 1);
    assert.deepEqual(Object.keys(result.timingsMs).sort(), ["analysis", "generation", "planning", "verification"]);
  });

  it("streams the image before quality verification finishes", async () => {
    let imageSeenBeforeVerificationDone = false;
    let imageSeen = false;
    const d = deps({
      verificationModel: runner<QualityReport>(async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        imageSeenBeforeVerificationDone = imageSeen;
        return report();
      }),
    });
    const order: string[] = [];
    for await (const event of streamJewelleryAgent({ data: PNG, mimeType: "image/png" }, { config, deps: d })) {
      order.push(event.type === "progress" ? `progress:${event.step}` : event.type);
      if (event.type === "image") imageSeen = true;
    }
    assert.deepEqual(order, [
      "progress:analysing",
      "analysis",
      "progress:planning",
      "plan",
      "progress:generating",
      "image",
      "progress:verifying",
      "complete",
    ]);
    assert.equal(imageSeenBeforeVerificationDone, true);
  });

  it("retries an overloaded image step and reports it as a retrying event", async () => {
    let calls = 0;
    const okImage = imageResponse([{ inlineData: { mimeType: "image/png", data: Buffer.from("img").toString("base64") } }]);
    const d = deps({
      imageClient: {
        async generateContent() {
          calls += 1;
          if (calls === 1) throw Object.assign(new Error("high demand"), { status: 503 });
          return okImage;
        },
      } satisfies ImageGenerationClient,
    });
    const retryConfig = { ...config, retryBudgetMs: { ...config.retryBudgetMs, generation: 60_000 } };
    const events: string[] = [];
    for await (const event of streamJewelleryAgent({ data: PNG, mimeType: "image/png" }, { config: retryConfig, deps: d })) {
      if (event.type === "retrying") events.push(`retrying:${event.step}`);
      if (event.type === "image") events.push("image");
    }
    assert.deepEqual(events, ["retrying:generating", "image"]);
    assert.equal(calls, 2);
  });

  it("stops after analysis for non-jewellery uploads", async () => {
    const d = deps({ analysisModel: runner({ ...analysis, isJewellery: false, rejectionReason: "A cat." }) });
    await assertAgentError(
      runJewelleryAgent({ data: PNG, mimeType: "image/png" }, { config, deps: d }),
      "not_jewellery",
    );
    assert.equal(d.planningModel.calls(), 0);
    assert.equal(d.imageClient.requests.length, 0);
  });

  it("returns the image as unverified when verification fails", async () => {
    const d = deps({
      verificationModel: runner<QualityReport>(() => {
        throw new Error("503 high demand");
      }),
    });
    const result = await runJewelleryAgent({ data: PNG, mimeType: "image/png" }, { config, deps: d });
    assert.equal(result.status, "unverified");
    assert.equal(result.verification.report, null);
    assert.match(result.verification.error ?? "", /very busy/);
    assert.equal(result.image.data.toString(), "img");
  });

  it("propagates typed step failures", async () => {
    const d = deps({ imageClient: imageClient(imageResponse([{ text: "no image" }])) });
    await assertAgentError(
      runJewelleryAgent({ data: PNG, mimeType: "image/png" }, { config, deps: d }),
      "generation_failed",
    );
  });
});
