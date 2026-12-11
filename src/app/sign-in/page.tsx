import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { SignInForm } from "@/components/auth/SignInForm";
import { connection } from "next/server";
import { authAvailability } from "@/lib/auth/availability";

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
 * Reads the Google keys and sign-in kill switches (PostHog flags) at request time. Without `connection()` this page is
 * prerendered during the Docker build, where no secrets exist, and the Google
 * button would be permanently baked out of production.
 */
async function SignInFormWithProviders() {
  await connection();
  const open = await authAvailability();
  return <SignInForm googleEnabled={open.google} emailEnabled={open.email} signUpsEnabled={open.signUps} />;
}
