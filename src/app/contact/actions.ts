"use server";

import { headers } from "next/headers";
import { ContactRateLimitError, submitContactMessage } from "@/lib/contact/service";
import { parseContactMessage, type ContactFieldErrors } from "@/lib/contact/schema";
import { logger } from "@/lib/logger";
import { getServerFlag } from "@/lib/posthog/flags-server";

/** Lets the form show the error in the page's language (the message is English). */
export type EnquiryErrorCode = "paused" | "rate_limited" | "failed";

export type ContactFormState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "invalid"; errors: ContactFieldErrors; values: Record<string, string> }
  | { status: "error"; code: EnquiryErrorCode; message: string; values: Record<string, string> };

const FIELDS = ["name", "email", "topic", "message"] as const;

export async function sendContactMessage(_prev: ContactFormState, formData: FormData): Promise<ContactFormState> {
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")]));

  // Honeypot: real visitors never see or fill this field. Pretend success for bots.
  if (String(formData.get("website") ?? "").trim()) return { status: "sent" };
  if (await getServerFlag("pause-enquiries")) return { status: "error", code: "paused", message: "Our enquiry form is paused for a short while. Please email us at hello@gehnaframe.in instead.", values };

  const parsed = parseContactMessage(values);
  if (!parsed.ok) return { status: "invalid", errors: parsed.errors, values };

  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "";

  try {
    await submitContactMessage(parsed.value, ip);
    return { status: "sent" };
  } catch (error) {
    if (error instanceof ContactRateLimitError) return { status: "error", code: "rate_limited", message: error.message, values };
    logger.error("contact", "could not save message", error);
    return { status: "error", code: "failed", message: "We couldn't send your message just now. Please email us instead.", values };
  }
}
