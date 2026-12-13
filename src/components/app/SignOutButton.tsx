"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Loader2, LogOut } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { useLocale } from "@/i18n/LocaleProvider";
import { appText } from "@/i18n/messages/app";
import { resetAnalytics, track } from "@/lib/analytics";

/** Sign-out link with a confirmation dialog. */
export function SignOutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const t = appText[useLocale()].shell.signOut;
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    const { error } = await authClient.signOut();
    if (error) {
      setPending(false);
      setFailed(true);
      return;
    }
    track("logged_out", { scope: "this_device" });
    resetAnalytics();
    router.replace("/");
    router.refresh();
  }

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()} className={className}>
        <LogOut aria-hidden className="size-4" strokeWidth={1.5} />
        {t.button}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="sign-out-title"
        className="m-auto w-[min(26rem,calc(100vw-2rem))] border border-obsidian/10 bg-white p-7 text-obsidian shadow-2xl backdrop:bg-obsidian/40"
        onClick={(event) => {
          if (event.target === dialog.current && !pending) dialog.current.close();
        }}
      >
        <h2 id="sign-out-title" className="font-display text-3xl">
          {t.title}
        </h2>
        <p className="mt-3 text-ink-muted">{t.body}</p>
        {failed ? (
          <p role="alert" className="mt-3 text-sm text-[#9b2c2c]">
            {t.failed}
          </p>
        ) : null}
        <div className="mt-7 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            disabled={pending}
            className="cta-outline-dark min-h-12 border border-obsidian/25 text-sm font-medium tracking-[0.1em] uppercase"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={signOut}
            disabled={pending}
            className="cta-dark flex min-h-12 items-center justify-center gap-2 bg-obsidian text-sm font-medium tracking-[0.1em] text-ivory uppercase"
          >
            {pending ? <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" /> : null}
            {t.button}
          </button>
        </div>
      </dialog>
    </>
  );
}
