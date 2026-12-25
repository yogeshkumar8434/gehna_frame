# PostHog setup (GehnaFrame)

PostHog Cloud replaces Umami. It provides web and product analytics, web vitals, error tracking, session replay, heatmaps, feature flags, experiments, surveys, AI observability and logs, all inside **one project on the free plan** (no credit card).

With no project token configured, PostHog is completely off and the app behaves exactly as before.

---

## 1. One-time setup (≈10 minutes)

1. Sign up at <https://us.posthog.com/signup>, or the EU cloud (`eu.posthog.com`) if you want data stored in the EU. **Don't add a card.** Create a single project named `GehnaFrame`.
2. **Project settings → General**: copy the **Project token** (`phc_…`). This is a public ingestion key, not a secret. It is safe in the browser bundle.
3. **Project settings → Web analytics / Authorized URLs**: add `https://gehnaframe.in` and `https://www.gehnaframe.in`. Heatmaps need this.
4. **GitHub → Settings → Secrets and variables → Actions → Variables**: add
   - `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` = `phc_…`
   - `NEXT_PUBLIC_POSTHOG_HOST` = `https://us.i.posthog.com` (or `https://eu.i.posthog.com`)
5. Merge to `main`. CI bakes the values into the image and Coolify deploys it as usual.
6. Do the project-level settings in section 5 (replay, surveys, billing limits).

Optional: `npx -y @posthog/wizard@latest` exists, but it needs an interactive browser login and would overwrite this hand-tuned setup. **You don't need it.**

### Environment variables

| Variable | When | Where | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` | **build time** | GitHub Variables (CI build-arg) | Empty means PostHog is off. Also copied into the runtime by the Dockerfile, so server events use the same token. |
| `NEXT_PUBLIC_POSTHOG_HOST` | **build time** | GitHub Variables | Defaults to `https://us.i.posthog.com`. It must match your project's region. |
| `POSTHOG_DISABLED` | runtime | Coolify (optional) | `true` stops server-side events from a container. CI smoke tests set it. |
| `NEXT_PUBLIC_POSTHOG_DEV` | local only | `.env.local` | `true` sends data from `localhost`. Off by default, so dev traffic never pollutes production data. |
| `DEPLOYMENT_VERSION` | build time | set by CI | Becomes `app_version` on every event and exception. |

**Coolify:** nothing new is required at runtime, because the token is already in the image. Don't override `NEXT_PUBLIC_*` in Coolify; it has no effect on the browser bundle, which was built earlier. You'd only add `POSTHOG_PERSONAL_API_KEY` / `POSTHOG_PROJECT_ID` if you later approve source-map upload (section 7), and even then they'd be **build secrets, not runtime variables**.

The browser SDK only sends data on `gehnaframe.in` / `www.gehnaframe.in`. Preview hosts, `localhost` and CI never send data, unless the dev flag is set.

---

## 2. What is captured

### Automatic
- **Pageviews and page leaves**, including client-side navigation, captured once with no duplicates (`defaults: "2026-08-30"`, history-based).
- **UTM, referrer, device, country**: powers the Web Analytics dashboard.
- **Web vitals** (LCP, INP, CLS, FCP) and network timing.
- **Autocapture** clicks and form submits. Input values are never captured.
- **Rage clicks and dead clicks.**
- **Exceptions**: uncaught errors and unhandled promise rejections in the browser; `error.tsx` / `global-error.tsx` boundaries; server errors via `onRequestError` (`src/instrumentation.ts`); and explicit `logger.error` calls. Duplicates are suppressed in both browser and server. Expected failures such as validation, 4xx and declined payments are not reported.

### Product events (typed in `src/lib/posthog/events.ts`)

