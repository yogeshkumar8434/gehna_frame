"use client";

import { Alert, Button, Description, FieldError, Input, Label, TextField } from "@heroui/react";
import type { ComponentProps, ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import { useLocale } from "@/i18n/LocaleProvider";
import { authText } from "@/i18n/messages/auth";

type FieldProps = {
  label: string;
  name: string;
  type?: "text" | "email" | "password";
  autoComplete?: string;
  minLength?: number;
  maxLength?: number;
  validate?: ComponentProps<typeof TextField>["validate"];
  autoFocus?: boolean;
  /** Hint shown under the input (linked via aria-describedby). */
  description?: string;
  onChange?: (value: string) => void;
};

/**
 * Labelled, required text input with native + custom validation messages.
 * The browser's own messages follow the browser's language, so the common
 * ones are replaced with text in the page's language.
 */
export function Field({ label, type = "text", maxLength = 254, description, ...props }: FieldProps) {
  const t = authText[useLocale()].fields;
  return (
    <TextField isRequired type={type} maxLength={maxLength} fullWidth {...props}>
      <Label className="text-sm font-medium text-obsidian">{label}</Label>
      <Input className="mt-1.5 h-12 rounded-sm border border-obsidian/15 bg-ivory/40 px-3.5 text-base shadow-none" />
      {description ? <Description className="mt-1.5 text-sm text-ink-muted">{description}</Description> : null}
      <FieldError className="mt-1.5 text-sm text-danger">
        {({ validationDetails, validationErrors }) => {
          if (validationDetails.customError) return validationErrors.join(" ");
          if (validationDetails.valueMissing) return t.required;
          if (validationDetails.typeMismatch) return t.invalidEmail;
          if (validationDetails.tooShort && props.minLength) return t.tooShort(props.minLength);
          if (validationDetails.tooLong) return t.tooLong(maxLength);
          return validationErrors.join(" ");
        }}
      </FieldError>
    </TextField>
  );
}

export function SubmitButton({ pending, children }: { pending: boolean; children: ReactNode }) {
  return (
    <Button type="submit" isPending={pending} fullWidth className="cta-dark min-h-12 text-[0.9375rem] font-medium">
      {children}
    </Button>
  );
}

/** Shown in place of a sign-in method that has been switched off (feature flag). */
export function PausedNote({ children }: { children: ReactNode }) {
  return <p className="border border-obsidian/12 bg-ivory px-4 py-3 text-center text-sm text-ink-muted">{children}</p>;
}

/** Announced to screen readers when it appears. */
export function FormMessage({ status, title, children }: { status: "danger" | "success"; title: string; children?: ReactNode }) {
  return (
    <div role={status === "danger" ? "alert" : "status"}>
      <Alert status={status} className="rounded-sm">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Title>{title}</Alert.Title>
          {children ? <Alert.Description>{children}</Alert.Description> : null}
        </Alert.Content>
      </Alert>
    </div>
  );
}

export function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-4 text-xs tracking-[0.18em] text-ink-muted uppercase" role="separator">
      <span className="h-px flex-1 bg-obsidian/10" />
      {label}
      <span className="h-px flex-1 bg-obsidian/10" />
    </div>
  );
}

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export type AuthError = { status?: number; code?: string; message?: string };

/**
 * Message for Better Auth client errors, in the page's language. Never reveals
 * whether an account exists. Unknown errors show the server's (English) message
 * on English pages and a general message on Hindi pages.
 */
export function authErrorMessage(error: AuthError | null | undefined, locale: Locale): string {
  const t = authText[locale].errors;
  if (!error) return t.generic;
  if (error.status === 429) return t.tooManyAttempts;
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return t.wrongCredentials;
    case "INVALID_TOKEN":
      return t.invalidLink;
    case "INVALID_EMAIL":
      return t.invalidEmail;
    case "PASSWORD_TOO_SHORT":
      return t.passwordTooShort(PASSWORD_MIN);
    case "PASSWORD_TOO_LONG":
      return t.passwordTooLong(PASSWORD_MAX);
    case "GOOGLE_SIGN_IN_PAUSED":
      return t.googlePaused;
    case "EMAIL_SIGN_IN_PAUSED":
      return t.emailPaused;
    case "SIGN_UPS_PAUSED":
      return t.signUpsPaused;
    default:
      return (locale === "en" && error.message) || t.generic;
  }
}
