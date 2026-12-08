"use client";

import { Form } from "@heroui/react";
import NextLink from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { authErrorMessage, Field, FormMessage, PASSWORD_MAX, PASSWORD_MIN, SubmitButton } from "./fields";

export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState("");

  if (!token || params.get("error")) {
    return (
      <div className="flex flex-col gap-5">
        <FormMessage status="danger" title="This reset link is invalid or has expired.">
          Reset links work once and expire after 1 hour.
        </FormMessage>
        <NextLink href="/forgot-password" className="text-sm font-medium text-obsidian underline underline-offset-4">
          Request a new link
        </NextLink>
      </div>
    );
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const { error } = await authClient.resetPassword({
      newPassword: String(new FormData(event.currentTarget).get("password")),
      token: token!,
    });
    if (error) {
      setPending(false);
      setError(authErrorMessage(error));
      return;
    }
    // All sessions were revoked on reset, so sign in again with the new password.
    router.replace("/sign-in?reset=1");
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? <FormMessage status="danger" title={error} /> : null}
      <Form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          description={`At least ${PASSWORD_MIN} characters.`}
          onChange={setPassword}
        />
        <Field
          label="Confirm new password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          maxLength={PASSWORD_MAX}
          validate={(value) => (value && value !== password ? "Passwords don't match." : null)}
        />
        <SubmitButton pending={pending}>Update password</SubmitButton>
      </Form>
    </div>
  );
}