| Event | Where | Key properties |
| --- | --- | --- |
| `cta_clicked` | Landing / SEO / pricing CTAs | `cta`, `location` |
| `language_switched` | Navbar EN/हिंदी | `to`, `from_path` |
| `contact_email_clicked` | Contact links | `location` |
| `sign_up_submitted` / `sign_in_submitted` | Auth forms, Google button | `method` |
| `user_signed_up` / `user_logged_in` | **server** (Better Auth hooks) | — |
| `logged_out` | Sign-out buttons | `scope` |
| `jewellery_type_selected`, `style_selected`, `photo_size_selected` | Dashboard / studio | `type`, `source` / `style` / `format` |
| `image_upload_selected` / `image_upload_rejected` | Studio upload | `mime`, `size_kb` / `reason` |
| `photo_generation_requested` → `photo_generation_shown` / `photo_generation_client_failed` | Studio | `type`, `style`, `format`, `seconds`, `error_code` |
| `photo_generation_completed` / `photo_generation_failed` | **server** | `generation_id`, `duration_ms`, `image_model`, `error_code`, `outcome` |
| `photo_downloaded`, `photos_filtered`, `photos_load_more` | Result panel / gallery | `source`, `style` |
| `checkout_started` / `checkout_dismissed` / `checkout_failed` / `checkout_completed` | Billing | `kind`, `plan`, `reason` |
| `purchase_completed` | **server**, only when credits are actually applied | `kind`, `plan`, `amount_inr`, `credits`, `source` |
| `subscription_cancel_requested` | Billing | — |
| `enquiry_submitted` | Contact / custom-order forms | `form`, `topic`, `volume` |
| `analytics_preference_changed` | Privacy page toggle | `enabled` |

To add an event, add it to `ClientEvents` / `ServerEvents`, then call `track("name", props)`. For links in server components, spread `{...trackAttrs("name", props)}`. TypeScript rejects unknown events and wrong properties.

### Identity
- Signed-in users are identified by their **internal user id** only, plus `email_verified` and `created_at`. Name and email are never sent.
- Signing out calls `reset()`, so the next visitor on the device starts anonymous.
- Anonymous visitors don't create person profiles (`identified_only`), which keeps usage well inside the free tier.

### AI observability (`$ai_generation`)
Every Gemini call (`jewellery_analysis`, `photography_plan`, `generate_image`, `quality_report`) records model, latency, token counts, errors and HTTP status, linked by `$ai_trace_id` = generation id. **Prompts, images and outputs are never sent.** View under **LLM analytics**.

### Logs
`logger.warn` / `logger.error` (`src/lib/logger.ts`) go to PostHog **Logs**, with secrets redacted, as well as stdout, so `docker logs` keeps working.

---

## 3. Privacy and security

- **Session replay masking:**
  - all inputs are masked, including passwords and card fields;
  - `[data-private]` text (names, emails) is masked;
  - `[data-private-media]` elements (uploaded and generated jewellery photos, avatars, the whole **admin area**) are blocked entirely;
  - network headers and bodies are not recorded;
  - Razorpay checkout runs in its own cross-origin iframe, which is never recorded.
- **URL sanitising**: `token`, `code`, `state`, `email`, `password`, `key`, `secret`, `signature`, `razorpay_*` and `X-Amz-*` query values are replaced with `[redacted]` in every URL property, including referrers and `$set`.
- **Admin pages**: no autocapture, heatmaps, rage or dead clicks, and replay content is blocked.
- **Consent**:
  - the Privacy page has an on/off switch;
  - browsers sending **Do Not Track or Global Privacy Control** start opted out;
  - opting out stops capture and replay immediately.
- **CSP**: unchanged. The current policy (`frame-ancestors 'none'; base-uri 'self'; object-src 'none'`) doesn't restrict scripts or connections, so PostHog needs no new entries, and no `unsafe-inline` / `unsafe-eval` was added. If you later add `script-src` / `connect-src`, allow `https://us.i.posthog.com https://us-assets.i.posthog.com`.
- **Feature flags never authorise anything.** Kill switches only *stop* work. All auth and credit checks remain server-side.

---

## 4. Feature flags and experiments

Create these in **Feature flags → New**. Keys must match `src/lib/posthog/flags.ts`.

