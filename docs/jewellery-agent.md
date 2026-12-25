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
| `GEMINI_IMAGE_MODEL` | no | `gemini-2.5-flash-image` — the established model; newer ones are often saturated |
| `GEMINI_VISION_MODEL` | no | `gemini-3.8-flash` |
| `GEMINI_VISION_FALLBACK_MODELS` | no | `gemini-3.5-flash,gemini-3-flash-preview,gemini-3.1-pro-preview` (comma list; empty disables) |
| `GEMINI_IMAGE_FALLBACK_MODELS` | no | `gemini-3.1-flash-image,gemini-nano-banana-2.1` (comma list; empty disables). A model that times out or is overloaded is skipped for 2 minutes. |
| `GEHNAFRAME_MIN_CONFIDENCE` | no | `0.6` |
| `GEHNAFRAME_MAX_RETRIES` | no | `2` |
| `GEHNAFRAME_VISION_TIMEOUT_MS` | no | `60000` — per model call |
| `GEHNAFRAME_VISION_HEDGE_AFTER_MS` | no | `12000` — start the next vision model in parallel if the current one is silent this long |
| `GEHNAFRAME_IMAGE_TIMEOUT_MS` | no | `50000` — per model attempt; on timeout the next model is tried |
| `GEHNAFRAME_VISION_RETRY_BUDGET_MS` | no | `60000` — how long analysis/planning keep retrying while Google is overloaded |
| `GEHNAFRAME_IMAGE_RETRY_BUDGET_MS` | no | `150000` — same, for image generation |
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

## Style preview pictures (/create)

Each style card in `/create` shows a small example picture from `src/assets/styles/<style-id>.webp`
(registered in `src/content/style-previews.ts`). They are original images generated from text prompts only —
no reference or third-party photos. To regenerate after changing a style's art direction:

```bash
npm run previews:styles                    # all six
npm run previews:styles -- quiet_luxury    # just one
```

Review each image before committing it. Images are resized to 640×800 WebP (~25–85 KB).

## Speed settings (feature flags)

| Variable | Default | Notes |
| --- | --- | --- |
| `GEMINI_IMAGE_SIZE` | `1K` | `1K` ≈ 928×1152 (fastest; lowest size every image model supports), `2K` ≈ 1856×2304 (recommended for production), `4K` max detail. `512` is rejected by some models (they're skipped). |
| `GEHNAFRAME_FEATURE_QUALITY_CHECK` | `false` | `true` runs the AI quality review after each photo (adds a vision call). When off, results report `status: "skipped"` and no "verifying" step is streamed. |

## Billing: plans, credits, Razorpay, admin

- **Credits**: 1 photo = `BILLING_CREDITS_PER_IMAGE` credits, reserved atomically when a run starts and refunded automatically if no photo is delivered. New accounts start with 0 credits and can buy a one-time trial pack (₹1 for 2 photos, no autopay) as their first purchase. Ledger: `credit_ledger` (append-only, idempotency keys) + `credit_accounts` (cached balance), updated in one MongoDB transaction.
- **Plans** (`BILLING_{STARTER,GROWTH,STUDIO}_{PRICE_INR,CREDITS}`): Razorpay monthly subscriptions. Razorpay plan ids are created automatically for each price and cached in `razorpay_plans`, so changing a price in `.env` only affects new subscribers. Credits are added on every `subscription.charged` payment and roll over.
- **Top-ups** (`BILLING_TOPUP_*`): Razorpay orders. Credits are added on the checkout callback (signature verified) and again idempotently by the `order.paid` webhook.
- **Low credits**: banner in /create, /billing and /account at ≤ `BILLING_LOW_CREDIT_THRESHOLD`; one reminder email (max once/day) when a photo takes the balance to the threshold.
- **Razorpay setup**: set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`; add a webhook to `https://<your-domain>/api/billing/webhook` with `RAZORPAY_WEBHOOK_SECRET` and events `order.paid`, `payment.captured`, `subscription.activated`, `subscription.charged`, `subscription.pending`, `subscription.halted`, `subscription.cancelled`, `subscription.completed`, `subscription.paused`, `subscription.resumed`. Without keys the billing page shows "payments being set up" and free credits still work.
- **Admin** (`/admin`): verified emails in `ADMIN_EMAILS`. Search users, view credits/photos/plan, add or remove credits (with note), block/unblock (blocked users are signed out everywhere and can't sign in). Every action is written to `admin_audit`.
