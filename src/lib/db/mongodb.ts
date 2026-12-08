import "server-only";
import { MongoClient, type Db } from "mongodb";
import { serverEnv } from "@/lib/env";

const DEFAULT_DB_NAME = "gehnaframe";

type MongoGlobal = typeof globalThis & { _gehnaframeMongo?: MongoClient };

/**
 * One MongoClient per server process. The driver connects lazily on the first
 * operation and pools connections. In development the client is kept on
 * `globalThis` so hot reloads don't open a new pool each time.
 */
function createClient(): MongoClient {
  return new MongoClient(serverEnv().MONGODB_URI, {
    appName: "gehnaframe",
    maxPoolSize: 10,
  });
}

const g = globalThis as MongoGlobal;
export const mongoClient: MongoClient = g._gehnaframeMongo ?? createClient();
if (process.env.NODE_ENV !== "production") g._gehnaframeMongo = mongoClient;

export const db: Db = mongoClient.db(serverEnv().MONGODB_DB ?? DEFAULT_DB_NAME);
