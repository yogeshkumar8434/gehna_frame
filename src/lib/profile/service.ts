import "server-only";
import { ObjectId, type Collection } from "mongodb";
import { db } from "@/lib/db/mongodb";
import { logger } from "@/lib/logger";
import type { StateCode } from "./states";
import { DEFAULT_LOGO_SIZE, isLogoSize, type LogoSize } from "@/lib/branding/placement";
import {
  isProfileComplete,
  parseBusinessDetails,
  type BusinessProfile,
  type BusinessProfileInput,
  type ProfileFieldErrors,
} from "./validation";

export { isProfileComplete };
export type { BusinessProfile };

/**
 * The jewellery shop behind an account: collected once at onboarding and used
 * for branding (logo on photos) and checkout prefill. One document per user.
 */
export interface BusinessProfileDoc {
  _id: ObjectId;
  /** Better Auth user `_id`. */
  userId: ObjectId;
  /** Empty until the details step is saved (a logo can be uploaded first from the account page). */
  shopName: string;
  /** E.164, "+91XXXXXXXXXX". Personal data: never log in full (see maskMobile). */
  mobile: string;
  state: StateCode | "";
  city: string | null;
  address: string | null;
  pincode: string | null;
  /** Private S3 key `logos/{userId}/{uuid}.png`, or null. */
  logoKey: string | null;
  logoUpdatedAt: Date | null;
  /** Logo size on photos; missing on older documents = DEFAULT_LOGO_SIZE. */
  logoSize?: LogoSize;
  /** First time the required details were saved. Onboarding is complete when set. */
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export const businessProfiles = (): Collection<BusinessProfileDoc> => db.collection<BusinessProfileDoc>("business_profiles");

let indexesReady: Promise<void> | undefined;

/** One profile per user. Created lazily (idempotent); a failure is logged and retried next time. */
export function ensureProfileIndexes(): Promise<void> {
  indexesReady ??= businessProfiles()
    .createIndexes([{ key: { userId: 1 }, name: "userId", unique: true }])
    .then(
      () => undefined,
      (error: unknown) => {
        indexesReady = undefined;
        logger.error("profile", "index setup failed", error);
      },
    );
  return indexesReady;
}

function toObjectId(userId: string): ObjectId {
  if (!ObjectId.isValid(userId)) throw new Error("Invalid user id");
  return new ObjectId(userId);
}

function toPublic(doc: BusinessProfileDoc): BusinessProfile {
  return {
    shopName: doc.shopName,
    mobile: doc.mobile,
    state: doc.state as StateCode,
    city: doc.city ?? null,
    address: doc.address ?? null,
    pincode: doc.pincode ?? null,
    hasLogo: !!doc.logoKey,
    logoSize: isLogoSize(doc.logoSize) ? doc.logoSize : DEFAULT_LOGO_SIZE,
    logoUpdatedAt: doc.logoUpdatedAt ? doc.logoUpdatedAt.toISOString() : null,
    completedAt: doc.completedAt ? doc.completedAt.toISOString() : null,
  };
}

/** Fields a new document gets when it is created by a logo upload before the details are saved. */
function emptyDetails(now: Date) {
  return { shopName: "", mobile: "", state: "" as const, city: null, address: null, pincode: null, completedAt: null, createdAt: now };
}

/** The user's shop profile, or null if they have never saved one. */
export async function getBusinessProfile(userId: string): Promise<BusinessProfile | null> {
  const doc = await businessProfiles().findOne({ userId: toObjectId(userId) });
  return doc ? toPublic(doc) : null;
}

/** The user's logo key and chosen size, for branding photos. Server-only (never send keys to the client). */
export async function getLogoSettings(userId: string): Promise<{ key: string | null; size: LogoSize }> {
  const doc = await businessProfiles().findOne({ userId: toObjectId(userId) }, { projection: { logoKey: 1, logoSize: 1 } });
  return { key: doc?.logoKey ?? null, size: isLogoSize(doc?.logoSize) ? doc.logoSize : DEFAULT_LOGO_SIZE };
}

/** Change how big the logo is on new photos. Returns null when the user has no profile yet. */
export async function setLogoSize(userId: string, size: LogoSize): Promise<BusinessProfile | null> {
  const doc = await businessProfiles().findOneAndUpdate(
    { userId: toObjectId(userId) },
    { $set: { logoSize: size, updatedAt: new Date() } },
    { returnDocument: "after" },
  );
  return doc ? toPublic(doc) : null;
}

/** The private S3 key of the user's logo, or null. Server-only (never send keys to the client). */
export async function getLogoKey(userId: string): Promise<string | null> {
  const doc = await businessProfiles().findOne({ userId: toObjectId(userId) }, { projection: { logoKey: 1 } });
  return doc?.logoKey ?? null;
}

/** Validate and save the shop details. Creates the profile on first save and marks onboarding complete. */
export async function saveBusinessProfile(
  userId: string,
  input: BusinessProfileInput,
): Promise<{ ok: true; profile: BusinessProfile } | { ok: false; errors: ProfileFieldErrors }> {
  const parsed = parseBusinessDetails(input);
  if (!parsed.ok) return parsed;
  await ensureProfileIndexes();
  const now = new Date();
  const id = toObjectId(userId);
  let doc = await businessProfiles().findOneAndUpdate(
    { userId: id },
    {
      $set: { ...parsed.value, updatedAt: now },
      $setOnInsert: { _id: new ObjectId(), userId: id, logoKey: null, logoUpdatedAt: null, completedAt: now, createdAt: now },
    },
    { upsert: true, returnDocument: "after" },
  );
  if (doc && !doc.completedAt) {
    // Profile existed (logo uploaded first) but details were never saved.
    doc = await businessProfiles().findOneAndUpdate({ userId: id, completedAt: null }, { $set: { completedAt: now } }, { returnDocument: "after" }) ?? doc;
  }
  if (!doc) throw new Error("Profile save returned no document");
  logger.info("profile", `saved shop profile for user ${userId} (state ${parsed.value.state})`);
  return { ok: true, profile: toPublic(doc) };
}

/** Point the profile at a newly stored logo. Returns the previous logo key (to delete), or null. */
export async function setLogo(userId: string, logoKey: string): Promise<{ previousKey: string | null; profile: BusinessProfile }> {
  await ensureProfileIndexes();
  const now = new Date();
  const id = toObjectId(userId);
  const before = await businessProfiles().findOneAndUpdate(
    { userId: id },
    { $set: { logoKey, logoUpdatedAt: now, updatedAt: now }, $setOnInsert: { _id: new ObjectId(), userId: id, ...emptyDetails(now) } },
    { upsert: true, returnDocument: "before" },
  );
  const after = await businessProfiles().findOne({ userId: id });
  if (!after) throw new Error("Profile missing after logo update");
  return { previousKey: before?.logoKey ?? null, profile: toPublic(after) };
}

/** Remove the logo from the profile. Returns the removed key (to delete from storage), or null. */
export async function removeLogo(userId: string): Promise<{ previousKey: string | null; profile: BusinessProfile | null }> {
  const now = new Date();
  const before = await businessProfiles().findOneAndUpdate(
    { userId: toObjectId(userId) },
    { $set: { logoKey: null, logoUpdatedAt: now, updatedAt: now } },
    { returnDocument: "before" },
  );
  if (!before) return { previousKey: null, profile: null };
  return { previousKey: before.logoKey ?? null, profile: toPublic({ ...before, logoKey: null, logoUpdatedAt: now, updatedAt: now }) };
}

/** Shop name and state for a list of users (admin lists). Missing profiles are left out. */
export async function shopSummaries(userIds: string[]): Promise<Map<string, { shopName: string; state: string }>> {
  const ids = userIds.filter((id) => ObjectId.isValid(id)).map((id) => new ObjectId(id));
  const result = new Map<string, { shopName: string; state: string }>();
  if (ids.length === 0) return result;
  const docs = await businessProfiles()
    .find({ userId: { $in: ids } }, { projection: { userId: 1, shopName: 1, state: 1 } })
    .toArray();
  for (const doc of docs) result.set(doc.userId.toHexString(), { shopName: doc.shopName, state: doc.state });
  return result;
}
