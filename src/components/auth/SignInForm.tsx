"use client";

import { Form } from "@heroui/react";
import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/i18n/config";
import { useLocale } from "@/i18n/LocaleProvider";
import { authText } from "@/i18n/messages/auth";
import { authClient } from "@/lib/auth/client";
import { track } from "@/lib/analytics";
import { DEFAULT_AFTER_SIGN_IN, safeNextPath } from "@/lib/auth/redirect";
import { authErrorMessage, Divider, Field, FormMessage, PASSWORD_MAX, SubmitButton, type AuthError } from "./fields";
import { GoogleButton } from "./GoogleButton";

/** What to tell the visitor, kept as data so the text follows a language switch. */
type Notice =
  | { kind: "error"; error: AuthError }
  | { kind: "googleError"; code: string }
  | { kind: "notVerified" }
  | { kind: "passwordUpdated" };

type Message = { status: "danger" | "success"; title: string; body?: string };

function describe(notice: Notice, locale: Locale, emailEnabled: boolean): Message {
  const t = authText[locale];
  switch (notice.kind) {
    case "error":
      return { status: "danger", title: authErrorMessage(notice.error, locale) };
    case "googleError":
      return googleErrorMessage(notice.code, locale, emailEnabled);
    case "notVerified":
      return { status: "danger", title: t.signIn.verifyFirst, body: t.signIn.verifyFirstBody };
    case "passwordUpdated":
      return { status: "success", title: t.signIn.passwordUpdated, body: t.signIn.passwordUpdatedBody };
  }
}

/** `googleEnabled` / `emailEnabled` / `signUpsEnabled` come from authAvailability() (config + PostHog kill switches). */
export function SignInForm({
  googleEnabled,
  emailEnabled = true,
  signUpsEnabled = true,
}: {
  googleEnabled: boolean;
  emailEnabled?: boolean;
  signUpsEnabled?: boolean;
}) {
  const params = useSearchParams();
  const next = safeNextPath(params.get("next"));
  const locale = useLocale();
  const t = authText[locale];
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(() =>
    params.get("error")
      ? { kind: "googleError", code: params.get("error")! }
      : params.get("reset") === "1"
        ? { kind: "passwordUpdated" }
        : null,
  );
  const message = notice ? describe(notice, locale, emailEnabled) : null;
  // Report failed Google redirects (code only, no personal data) so they show up in PostHog.
  const googleCode = params.get("error");
  useEffect(() => {
    if (googleCode) track("google_sign_in_failed", { code: googleCode.slice(0, 64) });
  }, [googleCode]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setNotice(null);

    track("sign_in_submitted", { method: "email" });
    const { error } = await authClient.signIn.email({
      email: String(data.get("email")).trim(),
      password: String(data.get("password")),
      // On success the auth client navigates here. It is also where the fresh
      // verification link (sent if the email isn't verified yet) lands.
      callbackURL: next,
    });

    if (error) {
      setPending(false);
      setNotice(error.code === "EMAIL_NOT_VERIFIED" ? { kind: "notVerified" } : { kind: "error", error });
      return;
    }
    // Signed in: the auth client is now navigating to `next`; keep the button pending.
  }

  return (
    <div className="flex flex-col gap-6">
      {message ? (
        <FormMessage status={message.status} title={message.title}>
          {message.body}
        </FormMessage>
      ) : null}

      {googleEnabled ? <GoogleButton next={next} /> : null}
      {googleEnabled && emailEnabled ? <Divider label={t.fields.or} /> : null}

      {/* When "pause-email-sign-in" is on the email form is simply left out (no notice). */}
      {emailEnabled ? (
        <Form onSubmit={onSubmit} className="flex flex-col gap-5">
          <Field label={t.fields.email} name="email" type="email" autoComplete="email" />
          <Field label={t.fields.password} name="password" type="password" autoComplete="current-password" maxLength={PASSWORD_MAX} />
          <NextLink href="/forgot-password" className="-mt-2 self-end text-sm text-champagne-deep underline-offset-4 hover:underline">
            {t.signIn.forgot}
          </NextLink>
          <SubmitButton pending={pending}>{t.signIn.submit}</SubmitButton>
        </Form>
      ) : null}

      {signUpsEnabled ? (
        <p className="text-center text-sm text-ink-muted">
          {t.signIn.newHere}{" "}
          <NextLink
            href={next === DEFAULT_AFTER_SIGN_IN ? "/sign-up" : `/sign-up?next=${encodeURIComponent(next)}`}
            className="font-medium text-obsidian underline-offset-4 hover:underline"
          >
            {t.signIn.createAccount}
          </NextLink>
        </p>
      ) : null}
    </div>
  );
}

/**
 * Message for a failed Google redirect (Better Auth appends ?error=<code>).
 * Unknown codes keep the general message and show the code, so a failure can be traced.
 */
function googleErrorMessage(code: string, locale: Locale, emailEnabled: boolean): Message {
  if (code === "SIGN_UPS_PAUSED" || code === "GOOGLE_SIGN_IN_PAUSED") {
    return { status: "danger", title: authErrorMessage({ code }, locale) };
  }
  const t = authText[locale].google;
  const retry = emailEnabled ? t.didntCompleteBody : t.tryAgainBody;
  switch (code.toLowerCase()) {
    case "access_denied":
      return { status: "danger", title: t.cancelled, body: retry };
    case "state_mismatch":
    case "state_not_found":
    case "please_restart_the_process":
    case "invalid_callback_request":
    case "no_code":
      return { status: "danger", title: t.expired, body: t.tryAgainBody };
    case "account_not_linked":
      return { status: "danger", title: t.notLinked, body: t.notLinkedBody };
    case "email_not_found":
      return { status: "danger", title: t.noEmail, body: retry };
    default:
      return { status: "danger", title: t.didntComplete, body: `${retry} ${t.errorCode(code)}` };
  }
}
