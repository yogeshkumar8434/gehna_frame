"use client";

import { Accordion } from "@heroui/react";
import { Plus } from "lucide-react";
import type { Faq } from "@/content/landing";

/** HeroUI v3 Accordion (React Aria Disclosure: full keyboard and screen-reader support). */
export function FaqAccordion({ items }: { items: readonly Faq[] }) {
  return (
    <Accordion className="w-full border-y border-obsidian/15 [&_.accordion__body-inner]:px-0 [&_.accordion__body-inner]:pb-8">
      {items.map((item) => (
        <Accordion.Item key={item.question}>
          <Accordion.Heading>
            <Accordion.Trigger className="min-h-16 gap-6 px-0 py-6 text-left font-display text-[1.4rem] leading-snug font-medium text-obsidian hover:bg-transparent sm:text-[1.6rem]">
              {item.question}
              <Accordion.Indicator className="flex size-9 items-center justify-center rounded-full border border-obsidian/15 text-obsidian duration-500 data-[expanded=true]:rotate-45">
                <Plus aria-hidden className="size-4" strokeWidth={1.5} />
              </Accordion.Indicator>
            </Accordion.Trigger>
          </Accordion.Heading>
          <Accordion.Panel>
            <Accordion.Body className="max-w-2xl text-[0.975rem] leading-relaxed text-ink-muted">
              {item.answer}
            </Accordion.Body>
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion>
  );
}
