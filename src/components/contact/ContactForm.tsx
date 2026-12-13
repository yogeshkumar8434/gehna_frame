"use client";

import { useActionState, useEffect, useRef } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { sendContactMessage, type ContactFormState } from "@/app/contact/actions";
import { CONTACT_TOPICS } from "@/lib/contact/schema";
import { localizedHref } from "@/i18n/config";
import { useLocale } from "@/i18n/LocaleProvider";
import { contactText } from "@/i18n/messages/contact";
import { track } from "@/lib/analytics";

const field =
  "mt-2 block w-full rounded-none border border-obsidian/20 bg-white px-4 py-3 text-[0.95rem] text-obsidian placeholder:text-ink-muted/70 focus:border-champagne-deep focus:outline-none focus:ring-2 focus:ring-champagne/30";
const label = "text-sm font-medium text-obsidian";

export function ContactForm({ email }: { email: string }) {
  const locale = useLocale();
  const t = contactText[locale].form;
  const local = contactText[locale].errors;
  const [state, action, pending] = useActionState<ContactFormState, FormData>(sendContactMessage, { status: "idle" });
  const topic = useRef<string>(CONTACT_TOPICS[0]);
  useEffect(() => {
    if (state.status === "sent") track("enquiry_submitted", { form: "contact", topic: topic.current });
  }, [state.status]);

  if (state.status === "sent") {
    return (
      <div role="status" className="flex gap-4 border border-[#2f5d3a]/30 bg-[#2f5d3a]/5 p-6 text-[#2f5d3a]">
        <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-medium">{t.sentTitle}</p>
          <p className="mt-1 text-sm">{t.sentBody}</p>
        </div>
      </div>
    );
  }

  const values = state.status === "invalid" || state.status === "error" ? state.values : {};
  const errors = state.status === "invalid" ? state.errors : {};
  /** The server's message, or the Hindi one on Hindi pages. */
  const fieldError = (name: keyof typeof errors) => {
    if (!errors[name] || !local) return errors[name];
    if (name === "message") return (values.message ?? "").trim().length < 10 ? local.messageShort : local.messageLong;
    return local[name];
  };
  const err = (name: keyof typeof errors) =>
    errors[name] ? (
      <p id={`${name}-error`} className="mt-1.5 text-sm text-[#9b2c2c]">
        {fieldError(name)}
      </p>
    ) : null;
  const formError =
    state.status !== "error" ? "" : !local ? state.message : state.code === "paused" ? local.paused : state.code === "rate_limited" ? local.rateLimited : local.failed;

  return (
    <form action={action} noValidate className="space-y-6">
      {state.status === "error" ? (
        <div role="alert" className="flex gap-3 border border-[#9b2c2c]/30 bg-[#9b2c2c]/5 p-4 text-sm text-[#9b2c2c]">
          <AlertCircle aria-hidden className="size-5 shrink-0" />
          <p>
            {formError}{" "}
            <a href={`mailto:${email}`} className="font-medium underline">
              {email}
            </a>
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className={label}>
            {t.name}
          </label>
          <input id="name" name="name" autoComplete="name" required defaultValue={values.name} aria-invalid={!!errors.name} aria-describedby={errors.name ? "name-error" : undefined} className={field} />
          {err("name")}
        </div>
        <div>
          <label htmlFor="email" className={label}>
            {t.email}
          </label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={values.email} aria-invalid={!!errors.email} aria-describedby={errors.email ? "email-error" : undefined} className={field} />
          {err("email")}
        </div>
      </div>

      <div>
        <label htmlFor="topic" className={label}>
          {t.topic}
        </label>
        <select id="topic" name="topic" onChange={(e) => (topic.current = e.target.value)} required defaultValue={values.topic || CONTACT_TOPICS[0]} aria-invalid={!!errors.topic} className={field}>
          {CONTACT_TOPICS.map((topic) => (
            <option key={topic} value={topic}>
              {t.topics[topic]}
            </option>
          ))}
        </select>
        {err("topic")}
      </div>

      <div>
        <label htmlFor="message" className={label}>
          {t.message}
        </label>
        <textarea id="message" name="message" rows={6} required maxLength={4000} defaultValue={values.message} aria-invalid={!!errors.message} aria-describedby={errors.message ? "message-error" : undefined} className={field} />
        {err("message")}
      </div>

      {/* Honeypot for bots — hidden from people and assistive technology. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={pending}
          className="min-h-12 bg-obsidian px-8 text-[0.9375rem] font-medium text-ivory transition-colors hover:bg-obsidian-soft disabled:opacity-60"
        >
          {pending ? t.sending : t.send}
        </button>
        <p className="text-xs leading-relaxed text-ink-muted">
          {t.privacyBefore}
          <a href={localizedHref("/privacy", locale)} className="underline underline-offset-2">
            {t.privacyLink}
          </a>
          {t.privacyAfter}
        </p>
      </div>
    </form>
  );
}
