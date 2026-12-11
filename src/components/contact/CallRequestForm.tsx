"use client";

import { useActionState, useEffect, useRef } from "react";
import { AlertCircle, CheckCircle2, PhoneCall } from "lucide-react";
import { requestCall, type CallRequestState } from "@/app/custom-order/actions";
import { CUSTOM_ORDER_VOLUMES } from "@/lib/contact/schema";
import { track } from "@/lib/analytics";

const field =
  "mt-2 block w-full rounded-none border border-obsidian/20 bg-white px-4 py-3 text-[0.95rem] text-obsidian placeholder:text-ink-muted/70 focus:border-champagne-deep focus:outline-none focus:ring-2 focus:ring-champagne/30";
const label = "text-sm font-medium text-obsidian";

export function CallRequestForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<CallRequestState, FormData>(requestCall, { status: "idle" });
  const volume = useRef<string>(CUSTOM_ORDER_VOLUMES[2]);
  useEffect(() => {
    if (state.status === "sent") track("enquiry_submitted", { form: "custom_order", volume: volume.current });
  }, [state.status]);

  if (state.status === "sent") {
    return (
      <div role="status" className="flex gap-4 border border-[#2f5d3a]/30 bg-[#2f5d3a]/5 p-6 text-[#2f5d3a]">
        <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-medium">Thank you, we&rsquo;ve got your request.</p>
          <p className="mt-1 text-sm">Our team will call you soon to understand your catalogue and share a custom quote.</p>
        </div>
      </div>
    );
  }

  const values = state.status === "invalid" || state.status === "error" ? state.values : {};
  const errors: Record<string, string | undefined> = state.status === "invalid" ? state.errors : {};
  const err = (name: string) =>
    errors[name] ? (
      <p id={`${name}-error`} className="mt-1.5 text-sm text-[#9b2c2c]">
        {errors[name]}
      </p>
    ) : null;
  const a11y = (name: string) => ({ "aria-invalid": !!errors[name], "aria-describedby": errors[name] ? `${name}-error` : undefined });

  return (
    <form action={action} noValidate className="space-y-6">
      {state.status === "error" ? (
        <div role="alert" className="flex gap-3 border border-[#9b2c2c]/30 bg-[#9b2c2c]/5 p-4 text-sm text-[#9b2c2c]">
          <AlertCircle aria-hidden className="size-5 shrink-0" />
          <p>
            {state.message}{" "}
            <a href={`mailto:${email}`} className="font-medium underline">
              {email}
            </a>
          </p>
        </div>
      ) : null}

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className={label}>
            Your name
          </label>
          <input id="name" name="name" autoComplete="name" required defaultValue={values.name} {...a11y("name")} className={field} />
          {err("name")}
        </div>
        <div>
          <label htmlFor="phone" className={label}>
            Phone / WhatsApp number
          </label>
          <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="+91 98765 43210" defaultValue={values.phone} {...a11y("phone")} className={field} />
          {err("phone")}
        </div>
        <div>
          <label htmlFor="email" className={label}>
            Email
          </label>
          <input id="email" name="email" type="email" autoComplete="email" required defaultValue={values.email} {...a11y("email")} className={field} />
          {err("email")}
        </div>
        <div>
          <label htmlFor="business" className={label}>
            Business name <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <input id="business" name="business" autoComplete="organization" maxLength={120} defaultValue={values.business} className={field} />
        </div>
      </div>

      <div>
        <label htmlFor="volume" className={label}>
          How many photos do you need each month?
        </label>
        <select id="volume" name="volume" onChange={(e) => (volume.current = e.target.value)} defaultValue={values.volume || CUSTOM_ORDER_VOLUMES[2]} className={field}>
          {CUSTOM_ORDER_VOLUMES.map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="details" className={label}>
          Anything else? <span className="font-normal text-ink-muted">(optional)</span>
        </label>
        <textarea
          id="details"
          name="details"
          rows={4}
          maxLength={3000}
          placeholder="e.g. jewellery types, styles you like, when you need the photos"
          defaultValue={values.details}
          {...a11y("message")}
          className={field}
        />
        {err("message")}
      </div>

      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="submit"
          disabled={pending}
          className="flex min-h-12 items-center justify-center gap-2 bg-obsidian px-8 text-[0.9375rem] font-medium text-ivory transition-colors hover:bg-obsidian-soft disabled:opacity-60"
        >
          <PhoneCall aria-hidden className="size-4" />
          {pending ? "Sending…" : "Request a call"}
        </button>
        <p className="text-xs leading-relaxed text-ink-muted">
          We use your details only to contact you about your order. See our{" "}
          <a href="/privacy" className="underline underline-offset-2">
            privacy policy
          </a>
          .
        </p>
      </div>
    </form>
  );
}
