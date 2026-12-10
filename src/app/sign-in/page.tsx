import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { SignInForm } from "@/components/auth/SignInForm";
import { connection } from "next/server";
import { isGoogleAuthConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

export default function SignInPage() {
  return (
    <AuthShell eyebrow="Welcome back" title="Sign in" description="Sign in to create and download your jewellery photoshoots.">
      <Suspense fallback={<FormSkeleton />}>
        <SignInFormWithProviders />
      </Suspense>
    </AuthShell>
  );
}

/**
 * Reads the Google keys at request time. Without `connection()` this page is
 * prerendered during the Docker build, where no secrets exist, and the Google
 * button would be permanently baked out of production.
 */
async function SignInFormWithProviders() {
  await connection();
  return <SignInForm googleEnabled={isGoogleAuthConfigured()} />;
}
