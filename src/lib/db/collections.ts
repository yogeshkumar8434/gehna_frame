import "server-only";
import type { Collection, ObjectId } from "mongodb";
import { db } from "./mongodb";
import type { GenerationRunStatus } from "./generation-types";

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
  input: { fileName: string; mimeType: string; bytes: number };
  /** Private S3 object keys (`originals/{userId}/…`, `generated/{userId}/…`). Never image bytes. */
  originalImageKey: string | null;
  generatedImageKey: string | null;
  output: { mimeType: string; bytes: number } | null;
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
 * Credits — data model only, for future billing. Nothing grants, charges or
 * enforces credits yet, and no pricing or allowance rules are defined.
 *
 * `credit_ledger` is the append-only source of truth; a balance is the sum of
 * a user's `amount`s. `credit_accounts` caches that sum for fast reads and
 * must be updated in the same transaction as the ledger insert.
 */
export type CreditEntryReason = "grant" | "purchase" | "generation" | "refund" | "adjustment";

export interface CreditLedgerDoc {
  _id: ObjectId;
  userId: ObjectId;
  /** Positive adds credits, negative spends them. Integer. */
  amount: number;
  reason: CreditEntryReason;
  /** Set when reason is "generation" or "refund". */
  generationId: ObjectId | null;
  /** External reference, e.g. a payment provider id, once payments exist. */
  externalRef: string | null;
  /** Makes retries safe: the same key can only be recorded once per user. */
  idempotencyKey: string;
  balanceAfter: number;
  createdAt: Date;
}

export interface CreditAccountDoc {
  _id: ObjectId;
  userId: ObjectId;
  balance: number;
  updatedAt: Date;
}

export const generations = (): Collection<GenerationDoc> => db.collection<GenerationDoc>("generations");
export const creditLedger = (): Collection<CreditLedgerDoc> => db.collection<CreditLedgerDoc>("credit_ledger");
export const creditAccounts = (): Collection<CreditAccountDoc> => db.collection<CreditAccountDoc>("credit_accounts");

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
  ]).then(
    () => undefined,
    (error: unknown) => {
      indexesReady = undefined;
      console.error("[db] index setup failed:", error instanceof Error ? error.message : error);
    },
  );
  return indexesReady;
}
