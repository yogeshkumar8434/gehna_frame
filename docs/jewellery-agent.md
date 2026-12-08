# GehnaFrame Jewellery Photography Agent

A bounded LangChain.js / LangGraph workflow that turns one jewellery product photo
into one premium model-wearing close-up, then checks the result.

```
START → analyse_jewellery ──(not jewellery / unclear)──→ END (422)
                          └─(ok)→ plan_photography → generate_image → verify_quality → END
```

| Step | Model | Code |
| --- | --- | --- |
| Analyse + validate | `GEMINI_VISION_MODEL` via `ChatGoogle.withStructuredOutput(Zod)` | `src/lib/agent/jewellery-analyzer.ts` |
| Plan photography | same, temperature 0.7 | `src/lib/agent/photography-planner.ts` |
| Generate image | `GEMINI_IMAGE_MODEL` via `@google/genai` (4:5, 2K, 1 image) | `src/lib/gemini/image-generator.ts` |
| Verify quality | same vision model, both images | `src/lib/agent/quality-verifier.ts` |
| Orchestration | LangGraph `StateGraph`, `recursionLimit: 8` | `src/lib/agent/jewellery-agent.ts` |

Max model calls per run: 3 vision + 1 image generation. Each call may retry
transient failures up to `GEHNAFRAME_MAX_RETRIES` times, then try each fallback
model once (image fallbacks only on 429/5xx capacity errors). Failed quality
checks are **not** regenerated — the result is returned with
`status: "needs_review"`. If the quality check itself cannot run, the image is
still returned with `status: "unverified"`.

**Provider overload (503 "high demand").** Each step first walks its fallback
chain (overloaded models are skipped for 2 minutes). If every model is busy, the
step re-tries the chain with jittered backoff (3s, 6s, 12s, 15s…) until its
retry budget is spent, streaming `{"type":"retrying",…}` events so the UI can
say "still trying". Only then does the user see `errorCode: "model_overloaded"`
with a friendly message.

## Environment (`.env.local`)

| Variable | Required | Default |
| --- | --- | --- |
| `GEMINI_API_KEY` | yes | — |
| `GEMINI_IMAGE_MODEL` | no | `gemini-3.1-flash-image` |
| `GEMINI_VISION_MODEL` | no | `gemini-3.8-flash` |
| `GEMINI_VISION_FALLBACK_MODELS` | no | `gemini-3.5-flash,gemini-3.1-pro-preview` (comma list; empty disables) |
| `GEMINI_IMAGE_FALLBACK_MODELS` | no | `gemini-nano-banana-2.1,gemini-3-pro-image` (comma list; empty disables) |
| `GEHNAFRAME_MIN_CONFIDENCE` | no | `0.6` |
| `GEHNAFRAME_MAX_RETRIES` | no | `2` |
| `GEHNAFRAME_VISION_TIMEOUT_MS` | no | `45000` |
| `GEHNAFRAME_IMAGE_TIMEOUT_MS` | no | `120000` |
| `GEHNAFRAME_VISION_RETRY_BUDGET_MS` | no | `60000` — how long analysis/planning keep retrying while Google is overloaded |
| `GEHNAFRAME_IMAGE_RETRY_BUDGET_MS` | no | `120000` — same, for image generation |
| `GEHNAFRAME_VERIFY_RETRY_BUDGET_MS` | no | `30000` — same, for the quality check (image is already shown) |

## CLI

```bash
npm run test:agent -- ./test-images/necklace.jpg            # writes to ./output/
npm run test:agent -- ./test-images/necklace.jpg --out /tmp/gf
```

Prints the detected jewellery, plan summary, each quality check and the paths of
`<timestamp>-<type>.png` and `<timestamp>-<type>.json`. Exit code 1 on rejection or error.

## API

```bash
curl -s -X POST http://localhost:3000/api/generate \
  -F "image=@./test-images/necklace.jpg" | jq 'del(.image)'
```

* `200` — `status: "passed" | "needs_review" | "unverified"`, `jewellery`, `photographyPlan`,
  `finalPrompt`, `verification`, `image` (data URL), `mimeType`, and in
  development `output.{imagePath,reportPath}`.
* `400 / 413 / 415` — invalid upload (`errorCode`: `invalid_upload`, `file_too_large`, `unsupported_file_type`).
* `422` — `status: "rejected"`, `errorCode: "not_jewellery" | "unclear_product"`, plus the `jewellery` analysis.
* `502 / 504` — model failure or timeout (`analysis_failed`, `generation_failed`, `generation_blocked`, `timeout`, …).

## Tests

```bash
npm test          # unit tests, all AI calls mocked
npm run typecheck
npm run lint
```
