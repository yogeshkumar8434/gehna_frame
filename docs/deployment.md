# Deploying GehnaFrame (Docker · GitHub Actions · Coolify)

Production runs one prebuilt Docker image on a self-hosted **Coolify** server
(AWS Lightsail, 2 GB RAM). Images are built on **GitHub-hosted runners** and
pushed to **GHCR**; the Lightsail host only pulls and runs them, so `next build`
never consumes server memory.

```
git push main ──► GitHub Actions: lint · typecheck · test · docker build ──► ghcr.io/<owner>/<repo>:sha-<git sha>
                                                                                     │  (immutable)
Coolify (Lightsail) ◄── you pick a tag ──────────────────────────────────────────────┘
```

Nothing here deploys automatically. You choose which image tag Coolify runs.

---

## 1. What is in the repository

| File | Purpose |
| --- | --- |
| `Dockerfile` | Multi-stage build → Next.js **standalone** server on `node:22.20.0-alpine`, non-root user `nextjs` (uid 1001), listens on `0.0.0.0:3000`, Docker `HEALTHCHECK` on `/api/health`. |
| `.dockerignore` | Keeps `.env*`, `.git`, `node_modules`, `.next`, `output/`, docs and scripts out of the build context. |
| `next.config.ts` | `output: "standalone"`, `deploymentId` (= git SHA, version-skew protection during container swaps), `X-Accel-Buffering: no` on `/api/generate` (streamed progress). |
| `src/app/api/health/route.ts` | `GET`/`HEAD /api/health` → `{"status":"ok","release":"<git sha>","uptimeSeconds":n}`. No database or external calls, so a provider outage never restarts a healthy container. |
| `.github/workflows/ci.yml` | CI + image build/push + container smoke test. |

### Secrets are never in the image

- `.dockerignore` excludes every `.env*` file from the build context.
- The Dockerfile accepts **only non-secret build args** (below).
- `next build` validates `MONGODB_URI` and `BETTER_AUTH_SECRET` when it loads
  server modules. The build therefore gets obviously-fake placeholders
  (`mongodb://build-placeholder.invalid:27017`, `build-placeholder-not-a-secret-…`)
  **for that one `RUN` step only** — they are not `ENV`, not in the runtime
  stage, and CI fails if the string `build-placeholder` appears in the image.
- CI also fails if any secret variable name is present in the image config.
- All real secrets are injected by Coolify at container start.

---

## 2. Environment variables (from the code)

### 2a. Runtime — set in Coolify (mark secrets as secret)

| Variable | Needed | Read by | Notes |
| --- | --- | --- | --- |
| `MONGODB_URI` | **required** | `src/lib/env.ts` | Atlas `mongodb+srv://…`. Server won't serve auth/DB routes without it. |
| `MONGODB_DB` | optional | `src/lib/env.ts` | Defaults to `gehnaframe`. |
| `BETTER_AUTH_SECRET` | **required** | `src/lib/env.ts` | ≥ 32 chars (`openssl rand -base64 32`). |
| `BETTER_AUTH_URL` | **required in production** | `src/lib/env.ts` | `https://gehnaframe.in` (no trailing slash). Optional in the schema, but without it auth guesses its origin from proxy headers. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional | `src/lib/env.ts` | Google sign-in button appears only when both are set. Redirect URI: `https://gehnaframe.in/api/auth/callback/google`. |
| `GEMINI_API_KEY` | **required** | `src/lib/agent/config.ts`, `src/lib/agent/errors.ts` | Generation returns a config error without it. |
| `AWS_REGION`, `AWS_S3_BUCKET` | **required** | `src/lib/env.ts` → `src/lib/storage/s3.ts` | e.g. `ap-southeast-2`. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | **required on Lightsail** | AWS SDK default credential chain (not app code) | Lightsail has no instance IAM roles. Use a dedicated IAM user (policy in §6). Do **not** set `AWS_PROFILE` in production. |
| `RESEND_API_KEY`, `EMAIL_FROM` | **required in production** | `src/lib/auth/email.ts` | Without them, sign-up verification and password-reset emails throw in production. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | required for payments | `src/lib/env.ts` | Without them `/billing` shows "payments being set up". |
| `RAZORPAY_WEBHOOK_SECRET` | required for payments | `src/lib/env.ts` | Webhook URL: `https://gehnaframe.in/api/billing/webhook`. |
| `ADMIN_EMAILS` | required for `/admin` | `src/lib/env.ts` | Comma-separated verified emails. |
| `GEMINI_IMAGE_SIZE` | optional | `src/lib/agent/config.ts` | `1K` (default) · `2K` (recommended for production) · `4K`. |
| `GEHNAFRAME_FEATURE_QUALITY_CHECK` | optional | `src/lib/agent/config.ts` | `false` (default) / `true`. |
| `GEMINI_VISION_MODEL`, `GEMINI_VISION_FALLBACK_MODELS`, `GEMINI_IMAGE_MODEL`, `GEMINI_IMAGE_FALLBACK_MODELS` | optional | `src/lib/agent/config.ts` | Defaults in code. |
| `GEHNAFRAME_MIN_CONFIDENCE`, `GEHNAFRAME_VISION_TIMEOUT_MS`, `GEHNAFRAME_VISION_HEDGE_AFTER_MS`, `GEHNAFRAME_IMAGE_TIMEOUT_MS`, `GEHNAFRAME_MAX_RETRIES`, `GEHNAFRAME_VISION_RETRY_BUDGET_MS`, `GEHNAFRAME_IMAGE_RETRY_BUDGET_MS`, `GEHNAFRAME_VERIFY_RETRY_BUDGET_MS` | optional | `src/lib/agent/config.ts` | Tuning; defaults in code. |
| `NODE_OPTIONS` | optional | Node | Image default `--max-old-space-size=640` (sized for 2 GB host). |

