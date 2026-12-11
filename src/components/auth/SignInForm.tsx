"use client";

import { Form } from "@heroui/react";
import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { track } from "@/lib/analytics";
import { DEFAULT_AFTER_SIGN_IN, safeNextPath } from "@/lib/auth/redirect";
import { authErrorMessage, Divider, Field, FormMessage, PASSWORD_MAX, PausedNote, SubmitButton } from "./fields";
import { GoogleButton } from "./GoogleButton";

type Message = { status: "danger" | "success"; title: string; body?: string };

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
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<Message | null>(() =>
    params.get("error")
      ? googleErrorMessage(params.get("error")!)
      : params.get("reset") === "1"
        ? { status: "success", title: "Password updated.", body: "Sign in with your new password." }
        : null,
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPending(true);
    setMessage(null);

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
      setMessage(
        error.code === "EMAIL_NOT_VERIFIED"
          ? {
              status: "danger",
              title: "Please verify your email first.",
              body: "We've sent a new verification link to your inbox. It expires in 1 hour.",
            }
          : { status: "danger", title: authErrorMessage(error) },
      );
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
      {googleEnabled && emailEnabled ? <Divider label="or" /> : null}

      {emailEnabled ? (
        <Form onSubmit={onSubmit} className="flex flex-col gap-5">
          <Field label="Email" name="email" type="email" autoComplete="email" />
          <Field label="Password" name="password" type="password" autoComplete="current-password" maxLength={PASSWORD_MAX} />
          <NextLink href="/forgot-password" className="-mt-2 self-end text-sm text-champagne-deep underline-offset-4 hover:underline">
            Forgot password?
          </NextLink>
          <SubmitButton pending={pending}>Sign in</SubmitButton>
        </Form>
      ) : (
        <PausedNote>Email and password sign-in is paused for a short while. Please continue with Google.</PausedNote>
      )}

      {signUpsEnabled ? (
        <p className="text-center text-sm text-ink-muted">
          New to GehnaFrame?{" "}
          <NextLink
            href={next === DEFAULT_AFTER_SIGN_IN ? "/sign-up" : `/sign-up?next=${encodeURIComponent(next)}`}
            className="font-medium text-obsidian underline-offset-4 hover:underline"
          >
            Create an account
          </NextLink>
        </p>
      ) : null}
    </div>
  );
}

/** Message for a failed Google redirect (Better Auth appends ?error=<code>). */
function googleErrorMessage(code: string): Message {
  if (code === "SIGN_UPS_PAUSED" || code === "GOOGLE_SIGN_IN_PAUSED") {
    return { status: "danger", title: authErrorMessage({ code }) };
  }
  return { status: "danger", title: "Google sign-in didn't complete.", body: "Please try again, or use your email and password." };
}
