/**
 * Pure invoice helpers (numbering, tax split, labels), shared by the server
 * and tested in invoices.test.ts.
 */

const IST_OFFSET_MS = 5.5 * 3600_000;

/** Indian financial year (April to March, in IST) of a date, e.g. "2026-27". */
export function financialYear(date: Date): string {
  const ist = new Date(date.getTime() + IST_OFFSET_MS);
  const year = ist.getUTCFullYear();
  const start = ist.getUTCMonth() >= 3 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

export function formatInvoiceNumber(fy: string, sequence: number): string {
  return `GF/${fy}/${String(sequence).padStart(5, "0")}`;
}

/** File-name-safe version of an invoice number: GF-2026-27-00001. */
export function invoiceFileName(number: string): string {
  return `GehnaFrame-Invoice-${number.replace(/\//g, "-")}`;
}

export const GST_RATE = 0.18;

/**
 * Split a GST-inclusive total into taxable value and GST (in paise).
 * Only used when the seller has a GSTIN configured.
 */
export function splitInclusiveGst(totalPaise: number, rate = GST_RATE): { taxablePaise: number; gstPaise: number } {
  const taxablePaise = Math.round(totalPaise / (1 + rate));
  return { taxablePaise, gstPaise: totalPaise - taxablePaise };
}

const METHOD_LABELS: Record<string, string> = {
  upi: "UPI",
  card: "Card",
  netbanking: "Net banking",
  wallet: "Wallet",
  emi: "EMI",
  cardless_emi: "Cardless EMI",
  paylater: "Pay later",
  bank_transfer: "Bank transfer",
};

/** "UPI", "Card", "Net banking · HDFC", "Wallet · paytm". Never card numbers or UPI ids. */
export function paymentMethodLabel(payment: { method?: string | null; bank?: string | null; wallet?: string | null }): string | null {
  if (!payment.method) return null;
  const base = METHOD_LABELS[payment.method] ?? payment.method.replace(/_/g, " ");
  const detail = payment.method === "netbanking" ? payment.bank : payment.method === "wallet" ? payment.wallet : null;
  return detail && /^[A-Za-z0-9 _-]{1,30}$/.test(detail) ? `${base} · ${detail}` : base;
}

export function formatInr(paise: number): string {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(paise / 100);
}
