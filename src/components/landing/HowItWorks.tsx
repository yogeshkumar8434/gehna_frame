import { steps } from "@/content/landing";
import { Container, Reveal, SectionHeading } from "./primitives";

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      tabIndex={-1}
      aria-labelledby="how-heading"
      className="bg-ivory py-24 outline-none sm:py-32 lg:py-40"
    >
      <Container>
        <SectionHeading
          id="how-heading"
          eyebrow="How it works"
          title={
            <>
              Your jewellery. <em className="text-champagne-deep">Three simple steps.</em>
            </>
          }
        />

        <Reveal
          stagger={0.16}
          distance={32}
          className="mt-16 grid gap-y-14 sm:mt-20 md:grid-cols-3 md:gap-x-10 lg:gap-x-16"
        >
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <article key={step.number} className="relative border-t border-obsidian/15 pt-8">
                <span aria-hidden className="absolute -top-px left-0 h-px w-16 bg-champagne" />
                <div className="flex items-start justify-between gap-6">
                  <p
                    aria-hidden
                    className="font-display text-[4.5rem] leading-none font-normal text-champagne italic sm:text-[5.5rem]"
                  >
                    {step.number}
                  </p>
                  <span className="mt-2 flex size-12 shrink-0 items-center justify-center rounded-full border border-obsidian/15 text-obsidian">
                    <Icon aria-hidden className="size-5" strokeWidth={1.25} />
                  </span>
                </div>
                <h3 className="mt-8 font-display text-[1.85rem] leading-tight font-medium">
                  <span className="sr-only">Step {step.number}: </span>
                  {step.title}
                </h3>
                <p className="mt-3 max-w-xs text-[0.975rem] leading-relaxed text-ink-muted">{step.body}</p>
              </article>
            );
          })}
        </Reveal>
      </Container>
    </section>
  );
}
