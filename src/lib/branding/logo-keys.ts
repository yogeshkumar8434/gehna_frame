import { randomUUID } from "node:crypto";

/**
 * Private S3 keys for shop logos, always built on the server from the
 * session's user id and a random UUID:  logos/{userId}/{uuid}.png
 * (logos are always re-encoded to PNG, see normaliseLogo).
 */
const USER_ID = /^[A-Za-z0-9_-]{1,64}$/;
const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}";

export function newLogoKey(userId: string): string {
  if (!USER_ID.test(userId)) throw new Error("Invalid user id for a logo key");
  return `logos/${userId}/${randomUUID()}.png`;
}

/** Defence in depth before signing or deleting: the key has exactly our shape, for this user. */
export function isOwnedLogoKey(key: string, userId: string): boolean {
  if (!USER_ID.test(userId)) return false;
  return new RegExp(`^logos/${userId}/${UUID}\\.png$`).test(key);
}
