# Deploying GehnaFrame (Docker · GitHub Actions · Coolify)

Production runs one prebuilt Docker image on a self-hosted **Coolify** server
(AWS Lightsail, 2 GB RAM). Images are built on **GitHub-hosted runners** and
pushed to **GHCR**; the Lightsail host only pulls and runs them, so `next build`
never consumes server memory.

```
git push main ─► CI (GitHub runner): lint · typecheck · tests · docker build · smoke test · config check
                                   │ all green
                                   ▼
                  ghcr.io/yogeshkumar8434/gehna_frame:sha-<40-char git sha>   (immutable, private)
                  ghcr.io/yogeshkumar8434/gehna_frame:latest                  (same image)
                                   │
   CI "deploy" job: authenticated POST to the Coolify deploy webhook
                                   ▼
                  Coolify on Lightsail: docker pull :latest + run   (no npm, no build)
                                   │
   CI waits for Coolify to finish, then for /api/health to report the new SHA
```

Every push to `main` that passes all checks is deployed automatically. Pull
requests, `v*` tags and manual CI runs never deploy. Rollbacks use the manual
"Deploy" workflow (§5).

> **Why the first Coolify deploy failed:** the application was created from the
> Git repository, so Coolify built it *on the server* with the **Railpack** build
> pack (`npm install` → out of memory on 2 GB). Changing the build pack is not
> enough — create the app as a **Docker Image** resource (§4). That resource type
> only pulls a finished image; it never runs `npm` or `docker build` on the host.

---

## 1. What is in the repository

| File | Purpose |
| --- | --- |
| `Dockerfile` | Multi-stage build → Next.js **standalone** server on `node:22.20.0-alpine`, non-root user `nextjs` (uid 1001), listens on `0.0.0.0:3000`, Docker `HEALTHCHECK` on `/api/health`. |
| `.dockerignore` | Keeps `.env*`, `.git`, `node_modules`, `.next`, `output/`, docs and scripts out of the build context. |
| `next.config.ts` | `output: "standalone"`, `deploymentId` (= git SHA, version-skew protection during container swaps), `X-Accel-Buffering: no` on `/api/generate` (streamed progress). |
| `src/app/api/health/route.ts` | `GET`/`HEAD /api/health` → `{"status":"ok","release":"<git sha>","uptimeSeconds":n}`. No database or external calls, so a provider outage never restarts a healthy container. |
| `.github/workflows/ci.yml` | Checks → image build → smoke test → build-time config check → push `sha-<SHA>` + `latest` to GHCR (main only, only if everything passed) → **deploy job** (`scripts/coolify-deploy.sh`). Manual run with *coolify_check* tests the Coolify connection without deploying. |
| `.github/workflows/deploy.yml` | **Manual** deploy/rollback: you enter a commit SHA; it checks CI passed and the image exists, waits for approval, pins Coolify to `sha-<SHA>` (or back to `latest` with *resume_latest*), deploys and waits until `/api/health` reports that SHA. |
| `scripts/coolify-deploy.sh` | Shared deploy logic: validates the HTTPS webhook, checks the token can read the app, skips if the SHA is already live or Coolify is pinned to a rollback tag, POSTs the webhook with the bearer token, polls the Coolify deployment until `finished`/`failed`, then verifies `/api/health`. Never prints the token, Coolify host or app UUID. |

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
| `BETTER_AUTH_API_KEY` | optional | `src/lib/auth/auth.ts` | Better Auth Infrastructure dashboard key. When set, the `dash()` plugin is enabled. In the dashboard, connect `https://gehnaframe.in/api/auth` (no double slash). |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | optional | `src/lib/env.ts` | Google sign-in button appears only when both are set. Redirect URI: `https://gehnaframe.in/api/auth/callback/google`. |
| `GEMINI_API_KEY` | **required** | `src/lib/agent/config.ts`, `src/lib/agent/errors.ts` | Generation returns a config error without it. |
| `AWS_REGION`, `AWS_S3_BUCKET` | **required** | `src/lib/env.ts` → `src/lib/storage/s3.ts` | e.g. `ap-southeast-2`. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | **required on Lightsail** | AWS SDK default credential chain (not app code) | Lightsail has no instance IAM roles. Use a dedicated IAM user (policy in §6). Do **not** set `AWS_PROFILE` in production. |
| `RESEND_API_KEY` | **required in production** | `src/lib/auth/email.ts` | Without it, sign-up verification, password-reset and contact emails fail in production (logged at startup). |
| `EMAIL_FROM` | recommended | `src/lib/auth/email.ts` | `GehnaFrame <hello@gehnaframe.in>` (also the default). The domain must be verified in Resend — see *Transactional email* below. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | required for payments | `src/lib/env.ts` | Without them `/billing` shows "payments being set up". |
| `RAZORPAY_WEBHOOK_SECRET` | required for payments | `src/lib/env.ts` | Webhook URL: `https://gehnaframe.in/api/billing/webhook`. |
| `ADMIN_EMAILS` | required for `/admin` | `src/lib/env.ts` | Comma-separated verified emails. They also receive API failure alerts through Resend ([monitoring.md](monitoring.md)). |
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
| `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` | Optional. PostHog project token (public ingestion key). Empty = analytics off. Browser data is only sent from `gehnaframe.in`/`www.gehnaframe.in`. See `POSTHOG_SETUP.md`. |
| `NEXT_PUBLIC_POSTHOG_HOST` | PostHog ingestion host: `https://us.i.posthog.com` (default) or `https://eu.i.posthog.com`. Must match the region of your PostHog project. |
| `BILLING_STARTER_PRICE_INR`, `BILLING_STARTER_CREDITS`, `BILLING_GROWTH_PRICE_INR`, `BILLING_GROWTH_CREDITS`, `BILLING_STUDIO_PRICE_INR`, `BILLING_STUDIO_CREDITS`, `BILLING_TRIAL_PRICE_INR`, `BILLING_TRIAL_CREDITS`, `BILLING_TOPUP_PRICE_INR`, `BILLING_TOPUP_CREDITS`, `BILLING_CREDITS_PER_IMAGE`, `BILLING_LOW_CREDIT_THRESHOLD` | Prices/credits (`src/lib/billing/config.ts`). The landing page is prerendered with them, and the Dockerfile copies the same values into the runtime environment so **displayed and charged prices always match**. **Do not override `BILLING_*` in Coolify**; change the repository Variable and release a new image. Empty = code default. |
| `DEPLOYMENT_VERSION` | Set automatically to the git SHA by CI. Used for `deploymentId` and reported by `/api/health`. |

