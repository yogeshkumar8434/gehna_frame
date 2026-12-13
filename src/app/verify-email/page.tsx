import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/AuthShell";
import { FormSkeleton } from "@/components/auth/FormSkeleton";
import { VerifyEmailStatus } from "@/components/auth/VerifyEmailStatus";

export const metadata: Metadata = {
  title: "Verify your email",
  robots: { index: false },
};

export default function VerifyEmailPage() {
  return (
    <AuthShell page="verifyEmail">
      <Suspense fallback={<FormSkeleton rows={0} />}>
        <VerifyEmailStatus />
      </Suspense>
    </AuthShell>
  );
}
