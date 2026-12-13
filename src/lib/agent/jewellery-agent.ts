import { focusCrop } from "./focus-crop";
import {
  DEFAULT_PHOTO_FORMAT,
  JEWELLERY_CATEGORIES,
  PHOTO_FORMATS,
  type JewelleryCategoryId,
  type PhotoFormat,
  type PhotoFormatId,
} from "./photo-options";
import {
  Annotation,
  END,
  START,
  StateGraph,
  type LangGraphRunnableConfig,
} from "@langchain/langgraph";
import { loadAgentConfig, type AgentConfig } from "./config";
import { AgentError } from "./errors";
import { retryWithinBudget } from "./retry";
import { analyseJewellery, assertGeneratable } from "./jewellery-analyzer";
import { planPhotography } from "./photography-planner";
import { DEFAULT_STYLE_ID, getStyle, type PhotographyStyle, type StyleId } from "./photography-styles";
import { verifyGeneratedImage, type VerificationResult } from "./quality-verifier";
import {
  JewelleryAnalysisSchema,
  PhotographyPlanSchema,
  QualityReportSchema,
  type GeneratedImage,
  type GenerationStatus,
  type ImageInput,
  type JewelleryAnalysis,
  type PhotographyPlan,
  type QualityReport,
} from "./schemas";
import {
  createImageGenerationClient,
  generateJewelleryImage,
  type ImageGenerationClient,
} from "@/lib/gemini/image-generator";
import {
  createStructuredVisionModel,
  type StructuredRunner,
} from "@/lib/gemini/vision-model";

/**
 * GehnaFrame jewellery photography agent.
 *
 * A bounded LangGraph workflow (no loops, no regeneration):
 *
 *   START → analyse_jewellery ──(rejected)──→ END
 *                              └─(ok)→ plan_photography → generate_image → verify_quality → END
 *
 * Each step walks its model fallback chain; if every model is overloaded, the
 * step re-tries the chain with backoff until its time budget
 * (`config.retryBudgetMs`) is spent. Retries are reported as "retrying" events.
 */

export interface AgentDependencies {
  analysisModel: StructuredRunner<JewelleryAnalysis>;
  planningModel: StructuredRunner<PhotographyPlan>;
  verificationModel: StructuredRunner<QualityReport>;
  imageClient: ImageGenerationClient;
}

export function createDefaultDependencies(config: AgentConfig): AgentDependencies {
  return {
    analysisModel: createStructuredVisionModel(
      JewelleryAnalysisSchema,
      "jewellery_analysis",
      config,
      0,
    ),
    // Some creative latitude so plans adapt to each piece rather than converge.
    planningModel: createStructuredVisionModel(
      PhotographyPlanSchema,
      "photography_plan",
      config,
      0.7,
    ),
    verificationModel: createStructuredVisionModel(
      QualityReportSchema,
      "quality_report",
      config,
      0,
    ),
    imageClient: createImageGenerationClient(config.apiKey),
  };
}

const AgentState = Annotation.Root({
  reference: Annotation<ImageInput>,
  style: Annotation<PhotographyStyle>,
  format: Annotation<PhotoFormat>,
  sellerHint: Annotation<string | null>,
  analysis: Annotation<JewelleryAnalysis | undefined>,
  rejection: Annotation<AgentError | undefined>,
  plan: Annotation<PhotographyPlan | undefined>,
  prompt: Annotation<string | undefined>,
  generated: Annotation<GeneratedImage | undefined>,
  verification: Annotation<VerificationResult | undefined>,
  timingsMs: Annotation<Record<string, number>>({
    reducer: (current, update) => ({ ...current, ...update }),
    default: () => ({}),
  }),
});
type State = typeof AgentState.State;

async function timed<T>(fn: () => Promise<T>): Promise<[T, number]> {
  const start = Date.now();
  const value = await fn();
  return [value, Date.now() - start];
}

/** Custom stream event emitted from inside graph nodes. */
type RetryingEvent = { type: "retrying"; step: AgentStep; attempt: number; delayMs: number };

function withRetry<T>(
  step: AgentStep,
  budgetMs: number,
  fn: () => Promise<T>,
  runConfig: LangGraphRunnableConfig | undefined,
  signal?: AbortSignal,
): Promise<T> {
  return retryWithinBudget(fn, {
    budgetMs,
    signal,
    onRetry: ({ attempt, delayMs }) =>
      runConfig?.writer?.({ type: "retrying", step, attempt, delayMs } satisfies RetryingEvent),
  });
}

