"use client";

import { Button } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { useLocale } from "@/i18n/LocaleProvider";
import { authText } from "@/i18n/messages/auth";
import { resetAnalytics, track } from "@/lib/analytics";
import { authErrorMessage, FormMessage, type AuthError } from "./fields";

export function AccountActions() {
  const router = useRouter();
  const [pending, setPending] = useState<"signOut" | "others" | null>(null);
  const locale = useLocale();
  const t = authText[locale].account;
  // Kept as data, not text, so it follows a language switch.
  const [message, setMessage] = useState<{ status: "danger"; error: AuthError } | { status: "success" } | null>(null);

  async function signOut() {
    setPending("signOut");
    const { error } = await authClient.signOut();
    if (error) {
      setPending(null);
      setMessage({ status: "danger", error });
      return;
    }
    track("logged_out", { scope: "this_device" });
    resetAnalytics();
    router.replace("/");
    router.refresh();
  }

  async function signOutOthers() {
    setPending("others");
    setMessage(null);
    const { error } = await authClient.revokeOtherSessions();
    setPending(null);
    if (!error) track("logged_out", { scope: "other_devices" });
    setMessage(error ? { status: "danger", error } : { status: "success" });
  }

  return (
    <div className="flex flex-col gap-4">
      {message ? (
        <FormMessage status={message.status} title={message.status === "danger" ? authErrorMessage(message.error, locale) : t.signedOutOthers} />
      ) : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button isPending={pending === "signOut"} isDisabled={pending !== null} onPress={signOut} className="cta-dark min-h-12 px-6 font-medium">
          {t.signOut}
        </Button>
        <Button
          variant="outline"
          isPending={pending === "others"}
          isDisabled={pending !== null}
          onPress={signOutOthers}
          className="cta-outline-dark min-h-12 px-6 font-medium"
        >
          {t.signOutOthers}
        </Button>
      </div>
    </div>
  );
}
