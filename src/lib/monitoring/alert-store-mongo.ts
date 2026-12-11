import "server-only";
import { MongoServerError } from "mongodb";
import { db } from "@/lib/db/mongodb";
import { hourKey, type AlertStore } from "./alerts";

/**
 * Alert deduplication / rate-limit state in MongoDB, collection
 * `monitoring_alerts` (one small document per failure fingerprint and per
 * hour). Documents expire on their own (TTL index), so it never grows.
 *
 * Loaded lazily by report.ts, so importing the logger never opens a database
 * connection.
 */

type AlertDoc = {
  _id: string;
  kind: "fingerprint" | "hour";
  lastSentAt?: Date;
  suppressed?: number;
  count?: number;
  expiresAt: Date;
};

const collection = () => db.collection<AlertDoc>("monitoring_alerts");
let indexReady: Promise<unknown> | undefined;

function ensureIndex() {
  indexReady ??= collection()
    .createIndexes([{ key: { expiresAt: 1 }, name: "expiresAt_ttl", expireAfterSeconds: 0 }])
    .catch(() => {
      indexReady = undefined;
    });
  return indexReady;
}

const DAY_MS = 24 * 3600_000;

export const mongoAlertStore: AlertStore = {
  async claim(fp, now, windowMs) {
    await ensureIndex();
    const id = `fp:${fp}`;
    try {
      // Matches only when the last email for this fingerprint is older than the
      // window. A recent one makes the upsert collide on _id (E11000) instead.
      const before = await collection().findOneAndUpdate(
        { _id: id, lastSentAt: { $lte: new Date(now.getTime() - windowMs) } },
        { $set: { kind: "fingerprint", lastSentAt: now, suppressed: 0, expiresAt: new Date(now.getTime() + DAY_MS) } },
        { upsert: true, returnDocument: "before" },
      );
      return { send: true, suppressed: before?.suppressed ?? 0 };
    } catch (error) {
      if (!(error instanceof MongoServerError) || error.code !== 11000) throw error;
      const after = await collection().findOneAndUpdate({ _id: id }, { $inc: { suppressed: 1 } }, { returnDocument: "after" });
      return { send: false, suppressed: after?.suppressed ?? 1 };
    }
  },

  async takeHourlySlot(now, max) {
    await ensureIndex();
    const doc = await collection().findOneAndUpdate(
      { _id: `hour:${hourKey(now)}` },
      { $inc: { count: 1 }, $setOnInsert: { kind: "hour", expiresAt: new Date(now.getTime() + 2 * 3600_000) } },
      { upsert: true, returnDocument: "after" },
    );
    return (doc?.count ?? 1) <= max;
  },
};
