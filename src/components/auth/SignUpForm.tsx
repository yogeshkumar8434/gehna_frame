"use client";

import { Form } from "@heroui/react";
import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { track } from "@/lib/analytics";
import { ResendVerification } from "./ResendVerification";
import { safeNextPath } from "@/lib/auth/redirect";
import { authErrorMessage, Divider, Field, FormMessage, PASSWORD_MAX, PASSWORD_MIN, PausedNote, SubmitButton } from "./fields";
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
  const [error, setError] = useState<string | null>(null);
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
      setError(authErrorMessage(error));
      return;
    }
    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-5">
        <FormMessage status="success" title="Check your inbox.">
          If {sentTo} can be used for a new account, we&apos;ve sent a verification link to it from hello@gehnaframe.in. The
          link expires in 1 hour. Can&apos;t find it? Check your spam or promotions folder.
        </FormMessage>
        <ResendVerification email={sentTo} />
        <p className="text-sm leading-relaxed text-ink-muted">
          Already verified?{" "}
          <NextLink href="/sign-in" className="font-medium text-obsidian underline-offset-4 hover:underline">
            Sign in
          </NextLink>
        </p>
      </div>
    );
  }

  if (!signUpsEnabled) {
    return (
      <div className="flex flex-col gap-6">
        <PausedNote>New sign-ups are paused for a short while. Please check back soon.</PausedNote>
        <p className="text-center text-sm text-ink-muted">
          Already have an account?{" "}
          <NextLink href="/sign-in" className="font-medium text-obsidian underline-offset-4 hover:underline">
            Sign in
          </NextLink>
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? <FormMessage status="danger" title={error} /> : null}

      {googleEnabled ? <GoogleButton next={next} label="Sign up with Google" intent="sign_up" /> : null}
      {googleEnabled && emailEnabled ? <Divider label="or" /> : null}
      {!emailEnabled ? <PausedNote>Sign-up with email is paused for a short while. Please continue with Google.</PausedNote> : null}

      {emailEnabled ? (
        <Form onSubmit={onSubmit} className="flex flex-col gap-5">
          <Field label="Name" name="name" autoComplete="name" maxLength={100} />
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={PASSWORD_MIN}
            maxLength={PASSWORD_MAX}
            description={`At least ${PASSWORD_MIN} characters.`}
            onChange={setPassword}
          />
          <Field
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            maxLength={PASSWORD_MAX}
            validate={(value) => (value && value !== password ? "Passwords don't match." : null)}
          />
          <SubmitButton pending={pending}>Create account</SubmitButton>
        </Form>
      ) : null}

      <p className="text-center text-sm text-ink-muted">
        Already have an account?{" "}
        <NextLink href="/sign-in" className="font-medium text-obsidian underline-offset-4 hover:underline">
          Sign in
        </NextLink>
      </p>
    </div>
  );
}