| Key | Type | Default if missing or PostHog down | Effect |
| --- | --- | --- | --- |
| `pause-generation` | boolean | `false` | **Kill switch.** `/api/generate` returns 503 `generation_paused` *before* upload or charging. UI: the studio (`/create`) and the dashboard's "start a photo" tiles are replaced by a paused note. |
| `pause-checkout` | boolean | `false` | **Kill switch.** `/api/billing/checkout` returns 503 `checkout_paused`. Webhooks and confirmations still process. UI: every buy button on `/billing` is disabled, with a "payments are paused" note. |
| `pause-google-sign-in` | boolean | `false` | Hides "Continue with Google" on sign-in and sign-up, and the server refuses Google sign-in (`GOOGLE_SIGN_IN_PAUSED`). |
| `pause-email-sign-in` | boolean | `false` | Hides the email + password inputs on sign-in and sign-up (no notice is shown; only "Continue with Google" remains), and the server refuses email sign-in and sign-up (`EMAIL_SIGN_IN_PAUSED`). |
| `pause-sign-ups` | boolean | `false` | Stops new accounts by email **and** first-time Google sign-in (`SIGN_UPS_PAUSED`). Existing customers sign in normally; admin-created users are still allowed. UI: the sign-up page shows a paused note and the "Create an account" link on sign-in is hidden. |
| `pause-onboarding` | boolean | `false` | Skips the "Set up your shop" onboarding: after sign-in people land on the dashboard, and `/onboarding` redirects there. Shop details can still be added later on the Account page. |
| `pause-trial-pack` | boolean | `false` | Stops the ₹1 trial pack (2 photos, first purchase only): hidden on the billing page and dashboard **and** refused at checkout. Public pages are prerendered and keep mentioning it; to remove it there too, release with `BILLING_TRIAL_CREDITS=0`. Replaces `show-trial-pack`, which is no longer read. |
| `pause-enquiries` | boolean | `false` | The contact and "request a call" forms reply "paused, please email hello@gehnaframe.in" (for spam waves). UI: both forms are replaced by a note with the email address. |
| `site-announcement` | boolean + **JSON payload** | `false` | Notice bar at the bottom of every page. Payload: `{"message": "Maintenance tonight 11–11:30 pm IST", "tone": "warning"}` (`tone`: `info` = dark, `warning` = gold). Visitors can dismiss it. Plain text only, max 240 characters. |
| `exp-hero-cta` | multivariate `control` / `test` | `control` | Ready for an A/B test. **Not wired to any UI yet**, and nothing changes until you approve a design variant. |

