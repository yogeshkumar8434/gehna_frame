# API error monitoring and admin alerts

Every backend API route reports failures to one place, `src/lib/monitoring/`.
It reuses the existing integrations: PostHog (server SDK), Resend (`src/lib/auth/email.ts`),
MongoDB and the structured logger. Nothing is configured per route except one wrapper.

## What is monitored

| Route | Wrapped in | Service in reports |
|---|---|---|
| `/api/auth/*` (Better Auth: sign-in, sign-up, Google, reset, verify) | `src/app/api/auth/[...all]/route.ts` | `auth`, `email`, `mongodb` |
| `/api/generate` (photo generation, NDJSON stream) | `src/app/api/generate/route.ts` | `image_generation`, `gemini`, `s3`, `mongodb` |
| `/api/generations/[id]/image` (presigned S3 download) | `src/app/api/generations/[id]/image/route.ts` | `s3`, `mongodb` |
| `/api/billing/*` (checkout, confirm, cancel, summary, Razorpay webhook) | `src/app/api/billing/*/route.ts` | `razorpay`, `mongodb` |
| `/api/health` | `src/app/api/health/route.ts` | `app` |

On top of the routes:

- **Errors logged anywhere with `logger.error()`** (unless marked `expected: true`) feed the
  same pipeline: email delivery from `after()`, server actions, and errors inside the
  generation stream after the response has started.
- **Exceptions Next.js sees in `onRequestError`** (`src/instrumentation.ts`): pages, server
  actions, and anything thrown out of a route. Each error is reported once, even when
  several layers see it.

The service is worked out from the error class first (`Mongo*` → `mongodb`, `StorageError` → `s3`),
then from where it was logged (`auth/email` → `email`, `billing` → `razorpay`), then from the route.

## What each report contains

Every failure produces one report with these fields:

| Field | Example |
|---|---|
| `route`, `method` | `/api/generations/[id]/image`, `GET` (ids are collapsed) |
| `status_code` | `503` (`null` for errors logged outside a request) |
| `service` | `auth`, `email`, `image_generation`, `gemini`, `s3`, `razorpay`, `mongodb`, `app` |
| `severity` | `info`, `error`, `critical` |
| `error_name`, `error_code` | `MongoServerError`, `storage_unavailable` |
| `error_message` | sanitized, at most 300 characters |
| `request_id` | Cloudflare `cf-ray`, an incoming `x-request-id`, or a new UUID. Also returned to the client in the `x-request-id` response header |
| `occurred_at`, `duration_ms` | ISO time and execution time |
| `handled` | `false` when the exception escaped the handler |
| `alert` | `skipped`, `sent`, `deduplicated`, `rate_limited`, `disabled`, `failed` |

Each report goes to three places:

1. **Coolify runtime logs**: one JSON line, `{"level":"critical","type":"api_error",…}`.
   In Coolify → the application → **Logs**, search for `api_error` or for a request ID.
2. **PostHog**: an `api_error` event. The exception itself also still goes to PostHog error
   tracking as before.
3. **Admin email** through Resend, only for alertable failures (see below).

## Severity and when an email is sent

| Severity | When | Email |
|---|---|---|
| `info` | 4xx answers and expected codes: validation errors, wrong passwords, missing sign-in, rate limits, payment cancellations, `client_disconnected`, the `pause-*` kill switches, insufficient credits | never |
| `error` | 5xx answers, or an unexpected `logger.error` while answering (S3, Gemini, generation), and `forbidden` (403) answers from billing, which real customers never get, so they point to a misconfiguration | yes |
| `critical` | anything thrown out of a handler, and failures of **MongoDB, Razorpay or email delivery** | yes |

The expected codes are listed in `EXPECTED_ERROR_CODES` in `src/lib/monitoring/classify.ts`.
To stop alerting on a new routine failure, add its code there, or log it with
`logger.error(..., { expected: true })`.

### Deduplication and rate limiting

- **Same failure, one email per 30 minutes.** Failures are fingerprinted by
  service + method + route + status + error class + error code. Repeats are counted, and the
  next email for that failure says how many were held back.
