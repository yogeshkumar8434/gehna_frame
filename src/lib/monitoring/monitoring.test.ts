import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { logger } from "@/lib/logger";
import { composeAlertEmail, DEDUPE_WINDOW_MS, dispatchAlert, MAX_ALERTS_PER_HOUR, memoryAlertStore, type AlertEmail, type AlertStore } from "./alerts";
import { withApiMonitoring } from "./api-monitor";
import { classifySeverity, fingerprint, inferService, normalizeRoute, sanitizeErrorMessage, shouldAlert, type FailureReport } from "./classify";
import { buildReport, reportFailure, setMonitoringSinksForTests, wasMonitored } from "./report";

// ---------------------------------------------------------------------------
// helpers

type Captured = { report: FailureReport; alert: string };

function recordSinks(options: { alert?: (report: FailureReport) => Promise<"sent" | "failed">; throwInLog?: boolean } = {}) {
  const logs: string[] = [];
  const captured: Captured[] = [];
  const alerted: FailureReport[] = [];
  const restore = setMonitoringSinksForTests({
    log: (line) => {
      if (options.throwInLog) throw new Error("log sink down");
      logs.push(line);
    },
    capture: (report, alert) => captured.push({ report, alert }),
    alert: async (report) => {
      alerted.push(report);
      return options.alert ? options.alert(report) : "sent";
    },
  });
  return { logs, captured, alerted, restore };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

const req = (path: string, init: RequestInit & { headers?: Record<string, string> } = {}) => new Request(`https://gehnaframe.in${path}`, { method: "POST", ...init });
const jsonResponse = (body: object, status: number) => Response.json(body, { status });

function sampleReport(overrides: Partial<FailureReport> = {}): FailureReport {
  return buildReport({ route: "/api/billing/checkout", method: "POST", statusCode: 500, error: new Error("boom"), component: "billing", requestId: "req-123456", durationMs: 42, ...overrides });
}

// ---------------------------------------------------------------------------

describe("monitoring: sanitizing", () => {
  it("removes secrets, personal data, ids and connection strings from error messages", () => {
    const raw =
      "connect failed mongodb+srv://admin:hunter2@cluster0.example.net/db for priya@example.com " +
      "at https://bucket.s3.amazonaws.com/originals/abc/def.png?X-Amz-Signature=deadbeef " +
      "password=hunter2 token: abcdefghijklmnopqrstuvwxyz123456 Bearer eyJhbGciOi.payload.sig " +
      "user 0123456789abcdef01234567 order_N8x7Kq2LmP0aZb paid via 4111 1111 1111 1111 phone +91 98765 43210 " +
      "key generated/0123456789abcdef01234567/x.png";
    const clean = sanitizeErrorMessage(new Error(raw));
    for (const leaked of ["hunter2", "priya@example.com", "amazonaws", "X-Amz", "abcdefghijklmnopqrstuvwxyz123456", "eyJhbGciOi", "0123456789abcdef01234567", "order_N8x7Kq2LmP0aZb", "4111", "98765", "cluster0"]) {
      assert.ok(!clean.includes(leaked), `leaked "${leaked}" in: ${clean}`);
    }
    assert.match(clean, /\[connection-string\]/);
    assert.match(clean, /\[email\]/);
    assert.ok(clean.length <= 300);
  });

  it("keeps ordinary messages readable and handles non-Error values", () => {
    assert.equal(sanitizeErrorMessage(new Error("Email provider returned 500: internal error")), "Email provider returned 500: internal error");
    assert.equal(sanitizeErrorMessage(undefined), "(no message)");
    assert.equal(sanitizeErrorMessage("timed out"), "timed out");
  });

  it("normalizes ids in routes", () => {
    assert.equal(normalizeRoute("/api/generations/0123456789abcdef01234567/image?variant=original"), "/api/generations/[id]/image");
    assert.equal(normalizeRoute("/api/auth/sign-in/email"), "/api/auth/sign-in/email");
  });
});

describe("monitoring: classification", () => {
  it("infers the failing service from the error, the logger component and the route", () => {
    assert.equal(inferService({ route: "/api/generate", errorName: "MongoServerError" }), "mongodb");
    assert.equal(inferService({ route: "/api/generate", errorName: "StorageError" }), "s3");
    assert.equal(inferService({ route: "/api/auth/sign-up/email", component: "auth/email" }), "email");
    assert.equal(inferService({ route: "/api/billing/webhook", component: "billing" }), "razorpay");
    assert.equal(inferService({ route: "/api/auth/sign-in/email" }), "auth");
    assert.equal(inferService({ route: "/api/generate", component: "api/generate", errorName: "AgentError" }), "image_generation");
    assert.equal(inferService({ route: "/api/generations/[id]/image" }), "s3");
  });

  it("never alerts on expected outcomes: validation, wrong passwords, cancellations, kill switches", () => {
    for (const errorCode of ["invalid_request", "INVALID_EMAIL_OR_PASSWORD", "client_disconnected", "payment_cancelled", "generation_paused", "insufficient_credits", "SIGN_UPS_PAUSED"]) {
      const severity = classifySeverity({ statusCode: errorCode === "generation_paused" ? 503 : 400, thrown: false, hasError: false, service: "auth", errorCode });
      assert.equal(severity, "info", errorCode);
      assert.equal(shouldAlert(severity), false, errorCode);
    }
    assert.equal(classifySeverity({ statusCode: 401, thrown: false, hasError: false, service: "auth" }), "info");
    assert.equal(classifySeverity({ statusCode: 404, thrown: false, hasError: false, service: "s3" }), "info");
  });

  it("alerts on 403 forbidden: real customers never get it, so it signals a misconfiguration", () => {
    const severity = classifySeverity({ statusCode: 403, thrown: false, hasError: false, service: "razorpay", errorCode: "forbidden" });
    assert.equal(severity, "error");
    assert.equal(shouldAlert(severity), true);
  });

  it("alerts on unexpected failures; payments, database and email are critical", () => {
    assert.equal(classifySeverity({ statusCode: 503, thrown: false, hasError: true, service: "s3" }), "error");
    assert.equal(classifySeverity({ statusCode: 500, thrown: false, hasError: false, service: "image_generation" }), "error");
    assert.equal(classifySeverity({ statusCode: 500, thrown: false, hasError: true, service: "razorpay" }), "critical");
    assert.equal(classifySeverity({ statusCode: 503, thrown: false, hasError: true, service: "mongodb" }), "critical");
    assert.equal(classifySeverity({ statusCode: null, thrown: false, hasError: true, service: "email" }), "critical");
    assert.equal(classifySeverity({ statusCode: 500, thrown: true, hasError: true, service: "app" }), "critical");
    // An internal error logged while the request still succeeded (e.g. a refund failed) is still worth an alert.
    assert.equal(classifySeverity({ statusCode: 200, thrown: false, hasError: true, service: "razorpay" }), "critical");
  });

  it("fingerprints the same failure identically and different failures differently", () => {
    const a = sampleReport({ message: "timeout after 1500 ms" });
    const b = sampleReport({ message: "timeout after 1734 ms" });
    const c = sampleReport({ route: "/api/billing/confirm" });
    assert.equal(fingerprint(a), fingerprint(b));
    assert.notEqual(fingerprint(a), fingerprint(c));
  });

  it("builds a complete report", () => {
    const report = sampleReport();
    assert.equal(report.route, "/api/billing/checkout");
    assert.equal(report.method, "POST");
    assert.equal(report.statusCode, 500);
    assert.equal(report.service, "razorpay");
    assert.equal(report.severity, "critical");
    assert.equal(report.requestId, "req-123456");
    assert.equal(report.durationMs, 42);
    assert.equal(report.handled, true);
    assert.match(report.timestamp, /^\d{4}-\d{2}-\d{2}T/);
  });
});

describe("monitoring: alert deduplication and rate limiting", () => {
  const sent: AlertEmail[] = [];
  const deps = (store: AlertStore, now: () => Date) => ({
    recipients: ["admin@example.com"],
    store,
    fallbackStore: memoryAlertStore(),
    now,
    send: async (email: AlertEmail) => {
      sent.push(email);
    },
  });
  beforeEach(() => {
    sent.length = 0;
  });

  it("emails a failure once per window and reports how many repeats were held back", async () => {
    let t = Date.parse("2026-12-12T10:00:00Z");
    const d = deps(memoryAlertStore(), () => new Date(t));
    const report = sampleReport();
    assert.equal(await dispatchAlert(report, d), "sent");
    assert.equal(await dispatchAlert(report, d), "deduplicated");
    assert.equal(await dispatchAlert(report, d), "deduplicated");
    t += DEDUPE_WINDOW_MS + 1;
    assert.equal(await dispatchAlert(report, d), "sent");
    assert.equal(sent.length, 2);
    assert.match(sent[1].text, /2 identical failure\(s\) since the last alert/);
  });

  it("caps the total number of emails per hour", async () => {
    const t = Date.parse("2026-12-12T11:00:00Z");
    const d = deps(memoryAlertStore(), () => new Date(t));
    const outcomes = [];
    for (let i = 0; i < MAX_ALERTS_PER_HOUR + 5; i++) outcomes.push(await dispatchAlert(sampleReport({ route: `/api/route-${i}` }), d));
    assert.equal(outcomes.filter((o) => o === "sent").length, MAX_ALERTS_PER_HOUR);
    assert.equal(outcomes.filter((o) => o === "rate_limited").length, 5);
  });

  it("falls back to the in-process store when the persistent store is down", async () => {
    const broken: AlertStore = {
      claim: async () => {
        throw new Error("MongoNetworkError");
      },
      takeHourlySlot: async () => {
        throw new Error("MongoNetworkError");
      },
    };
    const d = deps(broken, () => new Date("2026-12-12T12:00:00Z"));
    assert.equal(await dispatchAlert(sampleReport(), d), "sent");
    assert.equal(await dispatchAlert(sampleReport(), d), "deduplicated");
  });

  it("does nothing without a recipient and never throws when sending fails", async () => {
    assert.equal(await dispatchAlert(sampleReport(), { ...deps(memoryAlertStore(), () => new Date()), recipients: [] }), "disabled");
    const failing = { ...deps(memoryAlertStore(), () => new Date()), send: async () => Promise.reject(new Error("Resend 500")) };
    assert.equal(await dispatchAlert(sampleReport(), failing), "failed");
  });

  it("alert emails contain only the sanitized report", () => {
    const report = buildReport({ route: "/api/generate", method: "POST", statusCode: 503, error: new Error("S3 put failed for priya@example.com originals/u1/x.png"), component: "api/generate" });
    const email = composeAlertEmail(report, { to: ["admin@example.com"], fingerprint: "abc", suppressed: 0 });
    assert.ok(!email.text.includes("priya@example.com"));
    assert.ok(!email.html.includes("originals/u1"));
    assert.match(email.subject, /^\[GehnaFrame (ERROR|CRITICAL)\]/);
    assert.match(email.text, /Request ID/);
  });
});

describe("monitoring: route wrapper", () => {
  let sinks: ReturnType<typeof recordSinks>;
  afterEach(() => sinks?.restore());

  it("passes successful responses through untouched and reports nothing", async () => {
    sinks = recordSinks();
    const handler = withApiMonitoring(async () => jsonResponse({ ok: true }, 200));
    const response = await handler(req("/api/billing/summary", { method: "GET" }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    assert.ok(response.headers.get("x-request-id"));
    await flush();
    assert.equal(sinks.logs.length, 0);
    assert.equal(sinks.captured.length, 0);
  });

  it("records expected 4xx answers as info without alerting", async () => {
    sinks = recordSinks();
    const handler = withApiMonitoring(async () => jsonResponse({ code: "INVALID_EMAIL_OR_PASSWORD", message: "Invalid email or password" }, 401));
    const response = await handler(req("/api/auth/sign-in/email"));
    assert.equal(response.status, 401);
    await flush();
    assert.equal(sinks.captured.length, 1);
    assert.equal(sinks.captured[0].report.severity, "info");
    assert.equal(sinks.captured[0].report.errorCode, "INVALID_EMAIL_OR_PASSWORD");
    assert.equal(sinks.captured[0].alert, "skipped");
    assert.equal(sinks.alerted.length, 0);
  });

  it("reports a handled 5xx once, with the error logged during the request, status, timing and request id", async () => {
    sinks = recordSinks();
    const handler = withApiMonitoring(async () => {
      const failure = new Error("connection reset");
      failure.name = "MongoNetworkError";
      logger.error("api/generate", "session check failed", failure);
      return jsonResponse({ status: "error", errorCode: "auth_unavailable" }, 503);
    });
    const response = await handler(req("/api/generate", { headers: { "cf-ray": "8f1e2d3c4b5a6978-BOM" } }));
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("x-request-id"), "8f1e2d3c4b5a6978-BOM");
    await flush();
    assert.equal(sinks.alerted.length, 1);
    const report = sinks.alerted[0];
    assert.equal(report.statusCode, 503);
    assert.equal(report.service, "mongodb");
    assert.equal(report.severity, "critical");
    assert.equal(report.errorCode, "auth_unavailable");
    assert.equal(report.requestId, "8f1e2d3c4b5a6978-BOM");
    assert.equal(report.handled, true);
    assert.ok(report.durationMs !== null && report.durationMs >= 0);
    assert.equal(sinks.captured.length, 1);
    assert.equal(sinks.captured[0].alert, "sent");
    // structured runtime log line
    const line = JSON.parse(sinks.logs[0]);
    assert.equal(line.type, "api_error");
    assert.equal(line.route, "/api/generate");
  });

  it("does not alert on intentional kill-switch answers", async () => {
    sinks = recordSinks();
    const handler = withApiMonitoring(async () => jsonResponse({ errorCode: "checkout_paused" }, 503));
    await handler(req("/api/billing/checkout"));
    await flush();
    assert.equal(sinks.alerted.length, 0);
    assert.equal(sinks.captured[0].report.severity, "info");
  });

  it("reports unhandled exceptions as critical and re-throws them unchanged", async () => {
    sinks = recordSinks();
    const boom = new TypeError("Cannot read properties of undefined");
    const handler = withApiMonitoring(async () => {
      throw boom;
    });
    await assert.rejects(handler(req("/api/billing/confirm")), (error) => error === boom);
    await flush();
    assert.equal(sinks.alerted.length, 1);
    assert.equal(sinks.alerted[0].handled, false);
    assert.equal(sinks.alerted[0].severity, "critical");
    assert.ok(wasMonitored(boom), "so onRequestError doesn't report it again");
  });

  it("reports errors logged after the response (streams) on their own", async () => {
    sinks = recordSinks();
    let streamDone!: () => void;
    const finished = new Promise<void>((resolve) => (streamDone = resolve));
    const handler = withApiMonitoring(async () => {
      // Like the NDJSON stream in /api/generate: work continues after the 200 is returned.
      setTimeout(() => {
        logger.error("api/generate", "generation_failed", new Error("model returned no image"), { http_status: 502, error_code: "generation_failed" });
        streamDone();
      }, 20);
      return new Response("streaming", { status: 200 });
    });
    const response = await handler(req("/api/generate"));
    assert.equal(response.status, 200);
    await flush();
    assert.equal(sinks.alerted.length, 0);
    await finished;
    await flush();
    assert.equal(sinks.alerted.length, 1);
    assert.equal(sinks.alerted[0].statusCode, 502);
    assert.equal(sinks.alerted[0].route, "/api/generate");
    assert.ok(sinks.alerted[0].requestId);
  });

  it("ignores errors logged as expected", async () => {
    sinks = recordSinks();
    const handler = withApiMonitoring(async () => {
      logger.error("agent", "provider busy", new Error("503 overloaded"), { expected: true });
      return jsonResponse({ ok: true }, 200);
    });
    await handler(req("/api/generate"));
    await flush();
    assert.equal(sinks.captured.length, 0);
  });

  it("never breaks the response when monitoring itself fails, and never recurses", async () => {
    let alertCalls = 0;
    sinks = recordSinks({
      throwInLog: true,
      alert: async () => {
        alertCalls++;
        // A failure inside alerting (e.g. Resend down) must not trigger another alert.
        logger.error("auth/email", "send failed", new Error("Email provider returned 500"));
        throw new Error("Resend down");
      },
    });
    const handler = withApiMonitoring(async () => jsonResponse({ errorCode: "internal" }, 500));
    const response = await handler(req("/api/billing/cancel"));
    assert.equal(response.status, 500);
    assert.deepEqual(await response.json(), { errorCode: "internal" });
    await flush();
    assert.equal(alertCalls, 0, "log sink threw before alerting; the request was unaffected");

    sinks.restore();
    sinks = recordSinks({
      alert: async () => {
        alertCalls++;
        logger.error("auth/email", "send failed", new Error("Email provider returned 500"));
        return "failed";
      },
    });
    await handler(req("/api/billing/cancel"));
    await flush();
    await flush();
    assert.equal(alertCalls, 1, "the error logged while alerting did not start a second alert");
  });

  it("direct reports outside a request still work (server actions, background jobs)", async () => {
    sinks = recordSinks();
    const report = reportFailure({ route: "(auth/email)", method: "-", statusCode: null, error: new Error("Email provider returned 422"), component: "auth/email" });
    assert.equal(report?.service, "email");
    assert.equal(report?.severity, "critical");
    await flush();
    assert.equal(sinks.alerted.length, 1);
  });
});