function required<T>(value: T | undefined, name: string): T {
  if (value === undefined) {
    throw new AgentError("config_error", `Agent state is missing ${name}.`, 500);
  }
  return value;
}

export function buildJewelleryAgentGraph(
  config: AgentConfig,
  deps: AgentDependencies,
  signal?: AbortSignal,
) {
  // Only the caller's abort signal is passed down. Per-call time limits are set
  // on each model in the fallback chain (see createStructuredVisionModel): a
  // shared timeout would also cancel the fallbacks once the primary hangs.
  const vision = { signal };

  return new StateGraph(AgentState)
    .addNode("analyse_jewellery", async (state: State, runConfig?: LangGraphRunnableConfig) => {
      const [analysis, ms] = await timed(() =>
        withRetry(
          "analysing",
          config.retryBudgetMs.analysis,
          () => analyseJewellery(state.reference, deps.analysisModel, vision, state.sellerHint),
          runConfig,
          signal,
        ),
      );
      try {
        assertGeneratable(analysis, config.minConfidence);
        return { analysis, timingsMs: { analysis: ms } };
      } catch (error) {
        if (!(error instanceof AgentError)) throw error;
        return { analysis, rejection: error, timingsMs: { analysis: ms } };
      }
    })
    .addNode("plan_photography", async (state: State, runConfig?: LangGraphRunnableConfig) => {
      const analysis = required(state.analysis, "analysis");
      const [plan, ms] = await timed(() =>
        withRetry(
          "planning",
          config.retryBudgetMs.planning,
          () => planPhotography(state.reference, analysis, state.style, deps.planningModel, vision, state.format),
          runConfig,
          signal,
        ),
      );
      return { plan, timingsMs: { planning: ms } };
    })
    .addNode("generate_image", async (state: State, runConfig?: LangGraphRunnableConfig) => {
      // Object focus: a close-up crop of just the jewellery, for fine detail.
      const focus = await focusCrop(state.reference, state.analysis?.productBox);
      const request = {
        reference: state.reference,
        focus,
        analysis: required(state.analysis, "analysis"),
        plan: required(state.plan, "plan"),
        style: state.style,
        format: state.format,
        model: config.imageModel,
        fallbackModels: config.imageFallbackModels,
        timeoutMs: config.imageTimeoutMs,
        imageSize: config.imageSize,
        maxRetries: config.maxRetries,
        signal,
      };
      const [result, ms] = await timed(() =>
        withRetry(
          "generating",
          config.retryBudgetMs.generation,
          () => generateJewelleryImage(request, deps.imageClient),
          runConfig,
          signal,
        ),
      );
      return {
        generated: result.image,
        prompt: result.prompt,
        timingsMs: { generation: ms },
      };
    })
    .addNode("verify_quality", async (state: State, runConfig?: LangGraphRunnableConfig) => {
      const start = Date.now();
      const generated = required(state.generated, "generated image");
      const analysis = required(state.analysis, "analysis");
      if (!config.features.qualityCheck) {
        return { verification: { status: "skipped", report: null, failedChecks: [] } satisfies VerificationResult, timingsMs: { verification: 0 } };
      }
      let verification: VerificationResult;
      try {
        verification = await withRetry(
          "verifying",
          config.retryBudgetMs.verification,
          () =>
            verifyGeneratedImage(state.reference, generated, analysis, state.style, deps.verificationModel, vision),
          runConfig,
          signal,
        );
      } catch (error) {
        // The image is already paid for — return it rather than discard it.
        if (!(error instanceof AgentError) || signal?.aborted) throw error;
        verification = { status: "unverified", report: null, failedChecks: [], error: error.message };
      }
      return { verification, timingsMs: { verification: Date.now() - start } };
    })
    .addEdge(START, "analyse_jewellery")
    .addConditionalEdges("analyse_jewellery", (state: State) => (state.rejection ? END : "plan_photography"), [
      "plan_photography",
      END,
    ])
    .addEdge("plan_photography", "generate_image")
    .addEdge("generate_image", "verify_quality")
    .addEdge("verify_quality", END)
    .compile();
}

