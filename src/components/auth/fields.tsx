"use client";

import { Alert, Button, Description, FieldError, Input, Label, TextField } from "@heroui/react";
import type { ComponentProps, ReactNode } from "react";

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

/** Labelled, required text input with native + custom validation messages. */
export function Field({ label, type = "text", maxLength = 254, description, ...props }: FieldProps) {
  return (
    <TextField isRequired type={type} maxLength={maxLength} fullWidth {...props}>
      <Label className="text-sm font-medium text-obsidian">{label}</Label>
      <Input className="mt-1.5 h-12 rounded-sm border border-obsidian/15 bg-ivory/40 px-3.5 text-base shadow-none" />
      {description ? <Description className="mt-1.5 text-sm text-ink-muted">{description}</Description> : null}
      <FieldError className="mt-1.5 text-sm text-danger" />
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

/** Announced to screen readers when it appears. */
/** Shown in place of a sign-in method that has been switched off (feature flag). */
export function PausedNote({ children }: { children: ReactNode }) {
  return <p className="border border-obsidian/12 bg-ivory px-4 py-3 text-center text-sm text-ink-muted">{children}</p>;
}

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

/** Message for Better Auth client errors. Never reveals whether an account exists. */
export function authErrorMessage(error: { status?: number; code?: string; message?: string } | null | undefined): string {
  if (!error) return "Something went wrong. Please try again.";
  if (error.status === 429) return "Too many attempts. Please wait a minute and try again.";
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
      return "That email and password don't match. Check them and try again.";
    case "INVALID_TOKEN":
      return "This link is invalid or has expired. Request a new one.";
    case "PASSWORD_TOO_SHORT":
      return `Use at least ${PASSWORD_MIN} characters.`;
    case "PASSWORD_TOO_LONG":
      return `Use at most ${PASSWORD_MAX} characters.`;
    case "GOOGLE_SIGN_IN_PAUSED":
      return "Google sign-in is paused for a short while. Please use your email and password.";
    case "EMAIL_SIGN_IN_PAUSED":
      return "Email sign-in is paused for a short while. Please continue with Google.";
    case "SIGN_UPS_PAUSED":
      return "New sign-ups are paused for a short while. Please try again later.";
    default:
      return error.message || "Something went wrong. Please try again.";
  }
}
