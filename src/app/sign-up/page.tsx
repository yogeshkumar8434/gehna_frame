import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { SignUpForm } from "@/components/auth/SignUpForm";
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
        <SignUpForm googleEnabled={isGoogleAuthConfigured()} />
      </Suspense>
    </AuthShell>
  );
}
