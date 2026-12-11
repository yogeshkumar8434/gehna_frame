import { z } from "zod";

/** Topics a visitor can pick on /contact. */
export const CONTACT_TOPICS = ["General question", "Pricing & billing", "Technical help", "Partnerships", "Privacy request"] as const;

/** Topic used by the "Request a call" form on /custom-order (not offered on /contact). */
export const CUSTOM_ORDER_TOPIC = "Custom / bulk order";

/** Monthly volumes offered on the custom-order form. */
export const CUSTOM_ORDER_VOLUMES = ["Under 100 photos", "100–300 photos", "300–1,000 photos", "1,000+ photos"] as const;

export const ContactMessageSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100, "Name is too long."),
  email: z.email("Please enter a valid email address.").trim().max(200),
  topic: z.enum([...CONTACT_TOPICS, CUSTOM_ORDER_TOPIC], "Please choose a topic."),
  /** Optional, used by the call-request form. Indian or international number. */
  phone: z
    .string()
    .trim()
    .regex(/^\+?[0-9][0-9\s-]{8,15}$/, "Please enter a valid phone number, e.g. +91 98765 43210.")
    .optional(),
  message: z
    .string()
    .trim()
    .min(10, "Please write a little more (at least 10 characters).")
    .max(4000, "Please keep your message under 4,000 characters."),
});

export type ContactMessage = z.infer<typeof ContactMessageSchema>;

export type ContactFieldErrors = Partial<Record<keyof ContactMessage, string>>;

/** Validate raw form values; returns the clean message or the first error per field. */
export function parseContactMessage(
  input: Record<string, unknown>,
): { ok: true; value: ContactMessage } | { ok: false; errors: ContactFieldErrors } {
  const result = ContactMessageSchema.safeParse(input);
  if (result.success) return { ok: true, value: result.data };
  const errors: ContactFieldErrors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] as keyof ContactMessage;
    errors[field] ??= issue.message;
  }
  return { ok: false, errors };
}
