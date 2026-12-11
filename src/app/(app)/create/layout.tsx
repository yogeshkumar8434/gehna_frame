import type { Metadata } from "next";
import NextLink from "next/link";
import { Suspense, type ReactNode } from "react";
import { PausedNotice } from "@/components/app/PausedNotice";
import { requireSession } from "@/lib/auth/session";
import { getServerFlag } from "@/lib/posthog/flags-server";

export const metadata: Metadata = {
  title: "Create a photo",
  description:
    "Upload a jewellery photo and generate a photorealistic, jewellery-focused model image.",
  robots: { index: false },
};

export default function CreateLayout({ children }: LayoutProps<"/create">) {
  return (
    <Suspense fallback={null}>
      <GenerationGate>{children}</GenerationGate>
    </Suspense>
  );
}

/**
 * While the "pause-generation" kill switch is on, the studio is replaced by a
 * notice (the generate API refuses requests too, so this is only the UI side).
 * Same per-user evaluation as /api/generate.
 */
async function GenerationGate({ children }: { children: ReactNode }) {
  const { user } = await requireSession("/create");
  if (!(await getServerFlag("pause-generation", user.id))) return children;
  return (
    <main id="main" className="px-5 pt-8 pb-20 sm:px-8 sm:pt-12 lg:px-12">
      <div className="mx-auto w-full max-w-2xl">
        <PausedNotice title="Photo creation is paused for a short while.">
          <p>
            Your photos and credits are safe. Please check back soon.{" "}
            <NextLink
              href="/photos"
              className="text-obsidian underline decoration-champagne underline-offset-4"
            >
              View my photos
            </NextLink>
          </p>
        </PausedNotice>
      </div>
    </main>
  );
}
