import "server-only";
import { ObjectId, type Collection, type Document, type Filter, type Sort } from "mongodb";
import {
  ensureIndexes,
  contactMessages,
  creditLedger,
  generations,
  payments,
  photoFeedback,
  subscriptions,
  type ContactMessageDoc,
  type CreditEntryReason,
  type CreditLedgerDoc,
  type GenerationDoc,
  type PaymentDoc,
  type PhotoFeedbackDoc,
  type SubscriptionDoc,
  type SubscriptionStatus,
} from "@/lib/db/collections";
import { db } from "@/lib/db/mongodb";
import { users } from "@/lib/db/users";
import { businessProfiles } from "@/lib/profile/service";
import { backfillInvoices, ensureInvoiceIndexes, invoices, type InvoiceDoc } from "@/lib/billing/invoices";
import { logger } from "@/lib/logger";
import { adminAudit, type AdminAuditDoc } from "./data";

/**
 * Paginated, index-backed lists for the admin dashboard. Every list:
 *   - reads one page (ADMIN_PAGE_SIZE rows) with a projection, newest first;
 *   - counts with the same filter (indexes below keep both cheap);
 *   - resolves user emails for the page in one extra query.
 * Search terms are escaped (no regex injection) and capped at 100 characters.
 */

export const ADMIN_PAGE_SIZE = 25;

export type Page<T> = { rows: T[]; total: number; page: number; pages: number };

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const cleanQuery = (value: string | undefined) => value?.trim().slice(0, 100) ?? "";
export const pageNumber = (value: unknown) => Math.min(10_000, Math.max(1, Math.floor(Number(value)) || 1));

async function paginate<T extends Document>(collection: Collection<T>, filter: Filter<T>, sort: Sort, page: number, projection?: Document): Promise<Page<T>> {
  const current = pageNumber(page);
  const [rows, total] = await Promise.all([
    collection
      .find(filter, projection ? { projection } : {})
      .sort(sort)
      .skip((current - 1) * ADMIN_PAGE_SIZE)
      .limit(ADMIN_PAGE_SIZE)
      .toArray() as Promise<T[]>,
    collection.countDocuments(filter),
  ]);
  return { rows, total, page: current, pages: Math.max(1, Math.ceil(total / ADMIN_PAGE_SIZE)) };
}

export type UserRef = { id: string; email: string; name: string };

/** Emails and names for the users on one page (one query). */
export async function userRefs(ids: ObjectId[]): Promise<Map<string, UserRef>> {
  const unique = [...new Map(ids.map((id) => [id.toHexString(), id])).values()];
  if (unique.length === 0) return new Map();
  const docs = await users().find({ _id: { $in: unique } }, { projection: { email: 1, name: 1 } }).toArray();
  return new Map(docs.map((u) => [u._id.toHexString(), { id: u._id.toHexString(), email: u.email, name: u.name }]));
}

/** A search box term → matching user ids (by email, name or id). */
async function userIdsMatching(q: string): Promise<ObjectId[]> {
  if (ObjectId.isValid(q) && q.length === 24) return [new ObjectId(q)];
  const pattern = new RegExp(escapeRegex(q), "i");
  const docs = await users().find({ $or: [{ email: pattern }, { name: pattern }] }, { projection: { _id: 1 } }).limit(200).toArray();
  return docs.map((d) => d._id);
}

/* ------------------------------------------------------------- Indexes */

let indexesReady: Promise<unknown> | undefined;

/** Indexes for admin sorting and filtering. Idempotent; created once per process. */
export function ensureAdminIndexes() {
  indexesReady ??= Promise.all([
    users().createIndexes([{ key: { createdAt: -1 }, name: "admin_createdAt" }]),
    payments().createIndexes([
      { key: { createdAt: -1 }, name: "admin_createdAt" },
      { key: { status: 1, createdAt: -1 }, name: "admin_status_createdAt" },
    ]),
    subscriptions().createIndexes([{ key: { status: 1, createdAt: -1 }, name: "admin_status_createdAt" }]),
    generations().createIndexes([
      { key: { createdAt: -1 }, name: "admin_createdAt" },
      { key: { status: 1, createdAt: -1 }, name: "admin_status_createdAt" },
    ]),
    creditLedger().createIndexes([
      { key: { createdAt: -1 }, name: "admin_createdAt" },
      { key: { reason: 1, createdAt: -1 }, name: "admin_reason_createdAt" },
    ]),
    contactMessages().createIndexes([
      { key: { status: 1, createdAt: -1 }, name: "admin_status_createdAt" },
      { key: { email: 1, createdAt: -1 }, name: "admin_email_createdAt" },
    ]),
    adminAudit().createIndexes([
      { key: { createdAt: -1 }, name: "createdAt" },
      { key: { targetUserId: 1, createdAt: -1 }, name: "targetUserId_createdAt" },
    ]),
    ensureInvoiceIndexes(),
  ]).catch((error: unknown) => {
    indexesReady = undefined;
    logger.error("admin", "index setup failed", error);
  });
  return indexesReady;
}