### 2c. Fixed by the image (don't change)

`NODE_ENV=production`, `HOSTNAME=0.0.0.0`, `PORT=3000`, `NEXT_TELEMETRY_DISABLED=1`.

---

## 3. CI and immutable releases

`.github/workflows/ci.yml` (GitHub-hosted `ubuntu-latest`; nothing runs on Lightsail):

| Step | What it proves |
| --- | --- |
| `npm ci` → `next typegen` → lint → typecheck → tests | Code quality. Tests use fakes only — no secrets needed in CI. |
| `npm audit` (report only) | Known vulnerable dependencies are surfaced as warnings. |
| Build image (`linux/amd64`, loaded locally, **not pushed**) | The Dockerfile builds with no secrets. |
| Smoke test | Container starts with **no app env**, `/api/health` returns `ok` with this commit's SHA, `/` renders, runs as user `nextjs`, no secret variable / `.env` file / build placeholder inside the image. |
| Verify build-time public configuration | The prerendered page uses the expected `NEXT_PUBLIC_SITE_URL`; the `NEXT_PUBLIC_*`/`BILLING_*` values baked into the image are printed in the run summary, with a warning if any price is still a code default. |
| Push to GHCR | **Only on push to `main` or a `v*.*.*` tag, and only after every step above passed.** Tags: `sha-<full sha>` (+ `v1.2.3` for release tags). No `latest`. SBOM + provenance attached. |

**Least-privilege publishing:** the workflow default is `contents: read`; only the
image job gets `packages: write`, and it authenticates with the run's short-lived
`GITHUB_TOKEN` (no personal token stored in GitHub). The deploy workflow only has
`packages: read`.

**One-time GitHub setup**
1. Settings → Secrets and variables → Actions → **Variables** (not secrets): `NEXT_PUBLIC_SITE_URL=https://gehnaframe.in` and the `BILLING_*` values from §2b.
2. After the first successful push: your profile → **Packages** → `gehna_frame` → Package settings → keep visibility **Private**; under *Manage Actions access* confirm `gehna_frame` has **Write** (it does automatically for the repo that first pushed).
3. Do not add a cleanup policy that deletes recent `sha-*` versions — they are your rollback points.
4. Settings → **Environments** → New environment `production` → **Required reviewers**: you. Add the Coolify secrets there (§4, step 7).

Optional human-friendly release tag: `git tag v1.0.0 && git push origin v1.0.0`.

---

## 4. Coolify setup (exact steps)

