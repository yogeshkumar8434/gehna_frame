"use client";

import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { CtaLink } from "@/components/landing/primitives";
import { FormMessage } from "./fields";
import { ResendVerification } from "./ResendVerification";

/** Better Auth error codes appended to the callback URL (`?error=…`). */
function describeError(code: string): { title: string; body: string } {
  const normalized = code.toUpperCase();
  if (normalized.includes("EXPIRED")) {
    return { title: "This verification link has expired.", body: "Links are valid for 1 hour. Enter your email below and we’ll send you a new one." };
  }
  if (normalized === "USER_NOT_FOUND") {
    return { title: "We couldn’t find this account.", body: "It may have been deleted. You can create a new account with the same email." };
  }
  if (normalized === "INVALID_USER") {
    return { title: "You’re signed in to a different account.", body: "Sign out, then open the verification link again." };
  }
  return {
    title: "This verification link isn’t valid.",
    body: "It may be incomplete or replaced by a newer link. Enter your email below and we’ll send you a new one.",
  };
}

/** Better Auth redirects here after a verification link is opened. */
export function VerifyEmailStatus() {
  const error = useSearchParams().get("error");

  if (error) {
    const { title, body } = describeError(error);
    return (
      <div className="flex flex-col gap-6">
        <FormMessage status="danger" title={title}>
          {body}
        </FormMessage>
        <ResendVerification />
        <p className="text-center text-sm text-ink-muted">
          Already verified?{" "}
          <NextLink href="/sign-in" className="font-medium text-obsidian underline-offset-4 hover:underline">
            Sign in
          </NextLink>
        </p>
      </div>
    );
  }

  // Reached on success, and when an already-used link is opened for a verified account.
  return (
    <div className="flex flex-col gap-6">
      <FormMessage status="success" title="Your email is verified.">
        Your GehnaFrame account is ready. Create your first photoshoot.
      </FormMessage>
      <CtaLink href="/create" fullWidth>
        Start creating
      </CtaLink>
    </div>
  );
}
