import "server-only";
import { MongoServerError, ObjectId, type Collection, type Filter } from "mongodb";
import { creditLedger, payments, subscriptions, type CreditLedgerDoc } from "@/lib/db/collections";
import { db } from "@/lib/db/mongodb";
import { users } from "@/lib/db/users";
import { serverEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { findPlan, loadBillingConfig } from "./config";
import { fetchPayment } from "./razorpay";
import { financialYear, formatInvoiceNumber, paymentMethodLabel } from "./invoice-format";

/**
 * Invoices: one per successful Razorpay payment (trial pack, top-up, or a
 * month of a plan), numbered sequentially per Indian financial year:
 * GF/2026-27/00001. Created when the payment is credited (checkout callback,
 * webhook or renewal) and, for payments made before invoices existed, from
 * the credit ledger the first time they are listed. Customers download them
 * from Plans & credits; nothing is emailed.
 *
 * Stores a snapshot of the customer's name and email at payment time, the
 * amount and what was bought, and how it was paid (method only, never card
 * numbers or UPI ids).
 */

export type InvoiceKind = "trial" | "topup" | "subscription";

export interface InvoiceDoc {
  _id: ObjectId;
  number: string;
  financialYear: string;
  sequence: number;
  userId: ObjectId;
  customer: { name: string; email: string };
  kind: InvoiceKind;
  description: string;
  planId: string | null;
  credits: number;
  /** Total paid, in paise (inclusive of any taxes). */
  amountPaise: number;
  currency: "INR";
  razorpayPaymentId: string;
  razorpayOrderId: string | null;
  razorpaySubscriptionId: string | null;
  /** e.g. "UPI", "Card", "Net banking · HDFC". Filled in shortly after payment. */
  paymentMethod: string | null;
  paidAt: Date;
  createdAt: Date;
}

type CounterDoc = { _id: string; seq: number };

export const invoices = (): Collection<InvoiceDoc> => db.collection<InvoiceDoc>("invoices");
const counters = () => db.collection<CounterDoc>("counters");

let indexesReady: Promise<unknown> | undefined;
export function ensureInvoiceIndexes() {
  indexesReady ??= invoices()
    .createIndexes([
      { key: { razorpayPaymentId: 1 }, name: "razorpayPaymentId", unique: true },
      { key: { number: 1 }, name: "number", unique: true },
      { key: { userId: 1, paidAt: -1 }, name: "userId_paidAt" },
      { key: { paidAt: -1 }, name: "paidAt" },
    ])
    .catch((error: unknown) => {
      indexesReady = undefined;
      logger.error("billing", "invoice index setup failed", error);
    });
  return indexesReady;
}

async function nextNumber(paidAt: Date) {
  const fy = financialYear(paidAt);
  const counter = await counters().findOneAndUpdate({ _id: `invoice:${fy}` }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" });
  const sequence = counter?.seq ?? 1;
  return { financialYear: fy, sequence, number: formatInvoiceNumber(fy, sequence) };
}

export type InvoiceInput = {
  userId: ObjectId;
  kind: InvoiceKind;
  description: string;
  planId: string | null;
  credits: number;
  amountPaise: number;
  razorpayPaymentId: string;
  razorpayOrderId: string | null;
  razorpaySubscriptionId: string | null;
  paidAt: Date;
};

/** Create the invoice for a payment if it doesn't exist yet. Safe to call any number of times. */
export async function recordInvoice(input: InvoiceInput): Promise<InvoiceDoc> {
  await ensureInvoiceIndexes();
  const existing = await invoices().findOne({ razorpayPaymentId: input.razorpayPaymentId });
  if (existing) return existing;

  const user = await users().findOne({ _id: input.userId }, { projection: { name: 1, email: 1 } });
  const numbering = await nextNumber(input.paidAt);
  const doc: InvoiceDoc = {
    _id: new ObjectId(),
    ...numbering,
    userId: input.userId,
    customer: { name: user?.name?.trim() || "", email: user?.email ?? "" },
    kind: input.kind,
    description: input.description,
    planId: input.planId,
    credits: input.credits,
    amountPaise: input.amountPaise,
    currency: "INR",
    razorpayPaymentId: input.razorpayPaymentId,
    razorpayOrderId: input.razorpayOrderId,
    razorpaySubscriptionId: input.razorpaySubscriptionId,
    paymentMethod: null,
    paidAt: input.paidAt,
    createdAt: new Date(),
  };
  try {
    await invoices().insertOne(doc);
  } catch (error) {
    // The checkout callback and the webhook raced: keep the first invoice.
    if (error instanceof MongoServerError && error.code === 11000) {
      const winner = await invoices().findOne({ razorpayPaymentId: input.razorpayPaymentId });
      if (winner) return winner;
    }
    throw error;
  }
  void fillPaymentMethod(doc);
  return doc;
}

/** Look up how the customer paid (UPI, card, …) in the background; the invoice works without it. */
async function fillPaymentMethod(doc: Pick<InvoiceDoc, "_id" | "razorpayPaymentId">) {
  try {
    const env = serverEnv();
    if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return;
    const payment = await fetchPayment({ keyId: env.RAZORPAY_KEY_ID, keySecret: env.RAZORPAY_KEY_SECRET }, doc.razorpayPaymentId);
    const label = paymentMethodLabel(payment);
    if (label) await invoices().updateOne({ _id: doc._id }, { $set: { paymentMethod: label } });
  } catch {
    // Not critical: the invoice shows the Razorpay payment id either way.
  }
}

/** Never let invoicing break a payment: failures are logged (and alerted) only. */
export async function recordInvoiceSafely(input: InvoiceInput): Promise<void> {
  try {
    await recordInvoice(input);
  } catch (error) {
    logger.error("billing", "could not create invoice", error);
  }
}

/**
 * Create missing invoices from the credit ledger (payments made before
 * invoices existed, or an invoice that failed to save). Cheap when nothing is
 * missing: one ledger query and one invoice query.
 */
export async function backfillInvoices(filter: { userId?: ObjectId } = {}, limit = 200): Promise<number> {
  await ensureInvoiceIndexes();
  const ledgerFilter: Filter<CreditLedgerDoc> = {
    reason: { $in: ["purchase", "subscription"] },
    externalRef: { $type: "string" },
    ...(filter.userId ? { userId: filter.userId } : {}),
  };
  const entries = await creditLedger()
    .find(ledgerFilter, { projection: { userId: 1, reason: 1, externalRef: 1, amount: 1, createdAt: 1 } })
    .sort({ createdAt: 1 })
    .limit(5_000)
    .toArray();
  if (entries.length === 0) return 0;
  const refs = entries.map((e) => e.externalRef as string);
  const have = new Set((await invoices().find({ razorpayPaymentId: { $in: refs } }, { projection: { razorpayPaymentId: 1 } }).toArray()).map((i) => i.razorpayPaymentId));
  const missing = entries.filter((e) => !have.has(e.externalRef as string)).slice(0, limit);
  if (missing.length === 0) return 0;

  const config = loadBillingConfig();
  let created = 0;
  for (const entry of missing) {
    const paymentId = entry.externalRef as string;
    try {
      if (entry.reason === "purchase") {
        const payment = await payments().findOne({ razorpayPaymentId: paymentId });
        if (!payment) continue;
        const trial = payment.pack === "trial";
        await recordInvoice({
          userId: payment.userId,
          kind: trial ? "trial" : "topup",
          description: trial
            ? `Trial pack · ${payment.credits} photo credits`
            : payment.pack === "plan"
              ? `${(payment.planId && findPlan(config, payment.planId)?.name) || "Plan"} credits (one-time) · ${payment.credits} photo credits`
              : `Credit top-up · ${payment.credits} photo credits`,
          planId: payment.planId ?? null,
          credits: payment.credits,
          amountPaise: payment.amountPaise,
          razorpayPaymentId: paymentId,
          razorpayOrderId: payment.razorpayOrderId,
          razorpaySubscriptionId: null,
          paidAt: entry.createdAt,
        });
      } else {
        // The plan the user had when this month was charged.
        const sub =
          (await subscriptions().findOne({ userId: entry.userId, createdAt: { $lte: entry.createdAt } }, { sort: { createdAt: -1 } })) ??
          (await subscriptions().findOne({ userId: entry.userId }, { sort: { createdAt: 1 } }));
        if (!sub) continue;
        const planName = findPlan(config, sub.planId)?.name ?? sub.planId;
        await recordInvoice({
          userId: entry.userId,
          kind: "subscription",
          description: `${planName} plan · 1 month · ${sub.creditsPerMonth} photo credits`,
          planId: sub.planId,
          credits: sub.creditsPerMonth,
          amountPaise: sub.amountPaise,
          razorpayPaymentId: paymentId,
          razorpayOrderId: null,
          razorpaySubscriptionId: sub.razorpaySubscriptionId,
          paidAt: entry.createdAt,
        });
      }
      created++;
    } catch (error) {
      logger.error("billing", "invoice backfill failed", error);
    }
  }
  return created;
}

export const INVOICES_PAGE_SIZE = 10;

export async function listInvoicesForUser(userId: string, page = 1) {
  const _id = new ObjectId(userId);
  await backfillInvoices({ userId: _id }, 50);
  const current = Math.max(1, Math.floor(page));
  const [rows, total] = await Promise.all([
    invoices()
      .find({ userId: _id })
      .sort({ paidAt: -1 })
      .skip((current - 1) * INVOICES_PAGE_SIZE)
      .limit(INVOICES_PAGE_SIZE)
      .toArray(),
    invoices().countDocuments({ userId: _id }),
  ]);
  return { rows, total, page: current, pages: Math.max(1, Math.ceil(total / INVOICES_PAGE_SIZE)) };
}

export async function getInvoice(id: string): Promise<InvoiceDoc | null> {
  if (!ObjectId.isValid(id)) return null;
  return invoices().findOne({ _id: new ObjectId(id) });
}

/** Seller block for the invoice (site defaults + optional INVOICE_* settings). */
export function invoiceSeller() {
  const env = serverEnv();
  return {
    legalName: env.INVOICE_LEGAL_NAME ?? "GehnaFrame",
    address: env.INVOICE_ADDRESS ?? null,
    gstin: env.INVOICE_GSTIN ?? null,
  };
}
