"use client";

import { Button, Form } from "@heroui/react";
import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { authErrorMessage, Field, FormMessage, SubmitButton } from "./fields";

const COOLDOWN_SECONDS = 60;

/**
 * Sends a fresh verification link. With `email` it renders a single button
 * (e.g. right after sign-up); without it, an email field first.
 * The server answers the same way whether or not the account exists.
 */
export function ResendVerification({ email }: { email?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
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
      setError(error.status === 429 ? "Too many requests. Please wait a minute and try again." : authErrorMessage(error));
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
      {error ? <FormMessage status="danger" title={error} /> : null}
      {sent && !error ? (
        <FormMessage status="success" title="A new link is on its way.">
          If the account still needs verifying, check your inbox (and spam folder) for an email from GehnaFrame. The link expires
          in 1 hour.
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
          {cooldown > 0 ? `Resend available in ${cooldown}s` : "Resend verification email"}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {status}
      <Form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field label="Email" name="email" type="email" autoComplete="email" />
        <SubmitButton pending={pending || cooldown > 0}>
          {cooldown > 0 ? `Resend available in ${cooldown}s` : "Send a new verification link"}
        </SubmitButton>
      </Form>
    </div>
  );
}
