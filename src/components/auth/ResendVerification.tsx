"use client";

import { Button, Form } from "@heroui/react";
import { useEffect, useState, type FormEvent } from "react";
import { useLocale } from "@/i18n/LocaleProvider";
import { authText } from "@/i18n/messages/auth";
import { authClient } from "@/lib/auth/client";
import { authErrorMessage, Field, FormMessage, SubmitButton, type AuthError } from "./fields";

const COOLDOWN_SECONDS = 60;

/**
 * Sends a fresh verification link. With `email` it renders a single button
 * (e.g. right after sign-up); without it, an email field first.
 * The server answers the same way whether or not the account exists.
 */
export function ResendVerification({ email }: { email?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const locale = useLocale();
  const t = authText[locale];
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function send(address: string) {
    setPending(true);
    setError(null);
    const { error } = await authClient.sendVerificationEmail({ email: address, callbackURL: "/verify-email" });
    setPending(false);
    if (error) {
      setError(error);
      return;
    }
    setSent(true);
    setCooldown(COOLDOWN_SECONDS);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(String(new FormData(event.currentTarget).get("email")).trim());
  }

  const status = (
    <>
      {error ? (
        <FormMessage status="danger" title={error.status === 429 ? t.errors.tooManyRequests : authErrorMessage(error, locale)} />
      ) : null}
      {sent && !error ? (
        <FormMessage status="success" title={t.resend.sentTitle}>
          {t.resend.sentBody}
        </FormMessage>
      ) : null}
    </>
  );

  if (email) {
    return (
      <div className="flex flex-col gap-4">
        {status}
        <Button
          variant="outline"
          isPending={pending}
          isDisabled={cooldown > 0}
          onPress={() => void send(email)}
          className="min-h-11 rounded-sm border-obsidian/20 text-sm"
        >
          {cooldown > 0 ? t.resend.cooldown(cooldown) : t.resend.resend}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {status}
      <Form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field label={t.fields.email} name="email" type="email" autoComplete="email" />
        <SubmitButton pending={pending || cooldown > 0}>
          {cooldown > 0 ? t.resend.cooldown(cooldown) : t.resend.sendNew}
        </SubmitButton>
      </Form>
    </div>
  );
}