/* -------------------------------------------------------------- Payments */

export type PaymentFilter = { q?: string; status?: string; kind?: string; page?: number; userId?: string };

export async function listPayments(options: PaymentFilter) {
  const filter: Filter<PaymentDoc> = {};
  if (options.status === "paid" || options.status === "created" || options.status === "failed") filter.status = options.status;
  if (options.kind === "topup" || options.kind === "subscription") filter.kind = options.kind;
  if (options.userId && ObjectId.isValid(options.userId)) filter.userId = new ObjectId(options.userId);
  const q = cleanQuery(options.q);
  if (q) {
    if (/^(pay|order|sub)_/.test(q)) filter.$or = [{ razorpayPaymentId: q }, { razorpayOrderId: q }, { razorpaySubscriptionId: q }];
    else filter.userId = { $in: await userIdsMatching(q) };
  }
  const page = await paginate(payments(), filter, { createdAt: -1 }, options.page ?? 1);
  return { ...page, users: await userRefs(page.rows.map((r) => r.userId)) };
}

/* -------------------------------------------------------------- Invoices */

export async function listInvoices(options: { q?: string; page?: number; userId?: string }) {
  // Payments made before invoices existed get one the first time an admin looks.
  if (pageNumber(options.page) === 1 && !options.userId) await backfillInvoices({}, 200).catch(() => 0);
  const filter: Filter<InvoiceDoc> = {};
  if (options.userId && ObjectId.isValid(options.userId)) {
    const userId = new ObjectId(options.userId);
    await backfillInvoices({ userId }, 50).catch(() => 0);
    filter.userId = userId;
  }
  const q = cleanQuery(options.q);
  if (q) {
    if (/^GF\//i.test(q)) filter.number = q.toUpperCase();
    else if (/^(pay|order|sub)_/.test(q)) filter.$or = [{ razorpayPaymentId: q }, { razorpayOrderId: q }, { razorpaySubscriptionId: q }];
    else {
      const pattern = new RegExp(escapeRegex(q), "i");
      filter.$or = [{ "customer.email": pattern }, { "customer.name": pattern }];
    }
  }
  return paginate(invoices(), filter, { paidAt: -1 }, options.page ?? 1);
}

/* --------------------------------------------------------- Subscriptions */

const SUB_STATUSES: SubscriptionStatus[] = ["created", "authenticated", "active", "pending", "halted", "paused", "cancelled", "completed", "expired"];

export async function listSubscriptions(options: { q?: string; status?: string; page?: number }) {
  const filter: Filter<SubscriptionDoc> = {};
  if (SUB_STATUSES.includes(options.status as SubscriptionStatus)) filter.status = options.status as SubscriptionStatus;
  const q = cleanQuery(options.q);
  if (q) {
    if (q.startsWith("sub_")) filter.razorpaySubscriptionId = q;
    else filter.userId = { $in: await userIdsMatching(q) };
  }
  const page = await paginate(subscriptions(), filter, { createdAt: -1 }, options.page ?? 1);
  return { ...page, users: await userRefs(page.rows.map((r) => r.userId)) };
}

export { SUB_STATUSES };

/* ----------------------------------------------------------- Generations */

const GENERATION_PROJECTION = {
  userId: 1,
  status: 1,
  jewelleryType: 1,
  "input.style": 1,
  "input.format": 1,
  "input.bytes": 1,
  "models.image": 1,
  generatedImageKey: 1,
  "metadata.timingsMs": 1,
  error: 1,
  createdAt: 1,
  completedAt: 1,
};

export async function listGenerations(options: { q?: string; status?: string; page?: number; userId?: string }) {
  const filter: Filter<GenerationDoc> = {};
  if (options.status && /^[a-z_]{2,20}$/.test(options.status)) filter.status = options.status as GenerationDoc["status"];
  if (options.userId && ObjectId.isValid(options.userId)) filter.userId = new ObjectId(options.userId);
  const q = cleanQuery(options.q);
  if (q) {
    if (ObjectId.isValid(q) && q.length === 24) filter.$or = [{ _id: new ObjectId(q) }, { userId: new ObjectId(q) }];
    else filter.userId = { $in: await userIdsMatching(q) };
  }
  const page = await paginate(generations(), filter, { createdAt: -1 }, options.page ?? 1, GENERATION_PROJECTION);
  return { ...page, users: await userRefs(page.rows.map((r) => r.userId)) };
}

/** One photo with its private image keys (server only: never send the keys to the browser). */
export async function getGenerationForAdmin(id: string): Promise<GenerationDoc | null> {
  if (!/^[0-9a-f]{24}$/.test(id)) return null;
  return generations().findOne({ _id: new ObjectId(id) });
}

/* ---------------------------------------------------------- Credit ledger */

const REASONS: CreditEntryReason[] = ["grant", "purchase", "subscription", "generation", "refund", "adjustment"];
export { REASONS as LEDGER_REASONS };

export async function listLedger(options: { q?: string; reason?: string; page?: number; userId?: string }) {
  const filter: Filter<CreditLedgerDoc> = {};
  if (REASONS.includes(options.reason as CreditEntryReason)) filter.reason = options.reason as CreditEntryReason;
  if (options.userId && ObjectId.isValid(options.userId)) filter.userId = new ObjectId(options.userId);
  const q = cleanQuery(options.q);
  if (q) {
    if (q.startsWith("pay_")) filter.externalRef = q;
    else filter.userId = { $in: await userIdsMatching(q) };
  }
  const page = await paginate(creditLedger(), filter, { createdAt: -1 }, options.page ?? 1);
  return { ...page, users: await userRefs(page.rows.map((r) => r.userId)) };
}

/* -------------------------------------------------------- Contact messages */

export type MessageStatus = "new" | "handled";

export async function listMessages(options: { q?: string; status?: string; page?: number; email?: string }) {
  const filter: Filter<ContactMessageDoc> = {};
  if (options.status === "handled") filter.status = "handled";
  else if (options.status === "new") filter.status = { $ne: "handled" };
  if (options.email) filter.email = options.email;
  const q = cleanQuery(options.q);
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ email: pattern }, { name: pattern }, { topic: pattern }, { message: pattern }];
  }
  return paginate(contactMessages(), filter, { createdAt: -1 }, options.page ?? 1);
}

