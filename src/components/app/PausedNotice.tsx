import type { ReactNode } from "react";
import { PauseCircle } from "lucide-react";

/** Shown in place of a feature that has been switched off with a PostHog kill switch. */
export function PausedNotice({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div
      role="status"
      className="flex items-start gap-3 border border-champagne/50 bg-cream/70 p-5 text-sm text-obsidian"
    >
      <PauseCircle
        aria-hidden
        className="mt-0.5 size-5 shrink-0 text-champagne-deep"
        strokeWidth={1.5}
      />
      <div>
        <p className="font-medium">{title}</p>
        {children ? (
          <div className="mt-1 text-ink-muted">{children}</div>
        ) : null}
      </div>
    </div>
  );
}
