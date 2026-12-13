"use client";

import { Form } from "@heroui/react";
import NextLink from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLocale } from "@/i18n/LocaleProvider";
import { authText } from "@/i18n/messages/auth";
import { authClient } from "@/lib/auth/client";
import { authErrorMessage, Field, FormMessage, PASSWORD_MAX, PASSWORD_MIN, SubmitButton, type AuthError } from "./fields";

export function ResetPasswordForm() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get("token");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<AuthError | null>(null);
  const locale = useLocale();
  const t = authText[locale];
  const [password, setPassword] = useState("");

  if (!token || params.get("error")) {
    return (
      <div className="flex flex-col gap-5">
        <FormMessage status="danger" title={t.reset.invalidLink}>
          {t.reset.invalidLinkBody}
        </FormMessage>
        <NextLink href="/forgot-password" className="text-sm font-medium text-obsidian underline underline-offset-4">
          {t.reset.requestNew}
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
      setError(error);
      return;
    }
    // All sessions were revoked on reset, so sign in again with the new password.
    router.replace("/sign-in?reset=1");
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? <FormMessage status="danger" title={authErrorMessage(error, locale)} /> : null}
      <Form onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field
          label={t.fields.newPassword}
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN}
          maxLength={PASSWORD_MAX}
          description={t.fields.passwordHint(PASSWORD_MIN)}
          onChange={setPassword}
        />
        <Field
          label={t.fields.confirmNewPassword}
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          maxLength={PASSWORD_MAX}
          validate={(value) => (value && value !== password ? t.fields.passwordsDontMatch : null)}
        />
        <SubmitButton pending={pending}>{t.reset.submit}</SubmitButton>
      </Form>
    </div>
  );
}
