"use client";

import { Button, Description, FieldError, Form, Input, InputGroup, Label, TextArea, TextField } from "@heroui/react";
import { ChevronDown } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { useLocale } from "@/i18n/LocaleProvider";
import { onboardingText, type OnboardingText } from "@/i18n/messages/onboarding";
import { INDIAN_STATES } from "@/lib/profile/states";
import {
  ADDRESS_MAX,
  CITY_MAX,
  mobileWithoutCountryCode,
  parseBusinessDetails,
  SHOP_NAME_MAX,
  type BusinessProfile,
  type ProfileErrorCode,
  type ProfileField,
  type ProfileFieldErrors,
} from "@/lib/profile/validation";
import { saveShopDetails, type ShopDetailsValues } from "./profile-client";

const FIELD_ORDER: ProfileField[] = ["shopName", "mobile", "state", "city", "address", "pincode"];

const inputClass = "h-12 rounded-sm border border-obsidian/15 bg-ivory/40 px-3.5 text-base shadow-none";
const labelClass = "text-sm font-medium text-obsidian";

/** The message for a field error code, in the page's language. */
export function fieldErrorText(t: OnboardingText, field: ProfileField, code: ProfileErrorCode): string {
  const messages = t.errors[field] as Partial<Record<ProfileErrorCode, string>>;
  return messages[code] ?? t.errors.generic;
}

/** Message for an API error code (network, auth, rate limit, ...). */
export function apiErrorText(t: OnboardingText, code: string): string {
  if (code === "network") return t.errors.network;
  if (code === "unauthorized") return t.errors.signIn;
  if (code === "rate_limited") return t.errors.rateLimited;
  const logo = t.errors.logo as Partial<Record<string, string>>;
  return logo[code] ?? t.errors.generic;
}

/** Keep only the 10 national digits of whatever was typed or pasted ("+91 98765-43210" -> "9876543210"). */
function cleanMobileInput(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length > 10 && digits.startsWith("0")) digits = digits.slice(1);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

function initialValues(profile: Partial<BusinessProfile> | null | undefined): ShopDetailsValues {
  return {
    shopName: profile?.shopName ?? "",
    mobile: profile?.mobile ? mobileWithoutCountryCode(profile.mobile) : "",
    state: profile?.state ?? "",
    city: profile?.city ?? "",
    address: profile?.address ?? "",
    pincode: profile?.pincode ?? "",
  };
}

function Optional({ t }: { t: OnboardingText }) {
  return <span className="ml-1.5 text-xs font-normal text-ink-muted">({t.shop.optional})</span>;
}

/**
 * Step 1 of onboarding and the details half of "Shop details & logo":
 * shop name, mobile (+91), state (required); city, address, PIN code (optional).
 * Validates inline with the same rules as the API, then saves with PUT /api/profile.
 */
