import type { LogoSize } from "@/lib/branding/placement";
import { isStateCode, type StateCode } from "./states";

/**
 * Shop profile rules, shared by the onboarding form (inline errors) and the
 * API (the source of truth). Client-safe: no server imports.
 *
 * Errors are codes, not sentences, so each page shows them in its own language
 * (src/i18n/messages/onboarding.ts).
 */
export const SHOP_NAME_MIN = 2;
export const SHOP_NAME_MAX = 80;
export const CITY_MAX = 60;
export const ADDRESS_MAX = 200;

export type ProfileField = "shopName" | "mobile" | "state" | "city" | "address" | "pincode";
export type ProfileErrorCode = "required" | "tooShort" | "tooLong" | "invalidMobile" | "invalidState" | "invalidPincode";
export type ProfileFieldErrors = Partial<Record<ProfileField, ProfileErrorCode>>;

/** What the form sends. Everything is a string; optional fields may be empty or missing. */
export type BusinessProfileInput = {
  shopName?: unknown;
  mobile?: unknown;
  state?: unknown;
  city?: unknown;
  address?: unknown;
  pincode?: unknown;
};

/** Clean, validated details as stored. `mobile` is E.164 ("+919876543210"). */
export type BusinessDetails = {
  shopName: string;
  mobile: string;
  state: StateCode;
  city: string | null;
  address: string | null;
  pincode: string | null;
};

/** The profile as the app and API see it (no database ids, no storage keys). */
export type BusinessProfile = BusinessDetails & {
  hasLogo: boolean;
  /** How big the logo is on photos (default "small"). */
  logoSize: LogoSize;
  logoUpdatedAt: string | null;
  completedAt: string | null;
};

const INDIAN_MOBILE = /^[6-9]\d{9}$/;
// Control characters except tab/newline (handled separately).
const CONTROL = /[\u0000-\u0008\u000b-\u001f\u007f]/g;

/** Collapse runs of whitespace and drop control characters. */
function singleLine(value: unknown): string {
  return typeof value === "string" ? value.replace(CONTROL, "").replace(/\s+/g, " ").trim() : "";
}

/** Like singleLine, but keeps up to 3 line breaks for a postal address. */
function multiLine(value: unknown): string {
  if (typeof value !== "string") return "";
  const lines = value
    .replace(CONTROL, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return lines.length > 4 ? `${lines.slice(0, 3).join("\n")}\n${lines.slice(3).join(", ")}` : lines.join("\n");
}

/**
 * The 10-digit Indian mobile number in `raw`, or null.
 * Accepts "98765 43210", "+91 98765-43210", "091 9876543210", "919876543210".
 */
export function nationalMobile(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  let digits = raw.replace(/[\s().-]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (digits.startsWith("0091")) digits = digits.slice(4);
  else if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return INDIAN_MOBILE.test(digits) ? digits : null;
}

/** "+919876543210" -> "9876543210" (for the form's +91 field). */
export function mobileWithoutCountryCode(e164: string): string {
  return e164.startsWith("+91") ? e164.slice(3) : e164;
}

/** For logs: "+91 98******10". Never log a full number. */
export function maskMobile(value: string): string {
  const national = nationalMobile(value) ?? value.replace(/\D/g, "").slice(-10);
  if (national.length < 4) return "***";
  return `+91 ${national.slice(0, 2)}${"*".repeat(Math.max(0, national.length - 4))}${national.slice(-2)}`;
}

/** Validate raw form values. Returns clean details, or one error code per field. */
export function parseBusinessDetails(input: BusinessProfileInput | null | undefined): { ok: true; value: BusinessDetails } | { ok: false; errors: ProfileFieldErrors } {
  const source = input ?? {};
  const errors: ProfileFieldErrors = {};

  const shopName = singleLine(source.shopName);
  if (!shopName) errors.shopName = "required";
  else if (shopName.length < SHOP_NAME_MIN) errors.shopName = "tooShort";
  else if (shopName.length > SHOP_NAME_MAX) errors.shopName = "tooLong";

  const rawMobile = typeof source.mobile === "string" ? source.mobile.trim() : "";
  const mobile = nationalMobile(rawMobile);
  if (!rawMobile) errors.mobile = "required";
  else if (!mobile) errors.mobile = "invalidMobile";

  const state = typeof source.state === "string" ? source.state.trim() : "";
  if (!state) errors.state = "required";
  else if (!isStateCode(state)) errors.state = "invalidState";

  const city = singleLine(source.city);
  if (city.length > CITY_MAX) errors.city = "tooLong";

  const address = multiLine(source.address);
  if (address.length > ADDRESS_MAX) errors.address = "tooLong";

  const pincode = typeof source.pincode === "string" ? source.pincode.replace(/\s/g, "") : "";
  if (pincode && !/^[1-9]\d{5}$/.test(pincode)) errors.pincode = "invalidPincode";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      shopName,
      mobile: `+91${mobile}`,
      state: state as StateCode,
      city: city || null,
      address: address || null,
      pincode: pincode || null,
    },
  };
}

/** Onboarding is done once the required details have been saved. The logo is optional. */
export function isProfileComplete(profile: Pick<BusinessProfile, "shopName" | "mobile" | "state" | "completedAt"> | null | undefined): boolean {
  return !!profile && !!profile.completedAt && !!profile.shopName && !!profile.mobile && isStateCode(profile.state);
}
