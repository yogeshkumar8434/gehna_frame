import "server-only";
import { site } from "@/content/site";
import { serverEnv } from "@/lib/env";

/** Sender when EMAIL_FROM is not set. The domain must be verified with the email provider. */
export const DEFAULT_EMAIL_FROM = `GehnaFrame <${site.email}>`;
const siteUrl = site.url.replace(/\/+$/, "");
const siteHost = siteUrl.replace(/^https?:\/\//, "");

type Email = { to: string | string[]; subject: string; text: string; html: string; /** Where replies go (e.g. a contact-form sender). */ replyTo?: string };

const RESEND_ENDPOINT = "https://api.resend.com/emails";

/**
 * Send a transactional email through Resend's HTTP API (no SDK needed).
 *
 * Sender: EMAIL_FROM, default "GehnaFrame <hello@gehnaframe.in>".
 * Without RESEND_API_KEY:
 *   - development: the message (including its link) is printed to the server console;
 *   - production: throws, so a misconfigured deployment fails loudly.
 */
export async function sendEmail(email: Email): Promise<void> {
  const { RESEND_API_KEY, EMAIL_FROM = DEFAULT_EMAIL_FROM } = serverEnv();

  if (!RESEND_API_KEY) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Email provider is not configured (set RESEND_API_KEY).");
    }
    console.info(`\n[email:dev] To: ${email.to}\n[email:dev] Subject: ${email.subject}\n${email.text}\n`);
    return;
  }

  const response = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: EMAIL_FROM,
      to: Array.isArray(email.to) ? email.to : [email.to],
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

type ActionEmailOptions = {
  to: string;
  subject: string;
  /** Inbox preview text (hidden in the body). */
  preheader: string;
  heading: string;
  /** Recipient's name, used in the greeting when present. */
  name?: string | null;
  intro: string;
  action: string;
  url: string;
  outro: string;
};

const BRAND = {
  obsidian: "#171613",
  ivory: "#f7f3ec",
  champagne: "#b49a69",
  champagneDeep: "#7d6639",
  muted: "#5f5850",
  line: "#e7dfd2",
};

/**
 * Branded single-action email (verify, reset…). Table layout with inline styles
 * so it renders in Gmail, Outlook and Apple Mail; fluid up to 560px for mobile.
 */
export function actionEmail(options: ActionEmailOptions): Email {
  const { to, subject, preheader, heading, name, intro, action, url, outro } = options;
  const firstName = name?.trim().split(/\s+/)[0];
  const greeting = firstName ? `Hello ${firstName},` : "Hello,";
  const safeUrl = escapeHtml(url);
  const serif = "'Cormorant Garamond',Georgia,'Times New Roman',serif";
  const sans = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";

  return {
    to,
    subject,
    text: `${greeting}\n\n${intro}\n\n${action}:\n${url}\n\n${outro}\n\nThe GehnaFrame team\n${siteHost}`,
    html: `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:${BRAND.ivory};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.ivory}"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid ${BRAND.line}">
<tr><td align="center" style="background:${BRAND.obsidian};padding:30px 24px 26px">
<p style="margin:0;font-family:${serif};font-size:26px;letter-spacing:0.18em;color:${BRAND.champagne}">GEHNAFRAME</p>
<p style="margin:8px 0 0;font-family:${sans};font-size:10px;letter-spacing:0.32em;text-transform:uppercase;color:#bdb3a3">Jewellery photography</p>
</td></tr>
<tr><td style="height:3px;background:${BRAND.champagne};font-size:0;line-height:0">&nbsp;</td></tr>
<tr><td style="padding:40px 36px 12px;font-family:${sans};color:${BRAND.obsidian}">
<h1 style="margin:0 0 20px;font-family:${serif};font-weight:500;font-size:30px;line-height:1.2;color:${BRAND.obsidian}">${escapeHtml(heading)}</h1>
<p style="margin:0 0 14px;font-size:15px;line-height:1.65">${escapeHtml(greeting)}</p>
<p style="margin:0 0 30px;font-size:15px;line-height:1.65">${escapeHtml(intro)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" width="100%"><tr><td align="center">
<table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="${BRAND.obsidian}" style="background:${BRAND.obsidian};border:1px solid ${BRAND.champagne}">
<a href="${safeUrl}" target="_blank" style="display:inline-block;padding:16px 34px;font-family:${sans};font-size:14px;font-weight:600;letter-spacing:0.08em;color:${BRAND.champagne};text-decoration:none">${escapeHtml(action)}</a>
</td></tr></table>
</td></tr></table>
<p style="margin:30px 0 0;font-size:13px;line-height:1.65;color:${BRAND.muted}">${escapeHtml(outro)}</p>
</td></tr>
<tr><td style="padding:20px 36px 36px;font-family:${sans}">
<p style="margin:0 0 6px;font-size:12px;line-height:1.6;color:${BRAND.muted}">Button not working? Copy this link into your browser:</p>
<p style="margin:0;font-size:12px;line-height:1.6;word-break:break-all"><a href="${safeUrl}" style="color:${BRAND.champagneDeep}">${safeUrl}</a></p>
</td></tr>
<tr><td style="border-top:1px solid ${BRAND.line};padding:22px 36px;font-family:${sans};font-size:11px;line-height:1.7;color:${BRAND.muted}" align="center">
GehnaFrame · <a href="${siteUrl}" style="color:${BRAND.muted}">${siteHost}</a> · <a href="mailto:${site.email}" style="color:${BRAND.muted}">${site.email}</a><br>
You received this email because of an action on your GehnaFrame account.
</td></tr>
</table>
</td></tr></table>
</body></html>`,
  };
}
