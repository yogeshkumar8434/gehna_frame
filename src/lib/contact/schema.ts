import { z } from "zod";

/** Topics a visitor can pick on /contact. */
export const CONTACT_TOPICS = ["General question", "Pricing & billing", "Technical help", "Partnerships", "Privacy request"] as const;

export const ContactMessageSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100, "Name is too long."),
  email: z.email("Please enter a valid email address.").trim().max(200),
  topic: z.enum(CONTACT_TOPICS, "Please choose a topic."),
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
