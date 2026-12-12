import assert from "node:assert/strict";
import { test } from "node:test";
import { financialYear, formatInvoiceNumber, invoiceFileName, paymentMethodLabel, splitInclusiveGst } from "./invoice-format";

test("financial year switches on 1 April IST", () => {
  assert.equal(financialYear(new Date("2026-03-31T18:29:00Z")), "2025-26"); // 23:59 IST, 31 Mar
  assert.equal(financialYear(new Date("2026-03-31T18:31:00Z")), "2026-27"); // 00:01 IST, 1 Apr
  assert.equal(financialYear(new Date("2026-12-12T10:00:00Z")), "2026-27");
  assert.equal(financialYear(new Date("2099-06-01T00:00:00Z")), "2099-00");
});

test("invoice numbers and file names", () => {
  assert.equal(formatInvoiceNumber("2026-27", 7), "GF/2026-27/00007");
  assert.equal(invoiceFileName("GF/2026-27/00007"), "GehnaFrame-Invoice-GF-2026-27-00007");
});

test("GST split adds back to the total", () => {
  for (const total of [9900, 49900, 149900, 399900, 799900, 19900, 1]) {
    const { taxablePaise, gstPaise } = splitInclusiveGst(total);
    assert.equal(taxablePaise + gstPaise, total);
  }
  assert.deepEqual(splitInclusiveGst(118000), { taxablePaise: 100000, gstPaise: 18000 });
});

test("payment method labels never include identifiers", () => {
  assert.equal(paymentMethodLabel({ method: "upi" }), "UPI");
  assert.equal(paymentMethodLabel({ method: "card" }), "Card");
  assert.equal(paymentMethodLabel({ method: "netbanking", bank: "HDFC" }), "Net banking · HDFC");
  assert.equal(paymentMethodLabel({ method: "wallet", wallet: "paytm" }), "Wallet · paytm");
  assert.equal(paymentMethodLabel({ method: "netbanking", bank: "<script>alert(1)</script>" }), "Net banking");
  assert.equal(paymentMethodLabel({}), null);
});
