# syntax=docker/dockerfile:1.7
#
# GehnaFrame production image (Next.js standalone output).
#
# Built on GitHub-hosted runners (see .github/workflows/ci.yml) and pulled by
# Coolify, so the Lightsail server never runs `next build`.
#
# Secrets are NEVER passed to this build. Runtime secrets (MongoDB, Better Auth,
# Gemini, AWS, Razorpay, Resend, …) are injected by Coolify when the container
# starts. Only non-secret, build-time values are accepted as build args below.
#
#   docker build -t gehnaframe:local \
#     --build-arg NEXT_PUBLIC_SITE_URL=https://gehnaframe.in \
#     --build-arg DEPLOYMENT_VERSION=$(git rev-parse HEAD) .

ARG NODE_VERSION=22.20.0

# ---------------------------------------------------------------- base
FROM node:${NODE_VERSION}-alpine AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# ---------------------------------------------------------------- deps
# Install exactly what the lockfile says (includes the linux-musl native
# binaries for Next SWC, Tailwind, lightningcss and sharp).
FROM base AS deps
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm \
    npm ci --no-audit --no-fund

# ---------------------------------------------------------------- build
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Public / build-time configuration (not secrets). These are inlined or
# prerendered at build time, so they must be known here:
#   NEXT_PUBLIC_SITE_URL – absolute site URL for metadata (src/content/site.ts)
#   BILLING_*            – plan prices shown on the prerendered landing page
#                          (src/lib/billing/config.ts); copied into the runtime
#                          image too, so displayed and charged prices always match.
#   DEPLOYMENT_VERSION   – release id (git SHA) for version-skew protection and /api/health.
#   NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN / NEXT_PUBLIC_POSTHOG_HOST – PostHog analytics
#                          (the project token is a public ingestion key, not a secret).
ARG NEXT_PUBLIC_SITE_URL=https://gehnaframe.in
ARG DEPLOYMENT_VERSION
ARG BILLING_STARTER_PRICE_INR
ARG BILLING_STARTER_CREDITS
ARG BILLING_GROWTH_PRICE_INR
ARG BILLING_GROWTH_CREDITS
ARG BILLING_STUDIO_PRICE_INR
ARG BILLING_STUDIO_CREDITS
ARG BILLING_TRIAL_PRICE_INR
ARG BILLING_TRIAL_CREDITS
ARG BILLING_TOPUP_PRICE_INR
ARG BILLING_TOPUP_CREDITS
ARG BILLING_CREDITS_PER_IMAGE
ARG BILLING_LOW_CREDIT_THRESHOLD
# PostHog (public project token + ingestion host). Optional: empty = analytics off.
ARG NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN
ARG NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com
ENV NODE_ENV=production \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=${NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN} \
    NEXT_PUBLIC_POSTHOG_HOST=${NEXT_PUBLIC_POSTHOG_HOST} \
    DEPLOYMENT_VERSION=${DEPLOYMENT_VERSION} \
    BILLING_STARTER_PRICE_INR=${BILLING_STARTER_PRICE_INR} \
    BILLING_STARTER_CREDITS=${BILLING_STARTER_CREDITS} \
    BILLING_GROWTH_PRICE_INR=${BILLING_GROWTH_PRICE_INR} \
    BILLING_GROWTH_CREDITS=${BILLING_GROWTH_CREDITS} \
    BILLING_STUDIO_PRICE_INR=${BILLING_STUDIO_PRICE_INR} \
    BILLING_STUDIO_CREDITS=${BILLING_STUDIO_CREDITS} \
    BILLING_TRIAL_PRICE_INR=${BILLING_TRIAL_PRICE_INR} \
    BILLING_TRIAL_CREDITS=${BILLING_TRIAL_CREDITS} \
    BILLING_TOPUP_PRICE_INR=${BILLING_TOPUP_PRICE_INR} \
    BILLING_TOPUP_CREDITS=${BILLING_TOPUP_CREDITS} \
    BILLING_CREDITS_PER_IMAGE=${BILLING_CREDITS_PER_IMAGE} \
    BILLING_LOW_CREDIT_THRESHOLD=${BILLING_LOW_CREDIT_THRESHOLD}

