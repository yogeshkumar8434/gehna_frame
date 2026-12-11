import "server-only";
import { createHash } from "node:crypto";
import { ObjectId } from "mongodb";
import { site } from "@/content/site";
import { escapeHtml, sendEmail } from "@/lib/auth/email";
import { contactMessages, ensureIndexes } from "@/lib/db/collections";
import { serverEnv } from "@/lib/env";
import type { ContactMessage } from "./schema";
import { logger } from "@/lib/logger";

/** At most this many messages per client IP per hour. */
export const CONTACT_LIMIT_PER_HOUR = 5;

export class ContactRateLimitError extends Error {
  constructor() {
    super("You've sent several messages already. Please try again in an hour, or email us directly.");
    this.name = "ContactRateLimitError";
  }
}

function hashIp(ip: string): string {
  // Salted with the app secret so stored hashes can't be reversed by lookup tables.
  return createHash("sha256").update(`${serverEnv().BETTER_AUTH_SECRET}:${ip}`).digest("hex").slice(0, 32);
}

/**
 * Store a contact message and notify the inbox. The message is saved first, so
 * nothing is lost if the email provider is down (it stays in `contact_messages`).
 */
export async function submitContactMessage(message: ContactMessage, clientIp: string): Promise<void> {
  await ensureIndexes();
  const ipHash = hashIp(clientIp || "unknown");
  const since = new Date(Date.now() - 60 * 60 * 1000);
  const recent = await contactMessages().countDocuments({ ipHash, createdAt: { $gte: since } });
  if (recent >= CONTACT_LIMIT_PER_HOUR) throw new ContactRateLimitError();

  const _id = new ObjectId();
  await contactMessages().insertOne({ _id, ...message, ipHash, emailed: false, createdAt: new Date() });

  const inbox = serverEnv().CONTACT_INBOX ?? site.email;
  const lines = [
    `From: ${message.name} <${message.email}>`,
    ...(message.phone ? [`Phone: ${message.phone}`] : []),
    `Topic: ${message.topic}`,
    "",
    message.message,
  ];
  try {
    await sendEmail({
      to: inbox,
      replyTo: message.email,
      subject: `[GehnaFrame] ${message.topic} from ${message.name}`,
      text: `${lines.join("\n")}\n\nMessage id: ${_id.toHexString()}`,
      html: `<div style="font-family:Helvetica,Arial,sans-serif;font-size:14px;line-height:1.6;color:#171613">
<p><strong>From:</strong> ${escapeHtml(message.name)} &lt;${escapeHtml(message.email)}&gt;<br/>${message.phone ? `<strong>Phone:</strong> ${escapeHtml(message.phone)}<br/>` : ""}<strong>Topic:</strong> ${escapeHtml(message.topic)}</p>
<p style="white-space:pre-wrap">${escapeHtml(message.message)}</p>
<p style="color:#6b6358;font-size:12px">Reply to this email to answer. Message id: ${_id.toHexString()}</p></div>`,
    });
    await contactMessages().updateOne({ _id }, { $set: { emailed: true } });
  } catch (error) {
    // Saved already; log without the visitor's details.
    logger.error("contact", "notification email failed", error);
  }
}