export interface AgentResult {
  status: GenerationStatus;
  analysis: JewelleryAnalysis;
  plan: PhotographyPlan;
  /** The photography style the user chose. */
  style: PhotographyStyle;
  finalPrompt: string;
  image: GeneratedImage;
  verification: VerificationResult;
  models: { vision: string; image: string };
  timingsMs: Record<string, number>;
}

export interface RunAgentOptions {
  config?: AgentConfig;
  deps?: AgentDependencies;
  signal?: AbortSignal;
  /** Photography style chosen by the user. Defaults to Modern Elegant. */
  style?: StyleId;
  /** Output size chosen by the user. Defaults to the 4:5 catalogue frame. */
  format?: PhotoFormatId;
  /** Jewellery type the user picked, passed to analysis as a hint. */
  category?: JewelleryCategoryId;
}

export type AgentStep = "analysing" | "planning" | "generating" | "verifying";

/** Events emitted as the graph progresses, so callers can show results early. */
export type AgentEvent =
  | { type: "progress"; step: AgentStep }
  | RetryingEvent
  | { type: "analysis"; analysis: JewelleryAnalysis }
  | { type: "plan"; plan: PhotographyPlan }
  | { type: "image"; image: GeneratedImage; finalPrompt: string }
  | { type: "complete"; result: AgentResult };

/**
 * Stream the pipeline on one validated jewellery image. The generated image is
 * emitted before quality verification starts, so a UI can display it while the
 * (slower) verification finishes.
 * Throws AgentError for rejections (422) and step failures (5xx).
 */
export async function* streamJewelleryAgent(
  reference: ImageInput,
  options: RunAgentOptions = {},
): AsyncGenerator<AgentEvent> {
  const config = options.config ?? loadAgentConfig();
  const deps = options.deps ?? createDefaultDependencies(config);
  const graph = buildJewelleryAgentGraph(config, deps, options.signal);

  yield { type: "progress", step: "analysing" };

  // 4 nodes + END; a small recursion limit guarantees the run stays bounded.
  const stream = await graph.stream(
    {
      reference,
      style: getStyle(options.style ?? DEFAULT_STYLE_ID),
      format: PHOTO_FORMATS[options.format ?? DEFAULT_PHOTO_FORMAT],
      sellerHint: options.category ? JEWELLERY_CATEGORIES[options.category].hint : null,
    },
    { recursionLimit: 8, signal: options.signal, streamMode: ["values", "custom"] },
  );

  let state: State | undefined;
  const seen = new Set<string>();
  const first = (key: string, present: unknown) => present !== undefined && !seen.has(key) && seen.add(key);

  for await (const [mode, chunk] of stream) {
    if (mode === "custom") {
      yield chunk as RetryingEvent;
      continue;
    }
    state = chunk as State;
    if (state.rejection) throw state.rejection;
    if (first("analysis", state.analysis)) {
      yield { type: "analysis", analysis: state.analysis! };
      yield { type: "progress", step: "planning" };
    }
    if (first("plan", state.plan)) {
      yield { type: "plan", plan: state.plan! };
      yield { type: "progress", step: "generating" };
    }
    if (first("image", state.generated)) {
      yield { type: "image", image: state.generated!, finalPrompt: required(state.prompt, "prompt") };
      if (config.features.qualityCheck) yield { type: "progress", step: "verifying" };
    }
  }

  const final = required(state, "final state");
  const verification = required(final.verification, "verification");
  yield {
    type: "complete",
    result: {
      status: verification.status,
      analysis: required(final.analysis, "analysis"),
      plan: required(final.plan, "plan"),
      style: final.style,
      finalPrompt: required(final.prompt, "prompt"),
      image: required(final.generated, "generated image"),
      verification,
      // Report the image model that actually produced the image (may be a fallback).
      models: { vision: config.visionModel, image: final.generated?.model ?? config.imageModel },
      timingsMs: final.timingsMs,
    },
  };
}

/** Run the full pipeline and return only the final result. */
export async function runJewelleryAgent(
  reference: ImageInput,
  options: RunAgentOptions = {},
): Promise<AgentResult> {
  for await (const event of streamJewelleryAgent(reference, options)) {
    if (event.type === "complete") return event.result;
  }
  throw new AgentError("config_error", "Agent finished without a result.", 500);
}
