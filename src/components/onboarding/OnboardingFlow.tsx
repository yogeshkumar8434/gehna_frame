"use client";

import { Button } from "@heroui/react";
import { ArrowLeft, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { LanguageSwitch } from "@/components/i18n/LanguageSwitch";
import { Wordmark } from "@/components/landing/primitives";
import { useLocale } from "@/i18n/LocaleProvider";
import { onboardingText } from "@/i18n/messages/onboarding";
import type { BusinessProfile } from "@/lib/profile/validation";
import { LogoUploader } from "./LogoUploader";
import { ShopDetailsForm } from "./ShopDetailsForm";

const TOTAL_STEPS = 2;

function Progress({ step }: { step: 1 | 2 }) {
  const t = onboardingText[useLocale()];
  return (
    <div>
      <p className="eyebrow text-champagne-deep">{t.progress(step, TOTAL_STEPS)}</p>
      <ol className="mt-3 grid grid-cols-2 gap-2.5" aria-label={t.progress(step, TOTAL_STEPS)}>
        {t.stepNames.map((name, index) => {
          const n = index + 1;
          const done = n < step;
          const current = n === step;
          return (
            <li key={name} aria-current={current ? "step" : undefined} className="flex flex-col gap-2">
              <span className="relative h-[3px] overflow-hidden rounded-full bg-obsidian/10">
                <span
                  className={`absolute inset-y-0 left-0 rounded-full bg-champagne transition-[width] duration-700 ease-luxe motion-reduce:transition-none ${
                    done || current ? "w-full" : "w-0"
                  }`}
                />
              </span>
              <span className={`flex items-center gap-1.5 text-xs ${current ? "font-medium text-obsidian" : "text-ink-muted"}`}>
                {done ? <Check aria-hidden strokeWidth={2} className="size-3.5 text-champagne-deep" /> : null}
                {name}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/**
 * Two-step shop setup shown after sign-up: (1) shop details, (2) optional logo
 * with a live example. Ends at `next` (a same-site path checked on the server).
 */
export function OnboardingFlow({ profile, next, initialStep = 1 }: { profile: BusinessProfile | null; next: string; initialStep?: 1 | 2 }) {
  const t = onboardingText[useLocale()];
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(initialStep);
  const [saved, setSaved] = useState<BusinessProfile | null>(profile);
  const [uploading, setUploading] = useState(false);
  const [hasLogo, setHasLogo] = useState(!!profile?.hasLogo);
  const [leaving, startLeaving] = useTransition();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  // Move focus to the new step's heading (screen readers announce it; keyboard users start there).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [step]);

  function finish() {
    startLeaving(() => router.replace(next));
  }

  return (
    <div className="relative flex min-h-dvh flex-col bg-ivory">
      {/* Soft champagne light at the top, purely decorative. */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(60%_100%_at_50%_0%,rgb(180_154_105/0.16),transparent)]" />

      <header className="relative mx-auto flex w-full max-w-5xl items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7">
        <Wordmark className="text-[1.35rem] sm:text-[1.5rem]" />
        <LanguageSwitch className="inline-flex min-h-11 items-center gap-1.5 px-2 text-sm text-ink-muted hover:text-obsidian" />
      </header>

      <main id="main" className="relative flex flex-1 justify-center px-4 pt-8 pb-16 sm:px-8 sm:pt-12">
        <div className={`w-full transition-[max-width] duration-500 ease-luxe ${step === 1 ? "max-w-xl" : "max-w-4xl"}`}>
          <Progress step={step} />

          <div key={step} className="gf-step-in mt-7 border border-obsidian/10 bg-white px-5 py-7 shadow-[0_30px_80px_-50px_rgb(23_22_19/0.35)] sm:px-9 sm:py-10">
            <style href="gf-onboarding-step" precedence="default">{`
              @media (prefers-reduced-motion: no-preference) {
                .gf-step-in { animation: gf-step-in 500ms cubic-bezier(0.22, 1, 0.36, 1) both; }
              }
              @keyframes gf-step-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
            `}</style>

            {step === 1 ? (
              <>
                <p className="eyebrow text-ink-muted">{t.eyebrow}</p>
                <h1 ref={headingRef} tabIndex={-1} className="mt-3 font-display text-[2.1rem] leading-[1.08] font-medium outline-none sm:text-[2.6rem]">
                  {t.shop.title}
                </h1>
                <p className="mt-3 leading-relaxed text-ink-muted">{t.shop.intro}</p>
                <div className="mt-8">
                  <ShopDetailsForm
                    initial={saved}
                    submitLabel={t.shop.continue}
                    autoFocus={!saved}
                    onSaved={(p) => {
                      setSaved(p);
                      setStep(2);
                    }}
                  />
                </div>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="-ml-2 inline-flex min-h-11 items-center gap-1.5 px-2 text-sm text-ink-muted hover:text-obsidian"
                >
                  <ArrowLeft aria-hidden strokeWidth={1.5} className="size-4" />
                  {t.logo.back}
                </button>
                <h1 ref={headingRef} tabIndex={-1} className="mt-2 font-display text-[2.1rem] leading-[1.08] font-medium outline-none sm:text-[2.6rem]">
                  {t.logo.title} <span className="text-[0.6em] text-ink-muted">{t.logo.titleOptional}</span>
                </h1>
                <p className="mt-3 max-w-xl leading-relaxed text-ink-muted">{t.logo.intro}</p>
                <div className="mt-8">
                  <LogoUploader initialHasLogo={!!saved?.hasLogo} initialSize={saved?.logoSize} onChange={setHasLogo} onBusyChange={setUploading} />
                </div>
                <div className="mt-10 flex flex-col-reverse gap-3 border-t border-obsidian/10 pt-6 sm:flex-row sm:items-center sm:justify-end">
                  {!hasLogo ? (
                    <Button variant="ghost" onPress={finish} isDisabled={uploading || leaving} className="min-h-12 w-full px-6 text-[0.9375rem] text-ink-muted hover:text-obsidian sm:w-auto">
                      {t.logo.skip}
                    </Button>
                  ) : null}
                  <Button
                    onPress={finish}
                    isDisabled={uploading}
                    isPending={leaving}
                    className="cta-dark min-h-12 w-full px-10 text-[0.9375rem] font-medium sm:w-auto sm:min-w-44"
                  >
                    {t.logo.finish}
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
