import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { SignUpForm } from "@/components/auth/SignUpForm";
import { connection } from "next/server";
import { isGoogleAuthConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Create an account",
  robots: { index: false },
};

export default function SignUpPage() {
  return (
    <AuthShell
      eyebrow="Get started"
      title="Create your account"
      description="Your account keeps your photoshoots in one place."
    >
      <Suspense fallback={<FormSkeleton rows={4} />}>
        <SignUpFormWithProviders />
      </Suspense>
    </AuthShell>
  );
}

/**
 * Reads the Google keys at request time. Without `connection()` this page is
 * prerendered during the Docker build, where no secrets exist, and the Google
 * button would be permanently baked out of production.
 */
async function SignUpFormWithProviders() {
  await connection();
  return <SignUpForm googleEnabled={isGoogleAuthConfigured()} />;
}
