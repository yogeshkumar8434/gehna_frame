"use client";

import { Form } from "@heroui/react";
import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLocale } from "@/i18n/LocaleProvider";
import { authText } from "@/i18n/messages/auth";
import { authClient } from "@/lib/auth/client";
import { track } from "@/lib/analytics";
import { ResendVerification } from "./ResendVerification";
import { safeNextPath } from "@/lib/auth/redirect";
import { authErrorMessage, Divider, Field, FormMessage, PASSWORD_MAX, PASSWORD_MIN, PausedNote, SubmitButton, type AuthError } from "./fields";
import { GoogleButton } from "./GoogleButton";

/** Options come from authAvailability() (config + PostHog kill switches). */
export function SignUpForm({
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
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const locale = useLocale();
  const t = authText[locale];
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [password, setPassword] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email")).trim();
    setPending(true);
    setError(null);

    track("sign_up_submitted", { method: "email" });
    const { error } = await authClient.signUp.email({
      name: String(data.get("name")).trim(),
      email,
      password: String(data.get("password")),
      callbackURL: "/verify-email",
    });
    setPending(false);
    if (error) {
      setError(error);
      return;
    }
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-5">
        <FormMessage status="success" title={t.signUp.checkInbox}>
          {t.signUp.sentTo(sentTo)}
        </FormMessage>
        <ResendVerification email={sentTo} />
        <p className="text-sm leading-relaxed text-ink-muted">
          {t.signUp.alreadyVerified}{" "}
          <NextLink href="/sign-in" className="font-medium text-obsidian underline-offset-4 hover:underline">
            {t.signUp.signIn}
          </NextLink>
        </p>
      </div>
    );
  }

  if (!signUpsEnabled) {
    return (
      <div className="flex flex-col gap-6">
        <PausedNote>{t.signUp.signUpsPaused}</PausedNote>
        <p className="text-center text-sm text-ink-muted">
          {t.signUp.haveAccount}{" "}
          <NextLink href="/sign-in" className="font-medium text-obsidian underline-offset-4 hover:underline">
            {t.signUp.signIn}
          </NextLink>
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? <FormMessage status="danger" title={authErrorMessage(error, locale)} /> : null}

      {googleEnabled ? <GoogleButton next={next} intent="sign_up" /> : null}
      {googleEnabled && emailEnabled ? <Divider label={t.fields.or} /> : null}
      {!emailEnabled ? <PausedNote>{t.signUp.emailPaused}</PausedNote> : null}

      {emailEnabled ? (
        <Form onSubmit={onSubmit} className="flex flex-col gap-5">
          <Field label={t.fields.name} name="name" autoComplete="name" maxLength={100} />
          <Field label={t.fields.email} name="email" type="email" autoComplete="email" />
          <Field
            label={t.fields.password}
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={PASSWORD_MIN}
            maxLength={PASSWORD_MAX}
            description={t.fields.passwordHint(PASSWORD_MIN)}
            onChange={setPassword}
          />
          <Field
            label={t.fields.confirmPassword}
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            maxLength={PASSWORD_MAX}
            validate={(value) => (value && value !== password ? t.fields.passwordsDontMatch : null)}
          />
          <SubmitButton pending={pending}>{t.signUp.submit}</SubmitButton>
        </Form>
      ) : null}

      <p className="text-center text-sm text-ink-muted">
        {t.signUp.haveAccount}{" "}
        <NextLink href="/sign-in" className="font-medium text-obsidian underline-offset-4 hover:underline">
          {t.signUp.signIn}
        </NextLink>
      </p>
    </div>
  );
}