Never set LangSmith/LangChain tracing variables in production: they would send prompts and images to a third party.

### 2b. Build-time — GitHub repository **Variables** (not secrets)

These are inlined or prerendered by `next build`, so they are baked into the image. Changing one requires a new image.

| Variable | Used for |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Absolute URLs in metadata (`src/content/site.ts`). Defaults to `https://gehnaframe.in`. |
| `BILLING_STARTER_PRICE_INR`, `BILLING_STARTER_CREDITS`, `BILLING_GROWTH_PRICE_INR`, `BILLING_GROWTH_CREDITS`, `BILLING_STUDIO_PRICE_INR`, `BILLING_STUDIO_CREDITS`, `BILLING_TOPUP_PRICE_INR`, `BILLING_TOPUP_CREDITS`, `BILLING_SIGNUP_CREDITS`, `BILLING_CREDITS_PER_IMAGE`, `BILLING_LOW_CREDIT_THRESHOLD` | Prices/credits (`src/lib/billing/config.ts`). The landing page is prerendered with them, and the Dockerfile copies the same values into the runtime environment so **displayed and charged prices always match**. **Do not override `BILLING_*` in Coolify**; change the repository Variable and release a new image. Empty = code default. |
| `DEPLOYMENT_VERSION` | Set automatically to the git SHA by CI. Used for `deploymentId` and reported by `/api/health`. |

### 2c. Fixed by the image (don't change)

`NODE_ENV=production`, `HOSTNAME=0.0.0.0`, `PORT=3000`, `NEXT_TELEMETRY_DISABLED=1`.

---

## 3. CI and immutable releases

`.github/workflows/ci.yml`:

| Trigger | Runs | Pushes |
| --- | --- | --- |
| Pull request | `npm ci` → `next typegen` → lint → typecheck → tests → `npm audit` (report) → Docker build → container smoke test | nothing |
| Push to `main` | same | `ghcr.io/<owner>/<repo>:sha-<40-char git sha>` |
| Tag `v1.2.3` | same | `:sha-<sha>` **and** `:v1.2.3` |

- No `latest` tag is produced, on purpose: Coolify always runs an explicit, immutable tag.
- The smoke test starts the built image **with no application env**, waits for `/api/health`, checks the release id, loads `/`, verifies the container runs as `nextjs`, and fails if a secret variable or the build placeholder is in the image.
- Images carry SBOM + provenance attestations (pushed builds).
- Build cache: GitHub Actions cache (`type=gha`), so rebuilds are fast.

**One-time GitHub setup**
1. Settings → Actions → General → Workflow permissions: allow read/write for `GITHUB_TOKEN` *or* rely on the job-level `packages: write` (already declared).
2. Settings → Secrets and variables → Actions → **Variables**: add `NEXT_PUBLIC_SITE_URL` and the `BILLING_*` values.
3. After the first push, open the package (GitHub → Packages → `<repo>`), keep it **private**, and under *Manage Actions access* make sure this repository has write access.
4. Don't add a GHCR retention/cleanup policy that deletes recent `sha-*` versions — they are your rollback points.

**Cutting a release**
```bash
git tag v1.0.0 && git push origin v1.0.0     # optional human-friendly tag
```
Find the exact tag in the workflow run summary or GitHub → Packages.

---

## 4. Deploying the prebuilt image with Coolify

> Do this from the Coolify dashboard. Nothing in this repository talks to Coolify.

