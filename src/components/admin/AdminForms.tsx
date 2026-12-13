"use client";

import { useActionState, useId, useState } from "react";
import { buttonVariants } from "@heroui/styles";
import { Loader2 } from "lucide-react";
import {
  adjustCreditsAction,
  blockUserAction,
  cancelPlanAction,
  feedbackStatusAction,
  messageStatusAction,
  recoverPaymentsAction,
  signOutEverywhereAction,
  unblockUserAction,
  verifyEmailAction,
  type ActionState,
} from "@/app/admin/actions";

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

type SimpleAction = (prev: ActionState, form: FormData) => Promise<ActionState>;

/** One button that runs an admin action, with an optional "are you sure?" step. */
function ActionButton({
  action,
  fields,
  label,
  confirm,
  tone = "outline",
  help,
}: {
  action: SimpleAction;
  fields: Record<string, string>;
  label: string;
  confirm?: string;
  tone?: "outline" | "dark";
  help?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [asking, setAsking] = useState(false);
  return (
    <form action={formAction} onSubmit={() => setAsking(false)}>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      {confirm && !asking ? (
        <button type="button" onClick={() => setAsking(true)} className={`${buttonVariants({ size: "sm" })} ${tone === "dark" ? "cta-dark" : "cta-outline-dark"}`}>
          {label}
        </button>
      ) : (
        <span className="flex flex-wrap items-center gap-2">
          {confirm ? <span className="text-sm text-ink-muted">{confirm}</span> : null}
          <button type="submit" disabled={pending} className={`${buttonVariants({ size: "sm" })} ${tone === "dark" || confirm ? "cta-dark" : "cta-outline-dark"} gap-2`}>
            {pending ? <Loader2 aria-hidden className="size-3.5 motion-safe:animate-spin" /> : null}
            {confirm ? "Yes, continue" : label}
          </button>
          {confirm ? (
            <button type="button" onClick={() => setAsking(false)} className={`${buttonVariants({ size: "sm" })} cta-outline-dark`}>
              Cancel
            </button>
          ) : null}
        </span>
      )}
      {help ? <p className="mt-1.5 text-xs text-ink-muted">{help}</p> : null}
      <Result state={state} />
    </form>
  );
}

export function VerifyEmailButton({ userId }: { userId: string }) {
  return <ActionButton action={verifyEmailAction} fields={{ userId }} label="Mark email verified" confirm="Mark this email as verified?" />;
}

export function SignOutButton({ userId }: { userId: string }) {
  return (
    <ActionButton
      action={signOutEverywhereAction}
      fields={{ userId }}
      label="Sign out everywhere"
      confirm="End all their sessions?"
      help="They stay active and can sign in again."
    />
  );
}

export function CancelPlanButton({ userId }: { userId: string }) {
  return (
    <ActionButton
      action={cancelPlanAction}
      fields={{ userId }}
      label="Cancel plan"
      confirm="Stop this plan renewing?"
      help="Same as the customer's own Cancel: it ends after the paid month; credits already given stay."
    />
  );
}

export function MessageStatusForm({ messageId, status, note }: { messageId: string; status: "new" | "handled"; note?: string | null }) {
  const [state, action, pending] = useActionState(messageStatusAction, null);
  const noteId = useId();
  const next = status === "handled" ? "new" : "handled";
  return (
    <form action={action} className="mt-3">
      <input type="hidden" name="messageId" value={messageId} />
      <input type="hidden" name="status" value={next} />
      <label htmlFor={noteId} className="text-xs text-ink-muted">
        Internal note (optional, never sent to the customer)
      </label>
      <div className="mt-1 flex flex-wrap gap-2">
        <input id={noteId} name="note" maxLength={500} defaultValue={note ?? ""} placeholder="e.g. Replied by email, refunded 5 credits" className={`${field} mt-0 min-w-56 flex-1`} />
        <button type="submit" disabled={pending} className={`${buttonVariants({ size: "sm" })} ${next === "handled" ? "cta-dark" : "cta-outline-dark"} gap-2`}>
          {pending ? <Loader2 aria-hidden className="size-3.5 motion-safe:animate-spin" /> : null}
          {next === "handled" ? "Mark handled" : "Reopen"}
        </button>
      </div>
      <Result state={state} />
    </form>
  );
}

export function FeedbackStatusButton({ feedbackId, status }: { feedbackId: string; status: "new" | "reviewed" }) {
  return status === "reviewed" ? (
    <ActionButton action={feedbackStatusAction} fields={{ feedbackId, status: "new" }} label="Move back to new" />
  ) : (
    <ActionButton action={feedbackStatusAction} fields={{ feedbackId, status: "reviewed" }} label="Mark reviewed" tone="dark" />
  );
}

export function RecoverPaymentsButton({ userId }: { userId: string }) {
  return (
    <ActionButton
      action={recoverPaymentsAction}
      fields={{ userId }}
      label="Check Razorpay for missed payments"
      help="Use when a customer says they paid but got no credits. Safe to run any time: nothing is added twice."
    />
  );
}
