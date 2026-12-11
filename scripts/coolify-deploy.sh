#!/usr/bin/env bash
# Deploy (or check) the GehnaFrame application on Coolify, then verify it.
#
# Used by .github/workflows/ci.yml (automatic deploy after the image is pushed)
# and .github/workflows/deploy.yml (manual deploy / rollback).
#
# Environment:
#   COOLIFY_WEBHOOK  required  Coolify deploy webhook, https://<coolify>/api/v1/deploy?uuid=<app-uuid>[&force=false]
#   COOLIFY_TOKEN    required  Coolify API token (permissions: read + deploy; + write if SET_TAG is used)
#   EXPECTED_SHA     required  40-char commit SHA the site must report at /api/health afterwards
#   SITE_URL         optional  public site, default https://gehnaframe.in
#   MODE             optional  "deploy" (default) or "check" (validate access only, deploy nothing)
#   REQUIRE_TAG      optional  only deploy if Coolify's image tag is exactly this (e.g. "latest");
#                              otherwise skip, so a manual rollback pin is never overridden
#   SET_TAG          optional  set Coolify's image tag to this before deploying (manual rollback)
#   FORCE_REDEPLOY   optional  "true": deploy even if the site already reports EXPECTED_SHA. Used for
#                              workflow re-runs, whose image can differ for the same commit (e.g. a
#                              GitHub Variable such as NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN was changed)
#   DEPLOY_TIMEOUT   optional  seconds to wait for Coolify to finish (default 900)
#   HEALTH_TIMEOUT   optional  seconds to wait for /api/health to report EXPECTED_SHA (default 300)
#
# Never prints the webhook, token, Coolify host or app UUID.

set -euo pipefail

MODE="${MODE:-deploy}"
SITE_URL="${SITE_URL:-https://gehnaframe.in}"
SITE_URL="${SITE_URL%/}"
DEPLOY_TIMEOUT="${DEPLOY_TIMEOUT:-900}"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-300}"
POLL="${POLL_INTERVAL:-10}"
SUMMARY="${GITHUB_STEP_SUMMARY:-/dev/null}"

err() { echo "::error::$*" >&2; exit 1; }
note() { echo "$*"; echo "$*" >> "$SUMMARY"; }
mask() { [ -n "${GITHUB_ACTIONS:-}" ] && echo "::add-mask::$1"; return 0; }

[ -n "${COOLIFY_WEBHOOK:-}" ] || err "COOLIFY_WEBHOOK secret is not set"
[ -n "${COOLIFY_TOKEN:-}" ] || err "COOLIFY_TOKEN secret is not set"
echo "${EXPECTED_SHA:-}" | grep -Eq '^[0-9a-f]{40}$' || err "EXPECTED_SHA must be a full 40-character commit SHA"
case "$MODE" in deploy|check) ;; *) err "MODE must be deploy or check" ;; esac

# --- Parse the webhook: https only, base URL + application UUID -----------------
case "$COOLIFY_WEBHOOK" in https://*) ;; *) err "COOLIFY_WEBHOOK must start with https://" ;; esac
case "$COOLIFY_WEBHOOK" in */api/v1/deploy\?*) ;; *) err "COOLIFY_WEBHOOK must be Coolify's /api/v1/deploy?uuid=… URL" ;; esac
BASE="${COOLIFY_WEBHOOK%%/api/v1/deploy*}"
APP_UUID="$(printf '%s' "${COOLIFY_WEBHOOK#*\?}" | tr '&' '\n' | sed -n 's/^uuid=//p' | head -1)"
echo "$APP_UUID" | grep -Eq '^[A-Za-z0-9_-]+$' || err "COOLIFY_WEBHOOK has no valid uuid= parameter"
mask "$BASE"; mask "$APP_UUID"

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
AUTH=(-H "Authorization: Bearer ${COOLIFY_TOKEN}" -H "Accept: application/json")

# api METHOD PATH [JSON] -> prints HTTP status; body in $TMP/body.json (never echoed whole)
api() {
  local method="$1" path="$2" data="${3:-}"
  local args=(-sS --max-time 30 -o "$TMP/body.json" -w '%{http_code}' -X "$method" "${AUTH[@]}")
  [ -n "$data" ] && args+=(-H "Content-Type: application/json" --data "$data")
  curl "${args[@]}" "$BASE$path" || echo "000"
}
api_message() { jq -r '.message? // .error? // empty' "$TMP/body.json" 2>/dev/null | head -c 300 || true; }

live_release() { curl -fsS --max-time 15 "$SITE_URL/api/health?ts=$(date +%s)" 2>/dev/null | jq -r '.release // empty' 2>/dev/null || true; }

# --- 1. Coolify is reachable and the token can read this application -------------
code="$(api GET "/api/v1/applications/$APP_UUID")"
case "$code" in
  200) ;;
  401|403) err "Coolify rejected COOLIFY_TOKEN (HTTP $code). Check the token and that API access is enabled." ;;
  404) err "Coolify application from COOLIFY_WEBHOOK not found (HTTP 404)." ;;
  000) err "Could not reach Coolify over HTTPS." ;;
  *) err "Coolify API returned HTTP $code: $(api_message)" ;;
esac
IMAGE_NAME="$(jq -r '.docker_registry_image_name // empty' "$TMP/body.json")"
IMAGE_TAG="$(jq -r '.docker_registry_image_tag // empty' "$TMP/body.json")"
echo "Coolify application OK — image ${IMAGE_NAME:-?}:${IMAGE_TAG:-?}"