**Server preparation (Lightsail, 2 GB)**
- Coolify's own services use a large share of 2 GB. Add swap (2 GB) before installing, and keep the app container limited (below).
- Attach a **static IP** (needed for the MongoDB Atlas IP access list).
- Lightsail firewall: SSH from your IP only; 80/443 open (restrict to Cloudflare IP ranges once DNS is proxied).
- Registry access for a private GHCR package: on the server, log Docker in once with a GitHub token that has only `read:packages`:
  `echo <token> | docker login ghcr.io -u <github-user> --password-stdin`

**Create the application**
1. Project → New resource → **Docker Image** (existing image).
2. Image: `ghcr.io/<owner>/<repo>`, tag: `sha-<git sha>` from CI (never `latest`).
3. Ports exposed: `3000`. Domain: `https://gehnaframe.in`.
4. Environment variables: add every runtime variable from §2a as **runtime** variables (not build variables); mark secrets as secret. Leave `BILLING_*` and `NEXT_PUBLIC_SITE_URL` unset (they come from the image).
5. Health check: path `/api/health`, port `3000`, expected `200`. (The image also has a Docker `HEALTHCHECK`.)
6. Resource limits: memory ≈ `900m` (and keep `NODE_OPTIONS=--max-old-space-size=640`, the image default). Raise both together on a bigger host.
7. Give the container a generous stop/grace period if your Coolify version offers it: a photo can take a few minutes and Next.js finishes in-flight requests on `SIGTERM`.
8. Deploy, then check: `curl -s https://gehnaframe.in/api/health` → `"release"` equals the SHA you chose.

**Cloudflare notes**
- SSL mode Full (strict). Bypass cache for `/api/*`.
- Add a WAF skip rule for `/api/billing/webhook` so Razorpay's webhook isn't challenged.
- Cloudflare closes proxied connections that send nothing for ~100 s; long generation steps can hit that (see "Known issues").

---

## 5. Rollback

Every deploy is an immutable `sha-…` tag, so rolling back is choosing an older tag:

1. Find the previous good tag (GitHub → Packages → versions, or an earlier CI run summary).
2. Coolify → the application → change the image **tag** to that `sha-…` → **Redeploy**.
3. Verify `/api/health` reports the old SHA.

Coolify can also keep recently-used images on the host for its built-in rollback list; GHCR remains the durable source of every release. Database changes in this codebase are additive (new collections/fields only), so rolling the app back does not require a database rollback.

---

## 6. External services checklist

- **MongoDB Atlas**: cluster near the server (AWS Sydney for `ap-southeast-2`), IP access list = the Lightsail static IP (not `0.0.0.0/0`), a database user with `readWrite` on `gehnaframe` only. Transactions are required (credits) — Atlas replica sets support them.
- **S3 (IAM user for Lightsail)** — minimum policy:
  ```json
  {
    "Version": "2012-10-17",
    "Statement": [{
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
      "Resource": ["arn:aws:s3:::<bucket>/originals/*", "arn:aws:s3:::<bucket>/generated/*"]
    }]
  }
  ```
  Keep Block Public Access on. No bucket CORS is needed (browsers load short-lived presigned URLs).
- **Resend**: verify the sending domain; add its DNS records in Cloudflare as DNS-only.
- **Razorpay**: live keys, Subscriptions enabled, webhook (events listed in `docs/jewellery-agent.md`).
- **Google OAuth**: authorised redirect URI above; consent screen published.
- **Outbound from the container**: `generativelanguage.googleapis.com`, `*.mongodb.net:27017` (+ DNS SRV/TXT), `<bucket>.s3.<region>.amazonaws.com`, `api.razorpay.com`, `api.resend.com`, Google OAuth endpoints.

---

## 7. Local verification of the image

```bash
docker build -t gehnaframe:local --build-arg DEPLOYMENT_VERSION=$(git rev-parse HEAD) .
docker run --rm -p 3000:3000 --env-file .env.local gehnaframe:local   # local only; never ship .env files
curl -s localhost:3000/api/health
```

---

## Known issues (not yet fixed in code)

From the production-readiness review; none block building the image, but fix before taking payments:

1. **Next.js 16.4.2** has published advisories (fixed in ≥ 16.5.1); `ws` (transitive) has a high advisory fixable with `npm audit fix`. CI reports these.
2. **Cloudflare ~100 s idle timeout** vs. long generation steps → add a periodic heartbeat line to the `/api/generate` NDJSON stream.
3. **Runs killed mid-generation** (redeploy/OOM) leave the credit charged and the record `processing` → add a sweeper that fails and refunds stale runs.
4. **Client IP behind Cloudflare** for auth rate limiting → configure Better Auth to use `cf-connecting-ip` and restrict the origin to Cloudflare.
5. **Security headers** (HSTS, CSP, frame-ancestors, Referrer-Policy) are not set yet.
6. **No global generation concurrency limit** (only 2 per user) — important on a 2 GB host.