# `next build` imports server modules that validate their environment on load
# (src/lib/env.ts via src/lib/db/mongodb.ts and src/lib/auth/auth.ts). Nothing
# connects during the build, so obviously-fake placeholders are supplied for
# this single RUN step only: they are not ENV, are not in the final image, and
# real values always come from the runtime environment.
# BETTER_AUTH_URL is the public site URL (not a secret); setting it here only
# silences Better Auth's "base URL not set" warning during the build.
RUN MONGODB_URI="mongodb://build-placeholder.invalid:27017" \
    BETTER_AUTH_SECRET="build-placeholder-not-a-secret-0000000000000000" \
    BETTER_AUTH_URL="${NEXT_PUBLIC_SITE_URL}" \
    npm run build

# ---------------------------------------------------------------- runtime
FROM node:${NODE_VERSION}-alpine AS runner
WORKDIR /app

ARG DEPLOYMENT_VERSION
ARG NEXT_PUBLIC_SITE_URL=https://gehnaframe.in
ARG BILLING_STARTER_PRICE_INR
ARG BILLING_STARTER_CREDITS
ARG BILLING_GROWTH_PRICE_INR
ARG BILLING_GROWTH_CREDITS
ARG BILLING_STUDIO_PRICE_INR
ARG BILLING_STUDIO_CREDITS
ARG BILLING_TRIAL_PRICE_INR
ARG BILLING_TRIAL_CREDITS
ARG BILLING_TOPUP_PRICE_INR
ARG BILLING_TOPUP_CREDITS
ARG BILLING_CREDITS_PER_IMAGE
ARG BILLING_LOW_CREDIT_THRESHOLD
ARG NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN
ARG NEXT_PUBLIC_POSTHOG_HOST=https://us.i.posthog.com

# HOSTNAME/PORT: the standalone server listens on 0.0.0.0:3000.
# NODE_OPTIONS: V8 heap cap sized for a 2 GB host shared with Coolify
# (override in Coolify if the host is larger).
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    NODE_OPTIONS=--max-old-space-size=640 \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN=${NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN} \
    NEXT_PUBLIC_POSTHOG_HOST=${NEXT_PUBLIC_POSTHOG_HOST} \
    DEPLOYMENT_VERSION=${DEPLOYMENT_VERSION} \
    BILLING_STARTER_PRICE_INR=${BILLING_STARTER_PRICE_INR} \
    BILLING_STARTER_CREDITS=${BILLING_STARTER_CREDITS} \
    BILLING_GROWTH_PRICE_INR=${BILLING_GROWTH_PRICE_INR} \
    BILLING_GROWTH_CREDITS=${BILLING_GROWTH_CREDITS} \
    BILLING_STUDIO_PRICE_INR=${BILLING_STUDIO_PRICE_INR} \
    BILLING_STUDIO_CREDITS=${BILLING_STUDIO_CREDITS} \
    BILLING_TRIAL_PRICE_INR=${BILLING_TRIAL_PRICE_INR} \
    BILLING_TRIAL_CREDITS=${BILLING_TRIAL_CREDITS} \
    BILLING_TOPUP_PRICE_INR=${BILLING_TOPUP_PRICE_INR} \
    BILLING_TOPUP_CREDITS=${BILLING_TOPUP_CREDITS} \
    BILLING_CREDITS_PER_IMAGE=${BILLING_CREDITS_PER_IMAGE} \
    BILLING_LOW_CREDIT_THRESHOLD=${BILLING_LOW_CREDIT_THRESHOLD}

LABEL org.opencontainers.image.title="gehnaframe" \
      org.opencontainers.image.revision="${DEPLOYMENT_VERSION}"

# Unprivileged user. Only .next/cache (image optimisation cache) is written at runtime.
RUN addgroup -S -g 1001 nodejs && adduser -S -u 1001 -G nodejs nextjs \
    && mkdir -p .next/cache && chown nextjs:nodejs .next/cache

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

# Liveness only (no DB/Gemini calls). busybox wget avoids starting a second Node process.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1

# Exec form: Node is PID 1 and receives SIGTERM, so Next.js finishes in-flight
# requests and after() callbacks before exiting.
CMD ["node", "server.js"]