export function ShopDetailsForm({
  initial,
  submitLabel,
  onSaved,
  autoFocus = false,
}: {
  initial?: Partial<BusinessProfile> | null;
  submitLabel?: string;
  onSaved?: (profile: BusinessProfile) => void;
  autoFocus?: boolean;
}) {
  const locale = useLocale();
  const t = onboardingText[locale];
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<ShopDetailsValues>(() => initialValues(initial));
  const [touched, setTouched] = useState<Partial<Record<ProfileField, boolean>>>({});
  const [serverErrors, setServerErrors] = useState<ProfileFieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedNote, setSavedNote] = useState(false);

  const parsed = parseBusinessDetails(values);
  const clientErrors: ProfileFieldErrors = parsed.ok ? {} : parsed.errors;

  function errorFor(field: ProfileField): string | null {
    const code = serverErrors[field] ?? ((submitted || touched[field]) && clientErrors[field]);
    return code ? fieldErrorText(t, field, code) : null;
  }

  function set(field: keyof ShopDetailsValues, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
    setSavedNote(false);
    if (serverErrors[field]) {
      setServerErrors((errors) => {
        const rest = { ...errors };
        delete rest[field];
        return rest;
      });
    }
  }

  // Errors appear after the first real attempt at a field (not when focus merely passes through an empty one), or on submit.
  const blur = (field: ProfileField) => () => {
    if (!(values as Record<string, string>)[field]) return;
    setTouched((v) => (v[field] ? v : { ...v, [field]: true }));
  };

  function focusFirstError(errors: ProfileFieldErrors) {
    const first = FIELD_ORDER.find((f) => errors[f]);
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    setFormError(null);
    if (!parsed.ok) {
      focusFirstError(parsed.errors);
      return;
    }
    setPending(true);
    const result = await saveShopDetails(values);
    setPending(false);
    if (!result.ok) {
      if (result.fieldErrors && Object.keys(result.fieldErrors).length > 0) {
        setServerErrors(result.fieldErrors);
        focusFirstError(result.fieldErrors);
      } else {
        setFormError(apiErrorText(t, result.code));
      }
      return;
    }
    setSavedNote(true);
    onSaved?.(result.profile);
  }

  const stateError = errorFor("state");
  const stateHelpId = `${id}-state-error`;

  return (
    <Form ref={formRef} onSubmit={onSubmit} validationBehavior="aria" className="flex flex-col gap-5">
      <TextField
        name="shopName"
        isRequired
        fullWidth
        value={values.shopName}
        onChange={(v) => set("shopName", v)}
        onBlur={blur("shopName")}
        isInvalid={!!errorFor("shopName")}
        maxLength={SHOP_NAME_MAX + 10}
        autoComplete="organization"
        autoFocus={autoFocus}
      >
        <Label className={labelClass}>{t.shop.shopName}</Label>
        <Input className={`mt-1.5 ${inputClass}`} placeholder={t.shop.shopNamePlaceholder} />
        {errorFor("shopName") ? (
          <FieldError className="mt-1.5 text-sm text-danger">{errorFor("shopName")}</FieldError>
        ) : (
          <Description className="mt-1.5 text-sm text-ink-muted">{t.shop.shopNameHint}</Description>
        )}
      </TextField>

      <TextField
        name="mobile"
        isRequired
        fullWidth
        type="tel"
        value={values.mobile}
        onChange={(v) => set("mobile", cleanMobileInput(v))}
        onBlur={blur("mobile")}
        isInvalid={!!errorFor("mobile")}
        autoComplete="tel-national"
        inputMode="numeric"
      >
        <Label className={labelClass}>{t.shop.mobile}</Label>
        <InputGroup className="mt-1.5 h-12 rounded-sm border border-obsidian/15 bg-ivory/40 shadow-none">
          <InputGroup.Prefix className="border-r border-obsidian/10 pr-3 pl-3.5 text-base font-medium text-obsidian" aria-hidden>
            +91
          </InputGroup.Prefix>
          <InputGroup.Input className="px-3 text-base tracking-wide" placeholder="98765 43210" maxLength={14} />
        </InputGroup>
        {errorFor("mobile") ? (
          <FieldError className="mt-1.5 text-sm text-danger">{errorFor("mobile")}</FieldError>
        ) : (
          <Description className="mt-1.5 text-sm text-ink-muted">{t.shop.mobileHint}</Description>
        )}
      </TextField>

      <div className="flex flex-col">
        <label htmlFor={`${id}-state`} className={labelClass}>
          {t.shop.state}
          <span aria-hidden className="text-danger"> *</span>
        </label>
        <div className="relative mt-1.5">
          <select
            id={`${id}-state`}
            name="state"
            required
            value={values.state}
            onChange={(e) => {
              set("state", e.target.value);
              setTouched((v) => ({ ...v, state: true }));
            }}
            onBlur={blur("state")}
            aria-invalid={stateError ? true : undefined}
            aria-describedby={stateError ? stateHelpId : undefined}
            autoComplete="address-level1"
            className={`h-12 w-full appearance-none rounded-sm border bg-ivory/40 pr-10 pl-3.5 text-base shadow-none outline-none focus-visible:border-champagne-deep ${
              values.state ? "text-obsidian" : "text-ink-muted"
            } ${stateError ? "border-danger" : "border-obsidian/15"}`}
          >
            <option value="" disabled>
              {t.shop.statePlaceholder}
            </option>
            <optgroup label={t.shop.statesGroup}>
              {INDIAN_STATES.filter((s) => s.kind === "state").map((s) => (
                <option key={s.code} value={s.code} className="text-obsidian">
                  {s[locale]}
                </option>
              ))}
            </optgroup>
            <optgroup label={t.shop.utsGroup}>
              {INDIAN_STATES.filter((s) => s.kind === "ut").map((s) => (
                <option key={s.code} value={s.code} className="text-obsidian">
                  {s[locale]}
                </option>
              ))}
            </optgroup>
          </select>
          <ChevronDown aria-hidden strokeWidth={1.5} className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-ink-muted" />
        </div>
        {stateError ? (
          <p id={stateHelpId} className="mt-1.5 text-sm text-danger">
            {stateError}
          </p>
        ) : null}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_8.5rem] gap-3 sm:gap-4">
        <TextField
          name="city"
          fullWidth
          value={values.city}
          onChange={(v) => set("city", v)}
          onBlur={blur("city")}
          isInvalid={!!errorFor("city")}
          maxLength={CITY_MAX}
          autoComplete="address-level2"
        >
          <Label className={labelClass}>
            {t.shop.city}
            <Optional t={t} />
          </Label>
          <Input className={`mt-1.5 ${inputClass}`} />
          {errorFor("city") ? <FieldError className="mt-1.5 text-sm text-danger">{errorFor("city")}</FieldError> : null}
        </TextField>
        <TextField
          name="pincode"
          fullWidth
          value={values.pincode}
          onChange={(v) => set("pincode", v.replace(/\D/g, "").slice(0, 6))}
          onBlur={blur("pincode")}
          isInvalid={!!errorFor("pincode")}
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
        >
          <Label className={`${labelClass} whitespace-nowrap`}>
            {t.shop.pincode}
            <Optional t={t} />
          </Label>
          <Input className={`mt-1.5 ${inputClass} tracking-wide`} placeholder="302001" />
        </TextField>
      </div>
      {errorFor("pincode") ? (
        <p role="alert" className="-mt-3 text-sm text-danger">
          {errorFor("pincode")}
        </p>
      ) : null}

      <TextField
        name="address"
        fullWidth
        value={values.address}
        onChange={(v) => set("address", v)}
        onBlur={blur("address")}
        isInvalid={!!errorFor("address")}
        maxLength={ADDRESS_MAX}
        autoComplete="street-address"
      >
        <Label className={labelClass}>
          {t.shop.address}
          <Optional t={t} />
        </Label>
        <TextArea
          rows={2}
          className="mt-1.5 min-h-20 rounded-sm border border-obsidian/15 bg-ivory/40 px-3.5 py-3 text-base shadow-none"
          placeholder={t.shop.addressPlaceholder}
        />
        <div className="mt-1.5 flex items-start justify-between gap-3">
          {errorFor("address") ? <FieldError className="text-sm text-danger">{errorFor("address")}</FieldError> : <span />}
          <span aria-hidden className="text-xs text-ink-muted tabular-nums">
            {values.address.length}/{ADDRESS_MAX}
          </span>
        </div>
      </TextField>

      <div aria-live="polite" className="min-h-0">
        {formError ? (
          <p role="alert" className="border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
            {formError}
          </p>
        ) : savedNote ? (
          <p className="text-sm text-champagne-deep">{t.shop.saved}</p>
        ) : null}
      </div>

      <Button type="submit" isPending={pending} fullWidth className="cta-dark min-h-12 text-[0.9375rem] font-medium">
        {submitLabel ?? t.shop.save}
      </Button>
    </Form>
  );
}
