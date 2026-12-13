"use client";

import type { LogoSize } from "@/lib/branding/placement";
import type { BusinessProfile, ProfileFieldErrors } from "@/lib/profile/validation";

/** Browser calls to /api/profile and /api/profile/logo. Errors come back as codes for the page's language. */
export type ApiFailure = { ok: false; code: string; fieldErrors?: ProfileFieldErrors };

async function call<T>(input: string, init: RequestInit): Promise<({ ok: true } & T) | ApiFailure> {
  let response: Response;
  try {
    response = await fetch(input, { ...init, credentials: "same-origin", cache: "no-store" });
  } catch {
    return { ok: false, code: "network" };
  }
  const body = (await response.json().catch(() => null)) as (T & { errorCode?: string; fieldErrors?: ProfileFieldErrors }) | null;
  if (!response.ok || !body) {
    return { ok: false, code: body?.errorCode ?? (response.status === 401 ? "unauthorized" : "generic"), fieldErrors: body?.fieldErrors };
  }
  return { ok: true, ...body };
}

export type ShopDetailsValues = { shopName: string; mobile: string; state: string; city: string; address: string; pincode: string };

export function saveShopDetails(values: ShopDetailsValues) {
  return call<{ profile: BusinessProfile }>("/api/profile", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
}

export function uploadLogo(file: File) {
  const form = new FormData();
  form.append("logo", file);
  return call<{ profile: BusinessProfile; logoUrl: string; width: number; height: number }>("/api/profile/logo", { method: "POST", body: form });
}

export function saveLogoSize(size: LogoSize) {
  return call<{ profile: BusinessProfile }>("/api/profile/logo", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ size }),
  });
}

export function deleteLogo() {
  return call<{ profile: BusinessProfile | null }>("/api/profile/logo", { method: "DELETE" });
}
