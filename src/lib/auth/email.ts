import "server-only";
import { serverEnv } from "@/lib/env";

type Email = { to: string; subject: string; text: string; html: string; /** Where replies go (e.g. a contact-form sender). */ replyTo?: string };

const RESEND_ENDPOINT = "https://api.resend.com/emails";

/**
 * Send a transactional email through Resend's HTTP API (no SDK needed).
 *
 * Without RESEND_API_KEY / EMAIL_FROM:
 *   - development: the message (including its link) is printed to the server console;
 *   - production: throws, so a misconfigured deployment fails loudly.
 */
export async function sendEmail(email: Email): Promise<void> {
  const { RESEND_API_KEY, EMAIL_FROM } = serverEnv();

  if (!RESEND_API_KEY || !EMAIL_FROM) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email provider is not configured (set RESEND_API_KEY and EMAIL_FROM).");
    }
    console.info(`\n[email:dev] To: ${email.to}\n[email:dev] Subject: ${email.subject}\n${email.text}\n`);
    return;
  }

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: [email.to],
      subject: email.subject,
      text: email.text,
      html: email.html,
      ...(email.replyTo ? { reply_to: email.replyTo } : {}),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    // Resend error bodies contain no secrets, but keep the log short.
    const detail = (await response.text().catch(() => "")).slice(0, 300);
    throw new Error(`Email provider returned ${response.status}: ${detail}`);
  }
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** Minimal, client-safe action email: one paragraph and one button. */
export function actionEmail(options: { to: string; subject: string; intro: string; action: string; url: string; outro: string }): Email {
  const { to, subject, intro, action, url, outro } = options;
  const safeUrl = escapeHtml(url);
  return {
    to,
    subject,
    text: `${intro}\n\n${action}: ${url}\n\n${outro}\n\n— GehnaFrame`,
    html: `<!doctype html><html><body style="margin:0;background:#f7f3ec;font-family:Helvetica,Arial,sans-serif;color:#171613">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border:1px solid #e7dfd2" cellpadding="0" cellspacing="0"><tr><td style="padding:36px 32px">
<p style="margin:0 0 24px;font-size:20px;font-family:Georgia,serif">GehnaFrame</p>
<p style="margin:0 0 24px;font-size:15px;line-height:1.6">${escapeHtml(intro)}</p>
<p style="margin:0 0 24px"><a href="${safeUrl}" style="display:inline-block;background:#171613;color:#f7f3ec;text-decoration:none;padding:12px 22px;font-size:14px">${escapeHtml(action)}</a></p>
<p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#6b6358">${escapeHtml(outro)}</p>
<p style="margin:0;font-size:12px;line-height:1.6;color:#6b6358;word-break:break-all">${safeUrl}</p>
</td></tr></table></td></tr></table></body></html>`,
  };
}