> All of this is done by you in the Coolify dashboard / on the server. Nothing in this
> repository changes live infrastructure on its own.

### 4.0 Remove the Railpack application
Open the failed application → **Settings/Danger zone → Delete** (or just stop it).
Keep a copy of any environment variables you already entered. It must not be
redeployed: every deploy would run `npm install` on the server again.

### 4.1 Prepare the 2 GB server (once, over SSH)
```bash
# 2 GB swap so Coolify + the app survive memory spikes
sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
sudo sysctl vm.swappiness=10 && echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-swappiness.conf
# reclaim space from the failed builds
docker builder prune -af
```
Also: attach a Lightsail **static IP** (for the Atlas IP access list); Lightsail firewall → SSH only from your IP, 80/443 open.

### 4.2 Let Coolify pull the private GHCR image
1. GitHub → Settings → Developer settings → **Personal access tokens (classic)** → new token, scope **`read:packages` only**, sensible expiry. (Fine-grained tokens can't read GHCR packages yet.)
2. Coolify → **Registries** (sidebar, or Servers → *your server* → Registries) → add:
   - Registry: `ghcr.io`
   - Username: `yogeshkumar8434`
   - Password: the `read:packages` token
   Coolify runs `docker login` for the server user it uses for Docker.
   *Alternative:* SSH in as that same user (normally `root`) and run
   `echo <token> | docker login ghcr.io -u yogeshkumar8434 --password-stdin`.
3. Check it: on the server, `docker pull ghcr.io/yogeshkumar8434/gehna_frame:sha-<sha>` must succeed.
   Docker stores this credential encoded (not encrypted) in `~/.docker/config.json` — that's why the token is read-only.

### 4.3 Create the application as a **Docker Image**
Project → *production* environment → **+ New** → **Docker Image** (not "Public/Private Repository", not "Dockerfile"):
| Field | Value |
| --- | --- |
| Image Name | `ghcr.io/yogeshkumar8434/gehna_frame` |
| Tag | `sha-<40-char SHA>` from the latest green CI run (Actions → CI → *Image pushed* summary). Never empty (empty = `latest`, which doesn't exist). |
| Ports Exposes | `3000` |
| Domains | `https://gehnaframe.in` (add `https://www.gehnaframe.in` if used) |

### 4.4 Health check & resources
- **Health check**: enabled, path `/api/health`, port `3000`, method GET, expected `200`, interval 30 s, start period 30 s. With a passing health check Coolify starts the new container and only then switches traffic, so a broken image doesn't take the old one down.
- **Resource limits**: memory `900m` (keep `NODE_OPTIONS=--max-old-space-size=640`, the image default; raise both together on a bigger host). CPU: leave unlimited.
- If your Coolify version has *Custom Docker Options*, `--stop-timeout 120` gives in-flight generations time to finish when a container is replaced.

### 4.5 Runtime environment variables
Application → **Environment Variables**. Add every variable from §2a. For each one:
- leave **"Build Variable" unchecked** (there is no build here; they are only injected when the container starts),
- **lock/mark as secret** everything that is a key, password or URI with credentials.

Do **not** add `BILLING_*`, `NEXT_PUBLIC_SITE_URL`, `DEPLOYMENT_VERSION`, `HOSTNAME`, `PORT` or `NODE_ENV` — they come from the image (§2b/§2c).

Use **"Developer view"** to paste many at once, e.g. (values are placeholders):
```
MONGODB_URI=<atlas srv uri>
MONGODB_DB=gehnaframe
BETTER_AUTH_SECRET=<openssl rand -base64 32>
BETTER_AUTH_URL=https://gehnaframe.in
BETTER_AUTH_API_KEY=<better auth dashboard key, optional>
GEMINI_API_KEY=<key>
GEMINI_IMAGE_SIZE=1K
AWS_REGION=ap-southeast-2
AWS_S3_BUCKET=<bucket>
AWS_ACCESS_KEY_ID=<iam user key id>
AWS_SECRET_ACCESS_KEY=<iam user secret>
RESEND_API_KEY=<key>
EMAIL_FROM=GehnaFrame <hello@gehnaframe.in>
RAZORPAY_KEY_ID=<key id>
RAZORPAY_KEY_SECRET=<secret>
RAZORPAY_WEBHOOK_SECRET=<secret>
ADMIN_EMAILS=<your admin email>
GOOGLE_CLIENT_ID=<optional>
GOOGLE_CLIENT_SECRET=<optional>
```

### 4.6 First deploy (manual)
Click **Deploy**. Logs should show only *pulling image* → *starting container* → *healthy* — **no `npm`, no Railpack, no build**. Then:
```bash
curl -s https://gehnaframe.in/api/health
# {"status":"ok","release":"<the SHA you chose>","uptimeSeconds":…}
```
Then sign up, generate one image, and open `/billing` to confirm Mongo, S3, Gemini, Resend and Razorpay all work with the runtime env.

### 4.7 Automatic deploys from GitHub Actions
1. Coolify → Settings → Advanced → **API access: Enabled**.
2. Coolify → **Keys & Tokens → API tokens** → new token with **read + write + deploy** (write is only used by the manual rollback workflow to change the tag).
3. Coolify application → **Webhooks** → copy the *Deploy Webhook* URL (`https://<coolify>/api/v1/deploy?uuid=<app-uuid>&force=false`). It must be HTTPS and reachable from GitHub.
4. GitHub → Settings → Secrets and variables → Actions → **Repository secrets**: `COOLIFY_WEBHOOK` (that URL) and `COOLIFY_TOKEN` (the API token).
5. Coolify application → General → Docker image `ghcr.io/yogeshkumar8434/gehna_frame`, **tag `latest`**.
6. **Prevent duplicate deploys:** this is a *Docker Image* application, so leave Coolify's **Auto Deploy** off and don't add GitHub/GitLab "push" webhooks or a GitHub App source to it. GitHub Actions is the only thing that triggers deploys, after the image is published. CI also skips the deploy if the SHA is already live or a newer commit is on `main`, and the shared `deploy-production` concurrency group runs one deployment at a time.
7. Test without deploying: Actions → **CI** → Run workflow → tick **coolify_check**. It confirms the token, the application and the live release, and changes nothing.

Runtime environment variables stay in Coolify and are untouched by deploys.

---

## 5. Rollback

Every release is an immutable `sha-…` tag that stays in GHCR, so rollback = run an older tag:

- **Dashboard:** application → General → change **Tag** to the previous `sha-…` → **Deploy**.
- **GitHub:** Actions → Deploy → Run workflow with the previous SHA. This pins Coolify to that `sha-…` tag, and **automatic deploys pause** (CI logs a warning) until you resume: run Deploy with the newest `main` SHA and tick *resume_latest*, or set the tag back to `latest` in Coolify.
- Check `curl -s https://gehnaframe.in/api/health` shows the old SHA.

Find previous SHAs in Actions → CI run summaries (or GitHub → Packages → `gehna_frame` → versions). Keep a short note of the last known-good SHA after every successful deploy.
Database changes in this codebase are additive (new collections/fields only), so rolling the app back does not need a database rollback.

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

## Transactional email (Resend + existing Zoho Mail)

Verification, password-reset, low-credit and contact emails are sent through Resend's API from
`GehnaFrame <hello@gehnaframe.in>`. Zoho Mail keeps handling the hello@ mailbox (receiving and replies).

Why Resend rather than Zoho SMTP: Zoho's free plan has no SMTP access and paid plans have low per-day
send limits meant for people, not applications. Resend is built for app email and its bounce handling runs on a
separate subdomain, so it does not touch Zoho's records.

1. Resend → Domains → Add `gehnaframe.in` (pick the region closest to users, e.g. Tokyo `ap-northeast-1`).
2. Add exactly the records Resend shows in Cloudflare DNS, all **DNS only** (grey cloud). They look like:

   | Type | Name | Value | Purpose |
   |---|---|---|---|
   | TXT | `resend._domainkey` | `p=MIGf…` (from Resend) | DKIM signature |
   | MX | `send` | `feedback-smtp.<region>.amazonses.com`, priority 10 | Bounce handling (Return-Path) |
   | TXT | `send` | `v=spf1 include:amazonses.com ~all` | SPF for the `send` subdomain |

3. **Do not change** the existing root records: `MX @ mx.zoho.in / mx2 / mx3`, `TXT @ v=spf1 include:zoho.in ~all`,
   `TXT zmail._domainkey`, and the Zoho verification TXT. Resend's SPF lives on `send.gehnaframe.in`, so there is no
   second SPF record on the root domain (a domain must have only one `v=spf1` record).
4. Recommended: add DMARC, which Gmail and Yahoo expect from senders: `TXT _dmarc` → `v=DMARC1; p=none; rua=mailto:hello@gehnaframe.in`.
   Tighten to `p=quarantine` after a few weeks of clean reports.
5. Wait for Resend to show the domain as **Verified**, create an API key with *Sending access* for this domain only,
   and set `RESEND_API_KEY` in Coolify.
