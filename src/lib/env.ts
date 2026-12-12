import "server-only";
import { z } from "zod";

/**
 * Server-only environment. Never import this from a Client Component — none of
 * these values may reach the browser (none are NEXT_PUBLIC_*).
 */
const optional = z
  .string()
  .trim()
  .transform((value) => value || undefined)
  .optional();

const ServerEnvSchema = z.object({
  MONGODB_URI: z
    .string()
    .trim()
    .regex(/^mongodb(\+srv)?:\/\//, "MONGODB_URI must be a mongodb:// or mongodb+srv:// connection string"),
  /** Database name. Defaults to "gehnaframe" when the URI does not name one. */
  MONGODB_DB: optional,
  BETTER_AUTH_SECRET: z.string().trim().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  /** Public origin of the app, e.g. http://localhost:3000 or https://gehnaframe.com. */
  // Trailing slashes would produce "https://site//api/auth/..." links, so drop them.
  BETTER_AUTH_URL: optional.pipe(z.url().optional()).transform((url) => url?.replace(/\/+$/, "")),
  /** Better Auth Infrastructure dashboard key (optional; enables the dash() plugin). */
  BETTER_AUTH_API_KEY: optional,
  GOOGLE_CLIENT_ID: optional,
  GOOGLE_CLIENT_SECRET: optional,
  /** S3 image storage. Credentials come from the AWS SDK default provider chain, not from here. */
  AWS_REGION: optional,
  AWS_S3_BUCKET: optional.pipe(
    z
      .string()
      .regex(/^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$/, "AWS_S3_BUCKET must be a valid S3 bucket name")
      .optional(),
  ),
  /** Transactional email via Resend (https://resend.com). */
  RESEND_API_KEY: optional,
  /** Verified sender, e.g. "GehnaFrame <no-reply@your-domain.com>". */
  EMAIL_FROM: optional,
  /** Inbox that receives contact-form messages (defaults to the public site email). */
  CONTACT_INBOX: optional.pipe(z.email().optional()),
  /** Razorpay payments (https://dashboard.razorpay.com → Account & Settings → API keys / Webhooks). */
  RAZORPAY_KEY_ID: optional,
  RAZORPAY_KEY_SECRET: optional,
  RAZORPAY_WEBHOOK_SECRET: optional,
  /** Tests only: point the Razorpay client at a local fake. Never set in production. */
  RAZORPAY_API_BASE: optional.pipe(z.string().url().optional()),
  /** Invoice seller details (optional). Shown on customer invoices; GST lines appear only when INVOICE_GSTIN is set. */
  INVOICE_LEGAL_NAME: optional,
  INVOICE_ADDRESS: optional,
  INVOICE_GSTIN: optional.pipe(z.string().regex(/^[0-9A-Z]{15}$/, "INVOICE_GSTIN must be a 15-character GSTIN").optional()),
  /** Comma-separated emails allowed into /admin (signed in + verified email). Also receive API failure alerts (src/lib/monitoring). */
  ADMIN_EMAILS: optional,
});

export type ServerEnv = z.infer<typeof ServerEnvSchema>;

let cached: ServerEnv | undefined;

/** Validated server environment. Throws with the names (never the values) of invalid variables. */
export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = ServerEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
    throw new Error(`Invalid server environment:\n  ${problems.join("\n  ")}`);
  }
  cached = parsed.data;
  return cached;
}

export function isGoogleAuthConfigured(): boolean {
  const env = serverEnv();
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

export function isRazorpayConfigured(): boolean {
  const env = serverEnv();
  return Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);
}

/** Lower-cased admin emails from ADMIN_EMAILS. */
export function adminEmails(): Set<string> {
  return new Set(
    (serverEnv().ADMIN_EMAILS ?? "")
      .split(",")
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}