- **At most 10 alert emails per hour** in total, across all failures.
- State is stored in MongoDB, collection `monitoring_alerts`, so it is shared by every
  container and survives restarts. Its documents expire automatically through a TTL index.
- **If MongoDB is down**, which is exactly when you need an alert, an in-process store applies
  the same limits.

The limits are `DEDUPE_WINDOW_MS` and `MAX_ALERTS_PER_HOUR` in `src/lib/monitoring/alerts.ts`.

### Safety

- Monitoring never changes a response. The only addition is the `x-request-id` header.
  Exceptions are re-thrown unchanged, and every monitoring step is wrapped so that its own
  failure is swallowed.
- Emails are sent in the background, so they never delay the response.
- **No recursion.** While the monitor runs, `logger.error` calls are ignored. A failed alert
  email is written to the console only, as `{"type":"alert_failed"}`, and is never alerted on.
- **No personal or secret data is collected.** Error messages are sanitized: emails, URLs,
  connection strings, bearer tokens, `password=`/`token=`/`key=` values, Razorpay ids,
  S3 keys, database ids, long tokens and long digit runs (phone and card numbers) are all
  replaced. Request bodies, headers, cookies and user names are never read. From an error
  response body, only the short machine code (`errorCode` / `code`) is read. Events without
  a signed-in user don't create PostHog person profiles. The rules are tested in
  `src/lib/monitoring/monitoring.test.ts`.

## Setup

1. Alerts go to every address in the existing **`ADMIN_EMAILS`** variable (comma-separated,
   the same admins who can open `/admin`), as one email. There is nothing new to configure.
   Emails use the existing `RESEND_API_KEY` and `EMAIL_FROM`. If `ADMIN_EMAILS` is empty,
   everything is still logged and sent to PostHog, but no email is sent.
2. In your mail client (Zoho), add a filter on the subject prefix `[GehnaFrame CRITICAL]`
   so those alerts stand out.

## PostHog dashboard

Create a dashboard named **API health** (Dashboards → New dashboard) with these insights.
All of them use the `api_error` event.

| Insight | How to build it |
|---|---|
| Failures by service | Trends → `api_error`, filter `severity` ≠ `info`, breakdown `service`, last 7 days, daily |
| Critical failures | Trends → `api_error`, filter `severity` = `critical`, total count, hourly |
| Top failing routes | Trends → `api_error`, filter `severity` ≠ `info`, breakdown `route`, display as **Table** |
| Expected failures (context) | Trends → `api_error`, filter `severity` = `info`, breakdown `error_code` (wrong passwords, validation and so on) |
| Slow failures | Trends → `api_error`, math **90th percentile** of `duration_ms`, breakdown `service` |
| Alert outcomes | Trends → `api_error`, filter `alert` is set, breakdown `alert` (shows `deduplicated` / `rate_limited` volume) |

**PostHog alerts** are a backup to the emails, and the Alerts feature is free:

- Open the **Critical failures** insight → **Alerts** → **New alert**: when the hourly value is
  above **0**, notify your email.
- Open **Failures by service** → **Alerts**: when the daily total is above, say, **20**, notify
  your email. This catches slow, steady failure rates that individual emails would hide.
- **Error tracking** → **Alerts**: notify on new issues, as set up in `POSTHOG_SETUP.md`.

To trace one failure, find the `request_id` in the email or on the event, then search for it in
Coolify logs. PostHog Logs carry the same `request_id` attribute.

## Testing it

- Unit tests: `npm test`. `src/lib/monitoring/monitoring.test.ts` covers sanitizing,
  classification, expected-error exclusions, deduplication, the hourly cap, the MongoDB-down
  fallback, the route wrapper (pass-through, 4xx, 5xx, thrown errors, streams), and the
  no-recursion and never-break-the-response guarantees.
- On production, please don't trigger test errors. The first real failure will show up as an
  `api_error` event, and you can check that everything is wired up with
  PostHog → Activity → filter event `api_error`.
