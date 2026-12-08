"use client";

import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { CtaLink } from "@/components/landing/primitives";
import { FormMessage } from "./fields";

/** Better Auth redirects here after a verification link is opened (`?error=…` on failure). */
export function VerifyEmailStatus() {
  const error = useSearchParams().get("error");

  if (error) {
    return (
      <div className="flex flex-col gap-5">
        <FormMessage status="danger" title="This verification link is invalid or has expired.">
          Sign in with your email and password and we&apos;ll send you a fresh link automatically.
        </FormMessage>
        <NextLink href="/sign-in" className="text-sm font-medium text-obsidian underline underline-offset-4">
          Go to sign in
        </NextLink>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <FormMessage status="success" title="Your email is verified.">
        You can now create your first photoshoot.
      </FormMessage>
      <CtaLink href="/create" fullWidth>
        Start creating
      </CtaLink>
    </div>
  );
}
