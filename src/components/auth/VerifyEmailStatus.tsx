"use client";

import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { CtaLink } from "@/components/landing/primitives";
import type { Locale } from "@/i18n/config";
import { useLocale } from "@/i18n/LocaleProvider";
import { authText } from "@/i18n/messages/auth";
import { FormMessage } from "./fields";
import { ResendVerification } from "./ResendVerification";

/** Better Auth error codes appended to the callback URL (`?error=…`). */
function describeError(code: string, locale: Locale): { title: string; body: string } {
  const t = authText[locale].verify;
  const normalized = code.toUpperCase();
  if (normalized.includes("EXPIRED")) return { title: t.expired, body: t.expiredBody };
  if (normalized === "USER_NOT_FOUND") return { title: t.notFound, body: t.notFoundBody };
  if (normalized === "INVALID_USER") return { title: t.otherAccount, body: t.otherAccountBody };
  return { title: t.invalid, body: t.invalidBody };
}

/** Better Auth redirects here after a verification link is opened. */
export function VerifyEmailStatus() {
  const error = useSearchParams().get("error");
  const locale = useLocale();
  const t = authText[locale].verify;

  if (error) {
    const { title, body } = describeError(error, locale);
    return (
      <div className="flex flex-col gap-6">
        <FormMessage status="danger" title={title}>
          {body}
        </FormMessage>
        <ResendVerification />
        <p className="text-center text-sm text-ink-muted">
          {t.alreadyVerified}{" "}
          <NextLink href="/sign-in" className="font-medium text-obsidian underline-offset-4 hover:underline">
            {t.signIn}
          </NextLink>
        </p>
      </div>
    );
  }

  // Reached on success, and when an already-used link is opened for a verified account.
  return (
    <div className="flex flex-col gap-6">
      <FormMessage status="success" title={t.verified}>
        {t.verifiedBody}
      </FormMessage>
      <CtaLink href="/create" fullWidth>
        {t.startCreating}
      </CtaLink>
    </div>
  );
}
