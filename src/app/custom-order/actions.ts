"use server";

import { headers } from "next/headers";
import { ContactRateLimitError, submitContactMessage } from "@/lib/contact/service";
import { CUSTOM_ORDER_TOPIC, CUSTOM_ORDER_VOLUMES, parseContactMessage, type ContactFieldErrors } from "@/lib/contact/schema";
import { logger } from "@/lib/logger";
import { getServerFlag } from "@/lib/posthog/flags-server";
import type { EnquiryErrorCode } from "@/app/contact/actions";

export type CallRequestState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "invalid"; errors: ContactFieldErrors; values: Record<string, string> }
  | { status: "error"; code: EnquiryErrorCode; message: string; values: Record<string, string> };

const FIELDS = ["name", "phone", "email", "business", "volume", "details"] as const;

/** "Request a call" for custom and bulk orders. Stored and emailed like a contact message. */
export async function requestCall(_prev: CallRequestState, formData: FormData): Promise<CallRequestState> {
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "").trim()]));
  if (String(formData.get("website") ?? "").trim()) return { status: "sent" }; // honeypot
  if (await getServerFlag("pause-enquiries")) return { status: "error", code: "paused", message: "Our enquiry form is paused for a short while. Please email us at hello@gehnaframe.in instead.", values };

  const volume = (CUSTOM_ORDER_VOLUMES as readonly string[]).includes(values.volume) ? values.volume : "Not specified";
  const message = [
    "Please call me about a custom / bulk order.",
    `Business: ${values.business || "Not given"}`,
    `Photos per month: ${volume}`,
    values.details ? `\n${values.details}` : "",
  ].join("\n");

  const parsed = parseContactMessage({
    name: values.name,
    email: values.email,
    phone: values.phone,
    topic: CUSTOM_ORDER_TOPIC,
    message,
  });
  if (!parsed.ok) return { status: "invalid", errors: parsed.errors, values };
  if (!parsed.value.phone) return { status: "invalid", errors: { phone: "Please enter your phone number so we can call you." }, values };

  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "";
  try {
    await submitContactMessage(parsed.value, ip);
    return { status: "sent" };
  } catch (error) {
    if (error instanceof ContactRateLimitError) return { status: "error", code: "rate_limited", message: error.message, values };
    logger.error("custom-order", "could not save request", error);
    return { status: "error", code: "failed", message: "We couldn't send your request just now. Please email us instead.", values };
  }
}
