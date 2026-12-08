"use client";

import { Form } from "@heroui/react";
import NextLink from "next/link";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { authErrorMessage, Field, FormMessage, SubmitButton } from "./fields";

export function ForgotPasswordForm() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email")).trim();
    setPending(true);
    setError(null);
    const { error } = await authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
    setPending(false);
    if (error) setError(authErrorMessage(error));
    else setSent(true);
  }

  if (sent) {
    return (
      <FormMessage status="success" title="Check your inbox.">
        If an account uses that email, we&apos;ve sent a link to reset the password. The link expires in 1 hour.
      </FormMessage>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? <FormMessage status="danger" title={error} /> : null}
      <Form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <SubmitButton pending={pending}>Send reset link</SubmitButton>
      </Form>
      <p className="text-center text-sm text-ink-muted">
        Remembered it?{" "}
        <NextLink href="/sign-in" className="font-medium text-obsidian underline-offset-4 hover:underline">
          Sign in
        </NextLink>
      </p>
    </div>
  );
}
