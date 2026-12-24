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
import { clampFree, splitDebit } from "./free-credits";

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
  /**
   * How much of `amount` is free (sign-up) credits. A number is applied as is
   * (grant: +2, refund of a free photo: +1). "auto" (debits only) spends paid
   * credits first and free credits only for the rest; see splitDebit().
   */
  free?: number | "auto";
};

export type CreditResult = {
  /** False when this idempotency key had already been applied. */
  applied: boolean;
  balance: number;
  /** Balance before this entry (equals `balance` when not applied). */
  before: number;
  /** Free credits left after this entry. */
  freeBalance: number;
  /** The free part of this entry (negative when free credits were spent). 0 when not applied. */
  free: number;
};

const isDuplicateKey = (error: unknown) => error instanceof MongoServerError && error.code === 11000;

function oid(id: string): ObjectId {
  if (!ObjectId.isValid(id)) throw new Error("Invalid id.");
  return new ObjectId(id);
}

async function currentState(userId: ObjectId, session?: ClientSession): Promise<{ balance: number; freeBalance: number }> {
  const account = await creditAccounts().findOne({ userId }, { session, projection: { balance: 1, freeBalance: 1 } });
  return { balance: account?.balance ?? 0, freeBalance: clampFree(account?.balance ?? 0, account?.freeBalance) };
}

async function currentBalance(userId: ObjectId, session?: ClientSession): Promise<number> {
  return (await currentState(userId, session)).balance;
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
        const state = await currentState(userId, session);
        result = { applied: false, balance: state.balance, before: state.balance, freeBalance: state.freeBalance, free: 0 };
        return;
      }

      const now = new Date();
      const debit = entry.amount < 0;
      let free = typeof entry.free === "number" ? entry.free : 0;
      if (entry.free === "auto") {
        if (!debit) throw new Error('free: "auto" is only for debits.');
        // Read inside the transaction: a concurrent change to this account makes
        // the transaction conflict and withTransaction() retries it.
        const state = await currentState(userId, session);
        free = -splitDebit(state.balance, state.freeBalance, -entry.amount).free || 0; // never -0
      }
      if (!Number.isInteger(free)) throw new Error("Free credit amounts must be whole numbers.");
      const account = await creditAccounts().findOneAndUpdate(
        debit
          ? {
              userId,
              balance: { $gte: -entry.amount },
              // Spending free credits needs that many free credits (missing field = 0).
              ...(free < 0 ? { $expr: { $gte: [{ $ifNull: ["$freeBalance", 0] }, -free] } } : {}),
            }
          : { userId },
        {
          $inc: { balance: entry.amount, ...(free !== 0 ? { freeBalance: free } : {}) },
          $set: { updatedAt: now },
          $setOnInsert: { _id: new ObjectId() },
        },
        { upsert: !debit, returnDocument: "after", session },
      );
      if (!account) {
        throw new InsufficientCreditsError(await currentBalance(userId, session), -entry.amount);
      }
      // A debit that wasn't marked free (e.g. an admin removing credits) can leave
      // more free credits than credits: the free ones are what's gone.
      if ((account.freeBalance ?? 0) > account.balance) {
        await creditAccounts().updateOne({ _id: account._id }, { $set: { freeBalance: account.balance } }, { session });
        account.freeBalance = account.balance;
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
        ...(free !== 0 ? { free } : {}),
        note: entry.note ?? null,
        actorId: entry.actorId ? oid(entry.actorId) : null,
        createdAt: now,
      };
      await creditLedger().insertOne(doc, { session });
      result = {
        applied: true,
        balance: account.balance,
        before: account.balance - entry.amount,
        freeBalance: clampFree(account.balance, account.freeBalance),
        free,
      };
    });
    return result!;
  } catch (error) {
    // A concurrent request applied the same key (or created the account) first.
    if (isDuplicateKey(error)) {
      const state = await currentState(userId);
      return { applied: false, balance: state.balance, before: state.balance, freeBalance: state.freeBalance, free: 0 };
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

/**
 * The user's balance (paid + free credits). New accounts start at 0 until
 * their email is verified, when the free sign-up credits are added
 * (src/lib/billing/signup-credits.ts); everything else comes from purchases or
 * an admin adjustment.
 */
export async function getBalance(userId: string): Promise<number> {
  await ensureIndexes();
  const account = await creditAccounts().findOne({ userId: oid(userId) }, { projection: { balance: 1 } });
  return account?.balance ?? 0;
}

/** Balance and how much of it is free (watermarked) credits. */
export async function getCreditState(userId: string): Promise<{ balance: number; freeBalance: number }> {
  await ensureIndexes();
  return currentState(oid(userId));
}

/**
 * Reserve the credits for one photo before any AI work starts. Paid credits
 * are used first; `result.free < 0` means free credits paid for it, so the
 * photo must be watermarked.
 */
export async function chargeForGeneration(userId: string, generationId: string): Promise<CreditResult> {
  const { creditsPerImage } = loadBillingConfig();
  return applyCredits({
    userId,
    amount: -creditsPerImage,
    reason: "generation",
    idempotencyKey: `generation:${generationId}`,
    generationId,
    free: "auto",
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
    // A free photo gives its free credit back (not a paid one).
    free: -(charge.free ?? 0),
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