# --- 2. Optional: pin a tag (manual deploy / rollback) ---------------------------
if [ -n "${SET_TAG:-}" ] && [ "$MODE" = deploy ]; then
  body="$(jq -n --arg t "$SET_TAG" '{docker_registry_image_tag: $t}')"
  code="$(api PATCH "/api/v1/applications/$APP_UUID" "$body")"
  [ "$code" -lt 300 ] 2>/dev/null || err "Could not set Coolify image tag (HTTP $code): $(api_message)"
  IMAGE_TAG="$SET_TAG"
  echo "Coolify image tag set to $SET_TAG"
fi

# --- 3. Respect a rollback pin ---------------------------------------------------
if [ -n "${REQUIRE_TAG:-}" ] && [ "$IMAGE_TAG" != "$REQUIRE_TAG" ]; then
  note "::warning::Skipping automatic deploy: Coolify is pinned to tag \`$IMAGE_TAG\` (expected \`$REQUIRE_TAG\`). Set the tag back to \`$REQUIRE_TAG\` in Coolify to resume automatic deploys."
  exit 0
fi

current="$(live_release)"
echo "Live release before deploy: ${current:-unknown}"

if [ "$MODE" = check ]; then
  note "### Coolify check passed"
  note "Token accepted, application found (tag \`${IMAGE_TAG:-?}\`), site reports release \`${current:-unknown}\`. Nothing was deployed."
  exit 0
fi

# --- 4. Already live? (duplicate triggers do nothing) -----------------------------
# A re-run of the same commit is NOT a duplicate: its image was rebuilt and may
# differ (build-time Variables are baked into the bundle), so it is deployed.
same_release=false
if [ "$current" = "$EXPECTED_SHA" ]; then same_release=true; fi
if [ "$same_release" = true ] && [ -z "${SET_TAG:-}" ] && [ "${FORCE_REDEPLOY:-false}" != true ]; then
  note "### Already deployed"
  note "$SITE_URL already serves \`$EXPECTED_SHA\`; no new deployment triggered."
  exit 0
fi
if [ "$same_release" = true ]; then
  echo "Redeploying $EXPECTED_SHA: re-run or rollback, the rebuilt image may differ from the running one."
fi
triggered_at="$(date +%s)"

# --- 5. Trigger the deployment (authenticated POST) -------------------------------
code="$(curl -sS --max-time 60 -o "$TMP/body.json" -w '%{http_code}' -X POST "${AUTH[@]}" "$COOLIFY_WEBHOOK" || echo 000)"
[ "$code" -ge 200 ] 2>/dev/null && [ "$code" -lt 300 ] || err "Coolify deploy webhook failed (HTTP $code): $(api_message)"
DEPLOYMENT_UUID="$(jq -r '.deployments[0].deployment_uuid // .deployment_uuid // empty' "$TMP/body.json")"
[ -n "$DEPLOYMENT_UUID" ] || err "Coolify accepted the request but returned no deployment id: $(api_message)"
echo "Coolify deployment queued: $DEPLOYMENT_UUID"

# --- 6. Wait for Coolify to finish ------------------------------------------------
status=""; waited=0
while [ "$waited" -lt "$DEPLOY_TIMEOUT" ]; do
  code="$(api GET "/api/v1/deployments/$DEPLOYMENT_UUID")"
  if [ "$code" = 200 ]; then
    status="$(jq -r '.status // empty' "$TMP/body.json")"
    case "$status" in
      finished) break ;;
      failed|cancelled*|error) err "Coolify deployment $DEPLOYMENT_UUID ended with status '$status'. The previous container keeps serving; check the deployment logs in Coolify." ;;
    esac
  fi
  sleep "$POLL"; waited=$((waited + POLL))
done
[ "$status" = finished ] || err "Coolify deployment $DEPLOYMENT_UUID did not finish within ${DEPLOY_TIMEOUT}s (last status: ${status:-unknown})."
echo "Coolify deployment finished"

# --- 7. Verify the site serves the new release -------------------------------------
waited=0
while [ "$waited" -lt "$HEALTH_TIMEOUT" ]; do
  release="$(live_release)"
  # Same commit as before: the release id can't tell old and new containers
  # apart, so also require a container started after this deployment began.
  if [ "$release" = "$EXPECTED_SHA" ] && [ "$same_release" = true ]; then
    uptime="$(curl -fsS --max-time 15 "$SITE_URL/api/health?ts=$(date +%s)" 2>/dev/null | jq -r '.uptimeSeconds // empty' 2>/dev/null || true)"
    if [ -z "$uptime" ] || [ "$uptime" -gt $(( $(date +%s) - triggered_at + 30 )) ]; then release="old-container"; fi
  fi
  if [ "$release" = "$EXPECTED_SHA" ]; then
    note "### Deployed \`$EXPECTED_SHA\`"
    note "$SITE_URL/api/health reports the new release (Coolify deployment \`$DEPLOYMENT_UUID\`)."
    exit 0
  fi
  sleep "$POLL"; waited=$((waited + POLL))
done
err "$SITE_URL/api/health reports '${release:-unreachable}', not $EXPECTED_SHA, ${HEALTH_TIMEOUT}s after Coolify finished. Check that Coolify's image is ${IMAGE_NAME:-the GHCR image}:${IMAGE_TAG:-latest} and look at the container logs."
