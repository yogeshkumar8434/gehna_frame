"use client";

import { useActionState, useId, useState } from "react";
import { buttonVariants } from "@heroui/styles";
import { Loader2 } from "lucide-react";
import { adjustCreditsAction, blockUserAction, unblockUserAction, type ActionState } from "@/app/admin/actions";

function Result({ state }: { state: ActionState }) {
  if (!state) return null;
  return (
    <p role={state.ok ? "status" : "alert"} className={`mt-2 text-sm ${state.ok ? "text-[#2f5d3a]" : "text-[#9b2c2c]"}`}>
      {state.message}
    </p>
  );
}

const field = "mt-1 w-full rounded-xs border border-obsidian/20 bg-white px-3 py-2 text-sm text-obsidian focus-visible:border-obsidian";

export function BlockForm({ userId, blocked, banReason }: { userId: string; blocked: boolean; banReason?: string | null }) {
  const [blockState, block, blocking] = useActionState(blockUserAction, null);
  const [unblockState, unblock, unblocking] = useActionState(unblockUserAction, null);
  const reasonId = useId();

  if (blocked) {
    return (
      <form action={unblock}>
        <input type="hidden" name="userId" value={userId} />
        <p className="text-sm text-[#9b2c2c]">Blocked{banReason ? `: ${banReason}` : ""}</p>
        <button type="submit" disabled={unblocking} className={`${buttonVariants({ size: "sm" })} cta-outline-dark mt-3 gap-2`}>
          {unblocking ? <Loader2 aria-hidden className="size-3.5 motion-safe:animate-spin" /> : null}
          Unblock user
        </button>
        <Result state={unblockState} />
      </form>
    );
  }

  return (
    <form action={block}>
      <input type="hidden" name="userId" value={userId} />
      <label htmlFor={reasonId} className="text-sm text-ink-muted">
        Reason (shown in the audit log)
      </label>
      <input id={reasonId} name="reason" maxLength={300} placeholder="e.g. Payment abuse" className={field} />
      <button type="submit" disabled={blocking} className={`${buttonVariants({ size: "sm" })} cta-dark mt-3 gap-2`}>
        {blocking ? <Loader2 aria-hidden className="size-3.5 motion-safe:animate-spin" /> : null}
        Block user
      </button>
      <p className="mt-2 text-xs text-ink-muted">They are signed out immediately and can&apos;t sign in until unblocked.</p>
      <Result state={blockState} />
    </form>
  );
}

export function CreditsForm({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(adjustCreditsAction, null);
  // New id per successful submit, so a double click can't apply twice.
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const amountId = useId();
  const noteId = useId();

  return (
    <form
      action={async (form) => {
        await action(form);
        setRequestId(crypto.randomUUID());
      }}
    >
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="requestId" value={requestId} />
      <div className="flex flex-wrap items-end gap-3">
        <fieldset className="flex gap-3 text-sm">
          <legend className="sr-only">Add or remove</legend>
          <label className="flex items-center gap-1.5">
            <input type="radio" name="direction" value="add" defaultChecked /> Add
          </label>
          <label className="flex items-center gap-1.5">
            <input type="radio" name="direction" value="remove" /> Remove
          </label>
        </fieldset>
        <div className="w-28">
          <label htmlFor={amountId} className="text-sm text-ink-muted">
            Credits
          </label>
          <input id={amountId} name="amount" type="number" min={1} max={100000} step={1} required className={field} />
        </div>
        <div className="min-w-48 flex-1">
          <label htmlFor={noteId} className="text-sm text-ink-muted">
            Note
          </label>
          <input id={noteId} name="note" maxLength={200} placeholder="e.g. Goodwill for failed shoot" className={field} />
        </div>
        <button type="submit" disabled={pending} className={`${buttonVariants({ size: "md" })} cta-dark gap-2`}>
          {pending ? <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" /> : null}
          Apply
        </button>
      </div>
      <Result state={state} />
    </form>
  );
}
