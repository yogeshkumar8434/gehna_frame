import NextLink from "next/link";
import type { ReactNode } from "react";

/** Shared building blocks for admin pages (server components). */

export const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
export const adminDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
export const adminDateTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
export const inr = (paise: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(paise / 100);

/** Build a URL keeping the current filters and replacing some of them. Empty values are dropped. */
export function hrefWith(path: string, params: Record<string, string | undefined>, changes: Record<string, string | undefined>) {
  const merged = { ...params, ...changes };
  const search = new URLSearchParams(Object.entries(merged).filter((e): e is [string, string] => !!e[1] && !(e[0] === "page" && e[1] === "1")));
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export function PageHeader({ title, total, children }: { title: string; total?: number; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <h1 className="font-display text-3xl text-obsidian">
        {title} {total !== undefined ? <span className="text-lg text-ink-muted">({total.toLocaleString("en-IN")})</span> : null}
      </h1>
      {children}
    </div>
  );
}

const input = "rounded-xs border border-obsidian/20 bg-white px-3 py-2 text-sm text-obsidian";

/** GET search form: text box + optional selects. Keeps other params as hidden fields. */
export function FilterBar({
  q,
  placeholder,
  selects = [],
  hidden = {},
  search = true,
}: {
  search?: boolean;
  q?: string;
  placeholder: string;
  selects?: { name: string; label: string; value?: string; options: [string, string][] }[];
  hidden?: Record<string, string | undefined>;
}) {
  return (
    <form className="flex flex-wrap items-center gap-2" role="search">
      {Object.entries(hidden).map(([name, value]) => (value ? <input key={name} type="hidden" name={name} value={value} /> : null))}
      {search ? (
        <>
          <label className="sr-only" htmlFor="admin-q">
            Search
          </label>
          <input id="admin-q" name="q" defaultValue={q} placeholder={placeholder} maxLength={100} className={`${input} w-64`} />
        </>
      ) : null}
      {selects.map((s) => (
        <span key={s.name}>
          <label className="sr-only" htmlFor={`admin-${s.name}`}>
            {s.label}
          </label>
          <select id={`admin-${s.name}`} name={s.name} defaultValue={s.value ?? ""} className={input}>
            {s.options.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </span>
      ))}
      <button type="submit" className="cta-dark rounded-xs px-4 py-2 text-sm">
        Apply
      </button>
    </form>
  );
}

export function Table({ head, children, empty, colSpan, minWidth = 720 }: { head: ReactNode[]; children: ReactNode[]; empty: string; colSpan?: number; minWidth?: number }) {
  return (
    <div className="mt-5 overflow-x-auto border border-obsidian/10 bg-white">
      <table className="w-full text-left text-sm" style={{ minWidth }}>
        <thead className="border-b border-obsidian/10 bg-cream/50 text-xs text-ink-muted">
          <tr>
            {head.map((h, i) => (
              <th key={i} scope="col" className="px-4 py-3 font-medium whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-obsidian/10">
          {children.length === 0 ? (
            <tr>
              <td colSpan={colSpan ?? head.length} className="px-4 py-8 text-center text-ink-muted">
                {empty}
              </td>
            </tr>
          ) : (
            children
          )}
        </tbody>
      </table>
    </div>
  );
}

export const td = "px-4 py-3 align-top";

export function Pager({ page, pages, total, href }: { page: number; pages: number; total: number; href: (page: number) => string }) {
  if (pages <= 1) return total > 0 ? <p className="mt-3 text-xs text-ink-muted">{total.toLocaleString("en-IN")} total</p> : null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm">
      <span className="flex gap-4">
        {page > 1 ? <NextLink href={href(1)}>« First</NextLink> : null}
        {page > 1 ? <NextLink href={href(page - 1)}>← Previous</NextLink> : null}
      </span>
      <span className="text-ink-muted">
        Page {page} of {pages.toLocaleString("en-IN")} · {total.toLocaleString("en-IN")} total
      </span>
      <span className="flex gap-4">
        {page < pages ? <NextLink href={href(page + 1)}>Next →</NextLink> : null}
        {page < pages ? <NextLink href={href(pages)}>Last »</NextLink> : null}
      </span>
    </nav>
  );
}

const TONES = {
  good: "bg-[#2f5d3a]/10 text-[#2f5d3a]",
  bad: "bg-[#9b2c2c]/10 text-[#9b2c2c]",
  warn: "bg-[#8a5a00]/10 text-[#8a5a00]",
  muted: "bg-obsidian/5 text-ink-muted",
} as const;

export function Badge({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs whitespace-nowrap ${TONES[tone]}`}>{children}</span>;
}

export function statusTone(status: string): keyof typeof TONES {
  if (["paid", "active", "succeeded", "handled", "authenticated", "reviewed"].includes(status)) return "good";
  if (["failed", "halted", "rejected", "expired"].includes(status)) return "bad";
  if (["created", "pending", "processing", "new", "paused"].includes(status)) return "warn";
  return "muted";
}

export function UserLink({ user, id }: { user?: { email: string; name?: string }; id: string }) {
  return (
    <NextLink href={`/admin/users/${id}`} className="font-medium text-obsidian underline-offset-4 hover:underline">
      {user?.email ?? `${id.slice(0, 8)}… (deleted)`}
    </NextLink>
  );
}

export function Mono({ children }: { children: ReactNode }) {
  return <span className="font-mono text-xs break-all text-ink-muted">{children}</span>;
}

export const AUDIT_LABEL: Record<string, string> = {
  block: "Blocked user",
  unblock: "Unblocked user",
  adjust_credits: "Adjusted credits",
  verify_email: "Verified email",
  sign_out: "Signed out everywhere",
  cancel_subscription: "Cancelled plan",
  message_status: "Updated message",
  recover_payments: "Checked missed payments",
  feedback_status: "Updated photo feedback",
};

export function auditDetails(details: Record<string, unknown>): string {
  return Object.entries(details)
    .filter(([k]) => k !== "requestId")
    .map(([k, v]) => `${k}: ${typeof v === "string" || typeof v === "number" ? v : JSON.stringify(v)}`)
    .join(" · ");
}
