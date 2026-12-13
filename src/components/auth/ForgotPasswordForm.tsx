"use client";

import { Form } from "@heroui/react";
import NextLink from "next/link";
import { useState, type FormEvent } from "react";
import { useLocale } from "@/i18n/LocaleProvider";
import { authText } from "@/i18n/messages/auth";
import { authClient } from "@/lib/auth/client";
import { authErrorMessage, Field, FormMessage, SubmitButton, type AuthError } from "./fields";

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const locale = useLocale();
  const t = authText[locale];
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setPending(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setPending(false);
    if (error) setError(error);
    else setSent(true);
  }

  if (sent) {
    return (
      <FormMessage status="success" title={t.forgot.checkInbox}>
        {t.forgot.sent}
      </FormMessage>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? <FormMessage status="danger" title={authErrorMessage(error, locale)} /> : null}
      <Form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field label={t.fields.email} name="email" type="email" autoComplete="email" />
        <SubmitButton pending={pending}>{t.forgot.submit}</SubmitButton>
      </Form>
      <p className="text-center text-sm text-ink-muted">
        {t.forgot.remembered}{" "}
        <NextLink href="/sign-in" className="font-medium text-obsidian underline-offset-4 hover:underline">
          {t.forgot.signIn}
        </NextLink>
      </p>
    </div>
  );
}
