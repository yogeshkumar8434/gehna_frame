import "server-only";
import type { Collection, ObjectId } from "mongodb";
import { db } from "./mongodb";
import type { GenerationRunStatus } from "./generation-types";
import { logger } from "@/lib/logger";

/**
 * App-owned collections. Better Auth manages its own (`user`, `session`,
 * `account`, `verification`, `rateLimit`) and their indexes.
 */

export interface GenerationDoc {
  _id: ObjectId;
  /** Better Auth user `_id`. The owner of both images. */
  userId: ObjectId;
  status: GenerationRunStatus;
  jewelleryType: string | null;
  models: { vision: string | null; image: string | null };
  /** Metadata about the upload. `fileName` is display-only, never a storage key. */
  input: { fileName: string; mimeType: string; bytes: number; style?: string; format?: string; category?: string | null };
  /** Private S3 object keys (`originals/{userId}/…`, `generated/{userId}/…`). Never image bytes. */
  originalImageKey: string | null;
  generatedImageKey: string | null;
  output: { mimeType: string; bytes: number; watermarked?: boolean } | null;
  metadata: {
    qualityStatus?: string;
    failedChecks?: string[];
    timingsMs?: Record<string, number>;
  };
  error: { code: string; message: string } | null;
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
}

/**
 * Credits. `credit_ledger` is the append-only source of truth; a balance is the
 * sum of a user's `amount`s. `credit_accounts` caches that sum for fast reads
 * and is updated in the same transaction as each ledger insert
 * (see src/lib/billing/credits.ts).
 */
export type CreditEntryReason =
  | "grant" // free credits (e.g. sign-up bonus)
  | "purchase" // one-time top-up pack
  | "subscription" // monthly plan payment
  | "generation" // spent on a photo
  | "refund" // a charged photo was not delivered
  | "adjustment"; // manual change by an admin

export interface CreditLedgerDoc {
  _id: ObjectId;
  userId: ObjectId;
  /** Positive adds credits, negative spends them. Integer. */
  amount: number;
  reason: CreditEntryReason;
  /** Set when reason is "generation" or "refund". */
  generationId: ObjectId | null;
  /** External reference, e.g. a Razorpay payment id. */
  externalRef: string | null;
  /** Makes retries safe: the same key can only be recorded once per user. */
  idempotencyKey: string;
  balanceAfter: number;
  /**
   * The part of `amount` that is free (sign-up) credits: positive on the grant,
   * negative when a photo was paid for with free credits (it is watermarked),
   * positive again on its refund. Missing = 0.
   */
  free?: number;
  /** Short human-readable note (admin adjustments, plan names). */
  note?: string | null;
  /** Admin user who made an adjustment. */
  actorId?: ObjectId | null;
  createdAt: Date;
}

export interface CreditAccountDoc {
  _id: ObjectId;
  userId: ObjectId;
  balance: number;
  /** How many of `balance` are free sign-up credits (missing = 0). Always ≤ balance. */
  freeBalance?: number;
  /** Last time a low-credit reminder email was sent. */
  lowCreditNotifiedAt?: Date | null;
  updatedAt: Date;
}

/**
 * One free sign-up grant per verified email address, ever: `_id` is the
 * normalised address (src/lib/billing/free-credits.ts), so deleting an account
 * and signing up again with the same email does not grant again. A bought trial
 * pack is remembered the same way, under `trial:{address}`.
 */
export interface FreeCreditGrantDoc {
  _id: string;
  userId: ObjectId;
  credits: number;
  createdAt: Date;
}

export type PaymentKind = "topup" | "subscription";

