import { benefits } from "@/content/landing";
import { Container, Reveal, SectionHeading } from "./primitives";

const numerals = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii"];

export function BenefitsSection() {
  return (
    <section
      id="features"
      tabIndex={-1}
      aria-labelledby="benefits-heading"
      className="border-t border-obsidian/10 bg-ivory py-24 outline-none sm:py-32 lg:py-40"
    >
      <Container className="grid gap-14 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <SectionHeading
              id="benefits-heading"
              eyebrow="Why sellers choose it"
              title={
                <>
                  Beautiful photography. <em className="text-champagne-deep">Without the traditional complexity.</em>
                </>
              }
              description="Everything a jewellery photoshoot is meant to deliver — elegant framing, considered light, the piece shown as it is worn — starting from the photo you already have."
            />
          </div>
        </div>

        <Reveal
          stagger={0.08}
          distance={24}
          className="grid border-t border-obsidian/15 sm:grid-cols-2 lg:col-span-7 lg:col-start-6"
        >
          {benefits.map((benefit, i) => (
            <article
              key={benefit.title}
              className={`border-b border-obsidian/15 py-9 sm:py-10 ${
                i % 2 === 0 ? "sm:border-r sm:pr-8 lg:pr-10" : "sm:pl-8 lg:pl-10"
              }`}
            >
              <p aria-hidden className="font-display text-xl text-champagne-deep italic">
                {numerals[i]}.
              </p>
              <h3 className="mt-4 font-display text-[1.65rem] leading-tight font-medium">{benefit.title}</h3>
              <p className="mt-3 text-[0.95rem] leading-relaxed text-ink-muted">{benefit.body}</p>
            </article>
          ))}
        </Reveal>
      </Container>
    </section>
  );
}
