import "server-only";
import { MongoServerError, ObjectId, type ClientSession } from "mongodb";
import { mongoClient } from "@/lib/db/mongodb";
import {
  creditAccounts,
  creditLedger,
  ensureIndexes,
  type CreditEntryReason,
  type CreditLedgerDoc,
} from "@/lib/db/collections";
import { loadBillingConfig } from "./config";

/** Thrown when a debit would take the balance below zero. */
export class InsufficientCreditsError extends Error {
  constructor(
    readonly balance: number,
    readonly required: number,
  ) {
    super("Not enough credits.");
    this.name = "InsufficientCreditsError";
  }
}

export type CreditEntry = {
  userId: string;
  /** Positive adds credits, negative spends them. */
  amount: number;
  reason: CreditEntryReason;
  /** Unique per user: retrying with the same key never applies twice. */
  idempotencyKey: string;
  generationId?: string | null;
  externalRef?: string | null;
  note?: string | null;
  actorId?: string | null;
};

export type CreditResult = {
  /** False when this idempotency key had already been applied. */
  applied: boolean;
  balance: number;
  /** Balance before this entry (equals `balance` when not applied). */
  before: number;
};

const isDuplicateKey = (error: unknown) => error instanceof MongoServerError && error.code === 11000;

function oid(id: string): ObjectId {
  if (!ObjectId.isValid(id)) throw new Error("Invalid id.");
  return new ObjectId(id);
}

async function currentBalance(userId: ObjectId, session?: ClientSession): Promise<number> {
  return (await creditAccounts().findOne({ userId }, { session, projection: { balance: 1 } }))?.balance ?? 0;
}

/**
 * Apply one ledger entry and update the cached balance atomically
 * (MongoDB transaction). Debits never take the balance below zero.
 */
export async function applyCredits(entry: CreditEntry): Promise<CreditResult> {
  if (!Number.isInteger(entry.amount)) throw new Error("Credit amounts must be whole numbers.");
  await ensureIndexes();
  const userId = oid(entry.userId);
  const session = mongoClient.startSession();
  try {
    let result: CreditResult | undefined;
    await session.withTransaction(async () => {
      const existing = await creditLedger().findOne(
        { userId, idempotencyKey: entry.idempotencyKey },
        { session, projection: { _id: 1 } },
      );
      if (existing) {
        const balance = await currentBalance(userId, session);
        result = { applied: false, balance, before: balance };
        return;
      }

      const now = new Date();
      const debit = entry.amount < 0;
      const account = await creditAccounts().findOneAndUpdate(
        debit ? { userId, balance: { $gte: -entry.amount } } : { userId },
        {
          $inc: { balance: entry.amount },
          $set: { updatedAt: now },
          $setOnInsert: { _id: new ObjectId() },
        },
        { upsert: !debit, returnDocument: "after", session },
      );
      if (!account) {
        throw new InsufficientCreditsError(await currentBalance(userId, session), -entry.amount);
      }

      const doc: CreditLedgerDoc = {
        _id: new ObjectId(),
        userId,
        amount: entry.amount,
        reason: entry.reason,
        generationId: entry.generationId ? oid(entry.generationId) : null,
        externalRef: entry.externalRef ?? null,
        idempotencyKey: entry.idempotencyKey,
        balanceAfter: account.balance,
        note: entry.note ?? null,
        actorId: entry.actorId ? oid(entry.actorId) : null,
        createdAt: now,
      };
      await creditLedger().insertOne(doc, { session });
      result = { applied: true, balance: account.balance, before: account.balance - entry.amount };
    });
    return result!;
  } catch (error) {
    // A concurrent request applied the same key (or created the account) first.
    if (isDuplicateKey(error)) {
      const balance = await currentBalance(userId);
      return { applied: false, balance, before: balance };
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

/**
 * The user's balance. When a sign-up bonus is configured (BILLING_SIGNUP_CREDITS > 0)
 * it is granted on first use, exactly once per user. With no bonus (the default)
 * nothing is written: the account is created by the first purchase.
 */
export async function getBalance(userId: string): Promise<number> {
  await ensureIndexes();
  const account = await creditAccounts().findOne({ userId: oid(userId) }, { projection: { balance: 1 } });
  if (account) return account.balance;
  const { signupCredits } = loadBillingConfig();
  if (signupCredits <= 0) return 0;
  const result = await applyCredits({
    userId,
    amount: signupCredits,
    reason: "grant",
    idempotencyKey: "signup-bonus",
    note: "Welcome credits",
  });
  return result.balance;
}

/** Reserve the credits for one photo before any AI work starts. */
export async function chargeForGeneration(userId: string, generationId: string): Promise<CreditResult> {
  await getBalance(userId); // make sure the account (and welcome credits) exist
  const { creditsPerImage } = loadBillingConfig();
  return applyCredits({
    userId,
    amount: -creditsPerImage,
    reason: "generation",
    idempotencyKey: `generation:${generationId}`,
    generationId,
  });
}

/** Give back the credits for a photo that was never delivered. Safe to call more than once. */
export async function refundGeneration(userId: string, generationId: string): Promise<CreditResult | null> {
  const charge = await creditLedger().findOne({
    userId: oid(userId),
    idempotencyKey: `generation:${generationId}`,
  });
  if (!charge || charge.amount >= 0) return null;
  return applyCredits({
    userId,
    amount: -charge.amount,
    reason: "refund",
    idempotencyKey: `refund:${generationId}`,
    generationId,
    note: "Photo not delivered",
  });
}

export type LedgerItem = {
  id: string;
  amount: number;
  reason: CreditEntryReason;
  note: string | null;
  balanceAfter: number;
  createdAt: Date;
};

export async function listLedger(userId: string, limit = 20): Promise<LedgerItem[]> {
  const docs = await creditLedger()
    .find({ userId: oid(userId) })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();
  return docs.map((doc) => ({
    id: doc._id.toHexString(),
    amount: doc.amount,
    reason: doc.reason,
    note: doc.note ?? null,
    balanceAfter: doc.balanceAfter,
    createdAt: doc.createdAt,
  }));
}

/**
 * Record that a low-credit reminder is being sent. Returns false if one was
 * already sent in the last `withinMs`, so users aren't emailed repeatedly.
 */
export async function claimLowCreditReminder(userId: string, withinMs = 24 * 3600 * 1000): Promise<boolean> {
  const now = new Date();
  const result = await creditAccounts().updateOne(
    {
      userId: oid(userId),
      $or: [{ lowCreditNotifiedAt: null }, { lowCreditNotifiedAt: { $exists: false } }, { lowCreditNotifiedAt: { $lt: new Date(now.getTime() - withinMs) } }],
    },
    { $set: { lowCreditNotifiedAt: now } },
  );
  return result.modifiedCount === 1;
}