/** One Razorpay checkout we created: a top-up order or a subscription signup. */
export interface PaymentDoc {
  _id: ObjectId;
  userId: ObjectId;
  kind: PaymentKind;
  /** Razorpay order id (top-ups). */
  razorpayOrderId: string | null;
  /** Razorpay subscription id (plans). */
  razorpaySubscriptionId: string | null;
  planId: string | null;
  /**
   * Which one-time pack a top-up order is for (missing on older records = "topup").
   * "plan": a one-time credit pack (planId: starter | growth | studio). "topup": the retired
   * 10-credit top-up (no longer sold; old orders still settle).
   */
  pack?: "topup" | "trial" | "plan";
  amountPaise: number;
  credits: number;
  status: "created" | "paid" | "failed";
  razorpayPaymentId: string | null;
  /** Set when Razorpay reports a refund on this payment (refunds are issued manually). */
  refundedAt?: Date | null;
  /** Last time we asked Razorpay about this order (missed-payment recovery). */
  lastCheckedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Razorpay subscription status (https://razorpay.com/docs/api/payments/subscriptions/). */
export type SubscriptionStatus =
  | "created"
  | "authenticated"
  | "active"
  | "pending"
  | "halted"
  | "paused"
  | "cancelled"
  | "completed"
  | "expired";

export interface SubscriptionDoc {
  _id: ObjectId;
  userId: ObjectId;
  planId: string;
  /** Credits granted per paid month, fixed when the subscription was created. */
  creditsPerMonth: number;
  amountPaise: number;
  razorpaySubscriptionId: string;
  razorpayPlanId: string;
  status: SubscriptionStatus;
  /** End of the current paid period. */
  currentEnd: Date | null;
  /** True once the user asked to cancel at the end of the period. */
  cancelAtPeriodEnd: boolean;
  /** Last time we asked Razorpay for this subscription's paid invoices. */
  lastCheckedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Razorpay plan ids we created, keyed by plan + price + credits (prices come from env). */
export interface RazorpayPlanDoc {
  _id: string;
  razorpayPlanId: string;
  createdAt: Date;
}

/** Processed Razorpay webhook event ids, so redeliveries are ignored. */
export interface WebhookEventDoc {
  _id: string;
  event: string;
  receivedAt: Date;
}

/** A message sent through the /contact form (kept even if the email notification fails). */
export interface ContactMessageDoc {
  _id: ObjectId;
  name: string;
  email: string;
  topic: string;
  message: string;
  phone?: string;
  /** Hashed client IP, only for rate limiting. */
  ipHash: string;
  /** Whether the notification email to the inbox was sent. */
  emailed: boolean;
  /** Admin follow-up. Missing on older messages, which count as "new". */
  status?: "new" | "handled";
  handledAt?: Date | null;
  handledBy?: string | null;
  /** Internal note from the admin (never shown to the sender). */
  adminNote?: string | null;
  createdAt: Date;
}

/**
 * "A photo didn't come out right?": a customer's note on up to 5 of their own
 * photos, so the team can improve the AI (not a refund request). Keeps the
 * generation ids and their private S3 keys as they were when sent, never copies
 * of the images.
 */
export interface PhotoFeedbackDoc {
  _id: ObjectId;
  /** Better Auth user `_id`. The owner of every photo listed. */
  userId: ObjectId;
  photos: {
    generationId: ObjectId;
    generatedImageKey: string;
    originalImageKey: string | null;
    style: string | null;
    jewelleryType: string | null;
  }[];
  /** Ids from FEEDBACK_REASONS (src/lib/feedback/schema.ts). */
  reasons: string[];
  /** Trimmed, at most 1,000 characters. */
  text: string;
  /** Language of the page it was sent from ("en" | "hi"). */
  locale: string;
  status: "new" | "reviewed";
  reviewedAt: Date | null;
  reviewedBy: string | null;
  createdAt: Date;
}

export const generations = (): Collection<GenerationDoc> => db.collection<GenerationDoc>("generations");
export const creditLedger = (): Collection<CreditLedgerDoc> => db.collection<CreditLedgerDoc>("credit_ledger");
export const creditAccounts = (): Collection<CreditAccountDoc> => db.collection<CreditAccountDoc>("credit_accounts");
export const freeCreditGrants = (): Collection<FreeCreditGrantDoc> => db.collection<FreeCreditGrantDoc>("free_credit_grants");
export const payments = (): Collection<PaymentDoc> => db.collection<PaymentDoc>("payments");
export const subscriptions = (): Collection<SubscriptionDoc> => db.collection<SubscriptionDoc>("subscriptions");
export const razorpayPlans = (): Collection<RazorpayPlanDoc> => db.collection<RazorpayPlanDoc>("razorpay_plans");
export const webhookEvents = (): Collection<WebhookEventDoc> => db.collection<WebhookEventDoc>("webhook_events");
export const contactMessages = (): Collection<ContactMessageDoc> => db.collection<ContactMessageDoc>("contact_messages");
export const photoFeedback = (): Collection<PhotoFeedbackDoc> => db.collection<PhotoFeedbackDoc>("photo_feedback");

let indexesReady: Promise<void> | undefined;

/**
 * Create app indexes once per server process. `createIndexes` is idempotent.
 * A failure is logged and retried on the next call rather than breaking requests.
 */
export function ensureIndexes(): Promise<void> {
  indexesReady ??= Promise.all([
    generations().createIndexes([
      // "My generations", newest first.
      { key: { userId: 1, createdAt: -1 }, name: "userId_createdAt" },
      // Find runs stuck in "processing" (e.g. a crashed server) for cleanup.
      { key: { updatedAt: 1 }, name: "processing_updatedAt", partialFilterExpression: { status: "processing" } },
      // Per-user concurrency limit on in-progress runs.
      {
        key: { userId: 1, updatedAt: 1 },
        name: "processing_userId_updatedAt",
        partialFilterExpression: { status: "processing" },
      },
    ]),
    creditLedger().createIndexes([
      { key: { userId: 1, createdAt: -1 }, name: "userId_createdAt" },
      { key: { userId: 1, idempotencyKey: 1 }, name: "userId_idempotencyKey", unique: true },
    ]),
    creditAccounts().createIndexes([{ key: { userId: 1 }, name: "userId", unique: true }]),
    payments().createIndexes([
      { key: { razorpayOrderId: 1 }, name: "razorpayOrderId", unique: true, partialFilterExpression: { razorpayOrderId: { $type: "string" } } },
      { key: { razorpaySubscriptionId: 1 }, name: "razorpaySubscriptionId", partialFilterExpression: { razorpaySubscriptionId: { $type: "string" } } },
      { key: { userId: 1, createdAt: -1 }, name: "userId_createdAt" },
    ]),
    subscriptions().createIndexes([
      { key: { razorpaySubscriptionId: 1 }, name: "razorpaySubscriptionId", unique: true },
      { key: { userId: 1, createdAt: -1 }, name: "userId_createdAt" },
    ]),
    // Keep processed webhook ids for 30 days (Razorpay retries for up to 24 hours).
    webhookEvents().createIndexes([{ key: { receivedAt: 1 }, name: "receivedAt_ttl", expireAfterSeconds: 30 * 24 * 3600 }]),
    contactMessages().createIndexes([
      { key: { createdAt: -1 }, name: "createdAt" },
      { key: { ipHash: 1, createdAt: -1 }, name: "ipHash_createdAt" },
    ]),
    photoFeedback().createIndexes([
      // Admin list, newest first (optionally by status).
      { key: { createdAt: -1 }, name: "createdAt" },
      { key: { status: 1, createdAt: -1 }, name: "status_createdAt" },
      // "Your feedback" and the per-user daily cap.
      { key: { userId: 1, createdAt: -1 }, name: "userId_createdAt" },
    ]),
  ]).then(
    () => undefined,
    (error: unknown) => {
      indexesReady = undefined;
      logger.error("db", "index setup failed", error);
    },
  );
  return indexesReady;
}