- To flip a kill switch: release to **100% of users** and save. It takes effect within about 30 seconds (server cache). Turn it off the same way.
- **Lock-out protection:** if `pause-google-sign-in` and `pause-email-sign-in` are both on (or email is paused while Google isn't configured), email sign-in **stays on**, so you and other admins can always sign in.
- Sign-in flags are enforced on the server too (Better Auth hooks in `src/lib/auth/auth.ts`), so hiding a button can't be bypassed by calling the API directly.
- All flags are fetched in **one** request per visitor (or once globally for sign-in and enquiry flags) and cached for 30 s.
- Server checks time out after 1.5 s and **fail open** (not paused), so PostHog downtime never blocks customers.
- In React use `useFeatureFlag("key")`; on the server use `await getServerFlag("key", userId)`.
- **Experiments**: create the experiment on `exp-hero-cta`. Use `cta_clicked` (filter `location = hero`) or `sign_up_submitted` as the goal metric. Launch only after the variant UI is approved and implemented.

---

## 5. Project settings to configure in PostHog

**Session replay** (Settings → Session replay):
- Enable it, and set **Sampling to 50%** and **Minimum duration to 3 s**. At that rate GehnaFrame's traffic stays well under 5,000 recordings a month. Lower the sampling if the usage page shows you approaching the limit.
- Leave "Capture console logs" **off** and network payloads **off**.

**Heatmaps** (free plan: heatmaps for **3 pages**; the toolbar view and more pages need a paid plan):
- The site sends heatmap data from **every page except `/admin`** (it's free to ingest). In PostHog → **Heatmaps**, choose the 3 pages to keep. Recommended: `/`, `/ai-jewellery-photoshoot`, `/sign-up`. You can swap pages there at any time without a deploy.
- View them in the in-app **Heatmaps** tool. The site sends `frame-ancestors 'none'` (clickjacking protection). If the viewer can't load the live page because of it, use a saved heatmap's screenshot view. Letting PostHog embed the site would need a security-header change, which hasn't been made.
- Rage clicks, dead clicks and autocaptured clicks are recorded on all pages (except `/admin`) regardless of the 3-page limit. Use them in insights and session replays.

**Surveys**:
- The SDK is ready, but **no survey shows until you create and launch one** under Surveys.
- Suggested first survey: a one-question NPS after `photo_generation_shown`.

**Error tracking**:
- Errors appear under **Error tracking**, grouped by stack.
- Add an alert (Error tracking → Alerts) for new issues.
- API failures also produce an `api_error` event and an admin email: see [docs/monitoring.md](docs/monitoring.md) for the **API health** dashboard and alert setup.

**Funnels** (Product analytics → New insight → Funnel). Suggested:
1. Acquisition: `$pageview` (/) → `cta_clicked` → `sign_up_submitted` → `user_signed_up`.
2. Activation: `user_logged_in` → `jewellery_type_selected` → `image_upload_selected` → `photo_generation_requested` → `photo_generation_shown` → `photo_downloaded`.
3. Revenue: `checkout_started` → `checkout_completed` → `purchase_completed`.

Other free features worth exploring later:
- Web Analytics dashboard;
- Paths and retention;
- Cohorts;
- Data pipelines (destinations);
- Annotations (mark deploys);
- SQL insights;
- Max AI.

---

## 6. Staying free

Free monthly allowance: 1M events, 5k recordings, 1M flag requests, 100k exceptions, 1.5k survey responses, 100k AI events and 10 GB logs. Retention is 1 year.

- **Never add a payment method.** Without one, PostHog stops ingesting at the free limit. It never bills you.
- Check **Settings → Billing / Usage** weekly at first. It shows the month-to-date usage per product.
- If you approach a limit:
  - lower replay sampling;
  - add more prefixes to `HEATMAP_EXCLUDED_PREFIXES` (`src/lib/posthog/config.ts`) to send less heatmap data;
  - turn off autocapture in project settings (custom events keep working).
- Flag requests are kept low by a 30-second server cache, and the browser loads flags once per page load.

---

## 7. Optional, needs your approval

**Source maps** (readable stack traces):
- Today, browser stack traces show minified code; server traces are readable.
- To enable, create a **personal API key** with the "error tracking write" scope. Store it as a **GitHub Actions secret** `POSTHOG_PERSONAL_API_KEY`, plus a variable `POSTHOG_PROJECT_ID`.
- Then add a CI step after `next build` that runs `npx @posthog/cli sourcemap inject --directory .next/static`, followed by `sourcemap upload`, with the key passed as a BuildKit secret, never a build-arg.
- Not enabled, because it adds a secret to CI.

**Reverse proxy** (fewer ad-blocker losses):
- PostHog's **managed reverse proxy** is free but needs a CNAME (for example `e.gehnaframe.in`) in Cloudflare DNS.
- A Next.js rewrite proxy would add load to the 2 GB Lightsail box.
- **Not done**, per the "no DNS / infrastructure changes without approval" rule.
- If approved: create the proxy in PostHog, add the CNAME (DNS-only, grey cloud), then set `NEXT_PUBLIC_POSTHOG_HOST=https://e.gehnaframe.in`.

**Umami**: all code references are removed. The Umami Cloud website and its historical data were **left untouched**. Delete them yourself only if you want to.

---

## 8. Troubleshooting

| Symptom | Check |
| --- | --- |
| No events at all | Is the token set as a GitHub Variable **before** the image was built? In the browser console, run `posthog.__loaded`. Is the host region correct? |
| Nothing from localhost | Expected. Set `NEXT_PUBLIC_POSTHOG_DEV=true` in `.env.local` to test, and use a separate test token if possible. |
| No server events | Is `POSTHOG_DISABLED` set in Coolify? Does `docker logs` show outbound errors? Is the token present in the runtime env? |
| Ad blockers drop events | Expected; see the reverse proxy option. |
| Replay empty | Replay is enabled in project settings? The session was sampled? The visitor opted out, or sends DNT/GPC? |
| Heatmap empty | Is the page one of the 3 chosen in PostHog → Heatmaps? Is it an `/admin` page (never collected)? |
| Automated browsers (Playwright, Puppeteer) send nothing | PostHog drops bot user agents by design. |
