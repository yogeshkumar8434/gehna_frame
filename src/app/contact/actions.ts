"use server";

import { headers } from "next/headers";
import { ContactRateLimitError, submitContactMessage } from "@/lib/contact/service";
import { parseContactMessage, type ContactFieldErrors } from "@/lib/contact/schema";

export type ContactFormState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "invalid"; errors: ContactFieldErrors; values: Record<string, string> }
  | { status: "error"; message: string; values: Record<string, string> };

const FIELDS = ["name", "email", "topic", "message"] as const;

export async function sendContactMessage(_prev: ContactFormState, formData: FormData): Promise<ContactFormState> {
  const values = Object.fromEntries(FIELDS.map((f) => [f, String(formData.get(f) ?? "")]));

  // Honeypot: real visitors never see or fill this field. Pretend success for bots.
  if (String(formData.get("website") ?? "").trim()) return { status: "sent" };

  const parsed = parseContactMessage(values);
  if (!parsed.ok) return { status: "invalid", errors: parsed.errors, values };

  const h = await headers();
  const ip = h.get("cf-connecting-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? h.get("x-real-ip") ?? "";

  try {
    await submitContactMessage(parsed.value, ip);
    return { status: "sent" };
  } catch (error) {
    if (error instanceof ContactRateLimitError) return { status: "error", message: error.message, values };
    console.error("[contact] could not save message:", error instanceof Error ? error.message : error);
    return { status: "error", message: "We couldn't send your message just now. Please email us instead.", values };
  }
}