/* ---------------------------------------------------------- Photo feedback */

/** Photo feedback, newest first, with each sender's email, name and shop name. */
export async function listFeedback(options: { q?: string; status?: string; page?: number }) {
  await ensureIndexes();
  const filter: Filter<PhotoFeedbackDoc> = {};
  if (options.status === "new" || options.status === "reviewed") filter.status = options.status;
  const q = cleanQuery(options.q);
  if (q) filter.userId = { $in: await userIdsMatching(q) };
  const page = await paginate(photoFeedback(), filter, { createdAt: -1 }, options.page ?? 1);
  const ids = page.rows.map((r) => r.userId);
  const [userMap, shops] = await Promise.all([
    userRefs(ids),
    ids.length
      ? businessProfiles()
          .find({ userId: { $in: ids } }, { projection: { userId: 1, shopName: 1 } })
          .toArray()
      : Promise.resolve([]),
  ]);
  return { ...page, users: userMap, shops: new Map(shops.filter((s) => s.shopName).map((s) => [s.userId.toHexString(), s.shopName])) };
}

/* -------------------------------------------------------------- Audit log */

export async function listAudit(options: { action?: string; page?: number; userId?: string }) {
  const filter: Filter<AdminAuditDoc> = {};
  if (options.action && /^[a-z_]{2,30}$/.test(options.action)) filter.action = options.action as AdminAuditDoc["action"];
  if (options.userId && ObjectId.isValid(options.userId)) filter.targetUserId = new ObjectId(options.userId);
  const page = await paginate(adminAudit(), filter, { createdAt: -1 }, options.page ?? 1);
  return { ...page, users: await userRefs(page.rows.flatMap((r) => (r.targetUserId ? [r.targetUserId] : []))) };
}

/* ------------------------------------------------------------- Sessions */

/** Active sign-ins for a user: count and most recent activity only (no IPs or devices shown). */
export async function sessionSummary(userId: string) {
  if (!ObjectId.isValid(userId)) return { active: 0, lastActive: null as Date | null };
  const sessions = db.collection<{ userId: ObjectId; expiresAt: Date; updatedAt?: Date; createdAt?: Date }>("session");
  const now = new Date();
  const filter = { userId: new ObjectId(userId), expiresAt: { $gt: now } };
  const [active, latest] = await Promise.all([
    sessions.countDocuments(filter),
    sessions.find({ userId: new ObjectId(userId) }, { projection: { updatedAt: 1, createdAt: 1 } }).sort({ updatedAt: -1 }).limit(1).toArray(),
  ]);
  return { active, lastActive: latest[0]?.updatedAt ?? latest[0]?.createdAt ?? null };
}
