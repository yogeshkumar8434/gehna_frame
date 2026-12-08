import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { SignInForm } from "@/components/auth/SignInForm";
import { isGoogleAuthConfigured } from "@/lib/env";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
};

export default function SignInPage() {
  return (
    <AuthShell eyebrow="Welcome back" title="Sign in" description="Sign in to create and download your jewellery photoshoots.">
      <Suspense fallback={<FormSkeleton />}>
        <SignInForm googleEnabled={isGoogleAuthConfigured()} />
      </Suspense>
    </AuthShell>
  );
}
