/**
 * Every custom analytics event GehnaFrame sends, with its properties.
 * One typed catalogue for the browser (`track`) and the server
 * (`captureServerEvent`), so names and shapes can't drift.
 *
 * Rules: no personal data (names, emails, phone numbers), no image URLs, no
 * prompts. Ids are our internal ids only.
 */

import type { JewelleryCategoryId, PhotoFormatId } from "@/lib/agent/photo-options";
import type { StyleId } from "@/lib/agent/photography-styles";

type PaymentKind = "subscription" | "topup" | "trial" | "pack" | "switch";

/** Sent from the browser. */
export type ClientEvents = {
  /** A marketing or pricing call to action (homepage, pricing, Hindi page, type pages). */
  cta_clicked: { cta: string; location: string; plan?: string };
  language_switched: { to: "en" | "hi"; from_path: string };
  contact_email_clicked: { location: string };

  sign_up_submitted: { method: "email" | "google" };
  sign_in_submitted: { method: "email" | "google" };
  /** Google sign-in / sign-up came back with ?error=<code> (Better Auth OAuth callback). */
  google_sign_in_failed: { code: string };
  logged_out: { scope: "this_device" | "other_devices" };

  jewellery_type_selected: { type: JewelleryCategoryId; source: "studio" | "dashboard" | "link" };
  style_selected: { style: StyleId };
  photo_size_selected: { format: PhotoFormatId };
  image_upload_selected: { mime: string; size_kb: number };
  image_upload_rejected: { reason: "type" | "size" | "unreadable" };
  photo_generation_requested: { style: StyleId; format: PhotoFormatId; type: JewelleryCategoryId | "other" };
  /** The browser received a finished photo (server sends photo_generation_completed too). */
  photo_generation_shown: { style: StyleId; format: PhotoFormatId; seconds: number };
  photo_generation_client_failed: { error_code: string };
  photo_downloaded: { source: "studio" | "gallery"; style?: string };
  photos_filtered: { style: string };
  photos_load_more: Record<string, never>;

  checkout_started: { kind: PaymentKind; plan?: string };
  checkout_dismissed: { kind: PaymentKind; plan?: string };
  checkout_failed: { kind: PaymentKind; plan?: string; reason: "payment_failed" | "error" };
  checkout_completed: { kind: PaymentKind; plan?: string };
  subscription_cancel_requested: Record<string, never>;

  enquiry_submitted: { form: "contact" | "custom_order"; topic?: string; volume?: string };

  analytics_preference_changed: { enabled: boolean };
};

/** Sent from the server (authoritative outcomes). */
export type ServerEvents = {
  user_signed_up: Record<string, never>;
  user_logged_in: Record<string, never>;
  photo_generation_completed: {
    generation_id: string;
    style: StyleId;
    format: PhotoFormatId;
    type: string;
    duration_ms: number;
    image_model: string;
    /** GEMINI_IMAGE_SIZE asked for, and the pixel size actually returned. */
    image_size_requested?: string;
    output_width?: number | null;
    output_height?: number | null;
    output_bytes?: number;
    /** True when a fallback model produced the photo. */
    fallback_used?: boolean;
    credits_charged?: number;
    /** True when free sign-up credits paid for the photo (it carries the GehnaFrame watermark). */
    watermarked?: boolean;
    /** Estimate from AI_IMAGE_COST_USD; not an invoice. Null when no price is configured. */
    estimated_cost_usd?: number | null;
  };
  photo_generation_failed: {
    generation_id: string;
    style: StyleId;
    format: PhotoFormatId;
    error_code: string;
    outcome: "failed" | "rejected" | "cancelled";
    duration_ms: number;
    image_size_requested?: string;
    credits_refunded?: number;
  };
  /** Free sign-up credits added once the email was verified (once per email address). */
  free_credits_granted: { credits: number; source: "verification" | "google" | "app" };
  purchase_completed: { kind: PaymentKind; plan?: string; amount_inr: number; credits: number; source: "checkout" | "webhook" | "renewal" };
  /** API monitoring (src/lib/monitoring): one per failed or erroring request. Sanitized, no personal data. */
  api_error: {
    route: string;
    method: string;
    status_code: number | null;
    service: string;
    severity: "info" | "warning" | "error" | "critical";
    error_name: string;
    error_code: string | null;
    error_message: string;
    component: string;
    request_id: string | null;
    duration_ms: number | null;
    handled: boolean;
    related_errors: number;
    occurred_at: string;
    /** What happened to the admin email: skipped (not alertable), sent, deduplicated, rate_limited, disabled, failed. */
    alert: string;
    $process_person_profile?: false;
  };
};

export type ClientEventName = keyof ClientEvents;

/**
 * Data attributes for declarative click tracking in Server Components:
 *   <a {...trackAttrs("cta_clicked", { cta: "start", location: "hero" })}>
 * A single delegated listener (src/instrumentation-client.ts) sends the event.
 */
export function trackAttrs<E extends ClientEventName>(event: E, properties: ClientEvents[E]) {
  return { "data-track": event, "data-track-props": JSON.stringify(properties) } as const;
}
