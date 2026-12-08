"use client";

import NextLink from "next/link";
import { Card, Chip } from "@heroui/react";
import { buttonVariants } from "@heroui/styles";
import { Check } from "lucide-react";
import type { Plan } from "@/content/landing";

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/**
 * One pricing plan. Renders honest placeholders when price/credits are `null`,
 * so unconfirmed numbers can never appear on the page.
 */
export function PlanCard({ plan, ctaHref }: { plan: Plan; ctaHref: string }) {
  const featured = !!plan.recommended;
  const priced = plan.priceInr != null;

  return (
    <Card
      aria-labelledby={`plan-${plan.id}`}
      className={`relative flex h-full flex-col gap-0 rounded-none p-8 shadow-none sm:p-10 ${
        featured
          ? "on-dark border border-obsidian bg-obsidian text-ivory lg:-my-6 lg:py-16"
          : "border border-obsidian/12 bg-ivory text-obsidian"
      }`}
    >
      <Card.Header className="flex flex-col items-start gap-0 p-0">
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <Card.Title
            id={`plan-${plan.id}`}
            className={`font-display text-[2rem] leading-none font-medium ${featured ? "text-ivory" : "text-obsidian"}`}
          >
            {plan.name}
          </Card.Title>
          {featured ? (
            <Chip
              size="sm"
              className="rounded-none border border-champagne/60 bg-transparent px-2.5 text-[0.625rem] font-semibold tracking-[0.18em] text-champagne uppercase"
            >
              Recommended
            </Chip>
          ) : null}
        </div>
        <Card.Description className={`mt-4 min-h-12 text-[0.95rem] leading-relaxed ${featured ? "text-taupe" : "text-ink-muted"}`}>
          {plan.audience}
        </Card.Description>
      </Card.Header>

      <Card.Content className="mt-8 flex flex-1 flex-col p-0">
        <div className={`border-y py-6 ${featured ? "border-ivory/15" : "border-obsidian/12"}`}>
          {priced ? (
            <p className="font-display text-[2.75rem] leading-none font-medium">
              {inr.format(plan.priceInr!)}
              <span className={`ml-2 font-sans text-sm ${featured ? "text-taupe" : "text-ink-muted"}`}>/ month</span>
            </p>
          ) : (
            <p className="font-display text-[2rem] leading-tight font-medium italic">Pricing coming soon</p>
          )}
          <p className={`mt-3 text-sm ${featured ? "text-taupe" : "text-ink-muted"}`}>
            {plan.creditsPerMonth != null
              ? `${plan.creditsPerMonth.toLocaleString("en-IN")} image credits per month`
              : "Image credit allowance to be announced"}
          </p>
        </div>

        {plan.features.length > 0 ? (
          <ul className="mt-6 space-y-3 text-[0.95rem]">
            {plan.features.map((feature) => (
              <li key={feature} className="flex gap-3">
                <Check aria-hidden className="mt-0.5 size-4 shrink-0 text-champagne" strokeWidth={1.5} />
                {feature}
              </li>
            ))}
          </ul>
        ) : null}
      </Card.Content>

      <Card.Footer className="mt-8 p-0">
        <NextLink
          href={ctaHref}
          aria-describedby={`plan-${plan.id}`}
          className={`${buttonVariants({ variant: "primary", size: "lg", fullWidth: true })} min-h-12 font-medium ${
            featured ? "cta-light" : "cta-outline-dark"
          }`}
        >
          {priced ? `Choose ${plan.name}` : "Start creating"}
        </NextLink>
      </Card.Footer>
    </Card>
  );
}
