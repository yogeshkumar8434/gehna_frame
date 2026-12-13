"use client";

import { useLocale } from "@/i18n/LocaleProvider";
import { onboardingText } from "@/i18n/messages/onboarding";
import type { BusinessProfile } from "@/lib/profile/validation";
import { LogoUploader } from "./LogoUploader";
import { ShopDetailsForm } from "./ShopDetailsForm";

export { ShopDetailsForm } from "./ShopDetailsForm";
export { LogoUploader } from "./LogoUploader";
export { LogoPreview } from "./LogoPreview";

/**
 * "Shop details & logo" for the account page: the onboarding fields and the
 * logo uploader in one section. Must be rendered inside a <LocaleProvider>
 * (the (app) layout already provides one).
 *
 *   const profile = await getBusinessProfile(user.id);   // src/lib/profile/service.ts
 *   <BusinessProfileForm profile={profile} />
 */
export function BusinessProfileForm({
  profile,
  onSaved,
  headingLevel = 2,
}: {
  profile: BusinessProfile | null;
  onSaved?: (profile: BusinessProfile) => void;
  headingLevel?: 2 | 3;
}) {
  const t = onboardingText[useLocale()];
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <section aria-labelledby="shop-details-heading" className="flex flex-col gap-8">
      <header>
        <Heading id="shop-details-heading" className="font-display text-[1.75rem] leading-tight font-medium text-obsidian">
          {t.account.title}
        </Heading>
        <p className="mt-2 text-sm leading-relaxed text-ink-muted">{t.account.intro}</p>
      </header>
      <div className="max-w-xl">
        <ShopDetailsForm initial={profile} onSaved={onSaved} />
      </div>
      <div className="border-t border-obsidian/10 pt-8">
        <h3 className="mb-5 text-base font-medium text-obsidian">
          {t.logo.title} <span className="text-sm font-normal text-ink-muted">{t.logo.titleOptional}</span>
        </h3>
        <LogoUploader initialHasLogo={!!profile?.hasLogo} initialSize={profile?.logoSize} />
      </div>
    </section>
  );
}
