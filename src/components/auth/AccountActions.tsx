"use client";

import { Button } from "@heroui/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";
import { resetAnalytics, track } from "@/lib/analytics";
import { authErrorMessage, FormMessage } from "./fields";

export function AccountActions() {
  const router = useRouter();
  const [pending, setPending] = useState<"signOut" | "others" | null>(null);
  const [message, setMessage] = useState<{ status: "danger" | "success"; title: string } | null>(null);

  async function signOut() {
    setPending("signOut");
    const { error } = await authClient.signOut();
    if (error) {
      setPending(null);
      setMessage({ status: "danger", title: authErrorMessage(error) });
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
    setMessage(
      error
        ? { status: "danger", title: authErrorMessage(error) }
        : { status: "success", title: "Signed out of all other devices." },
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {message ? <FormMessage status={message.status} title={message.title} /> : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button isPending={pending === "signOut"} isDisabled={pending !== null} onPress={signOut} className="cta-dark min-h-12 px-6 font-medium">
          Sign out
        </Button>
        <Button
          variant="outline"
          isPending={pending === "others"}
          isDisabled={pending !== null}
          onPress={signOutOthers}
          className="cta-outline-dark min-h-12 px-6 font-medium"
        >
          Sign out of other devices
        </Button>
      </div>
    </div>
  );
}
