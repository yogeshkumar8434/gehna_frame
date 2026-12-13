"use client";

/** Browser side of Razorpay Standard Checkout. Only the public key id ever reaches the browser. */

const SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

type RazorpayHandlerResponse = {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_subscription_id?: string;
  razorpay_signature: string;
};

type RazorpayInstance = { open(): void; on(event: "payment.failed", cb: (response: { error?: { description?: string } }) => void): void };
type RazorpayConstructor = new (options: Record<string, unknown>) => RazorpayInstance;

declare global {
  interface Window {
    Razorpay?: RazorpayConstructor;
  }
}

let loading: Promise<RazorpayConstructor> | null = null;

export function loadRazorpay(): Promise<RazorpayConstructor> {
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  loading ??= new Promise<RazorpayConstructor>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error("Payment window failed to load.")));
    script.onerror = () => {
      loading = null;
      script.remove();
      reject(new Error("Couldn't reach the payment service. Check your connection and try again."));
    };
    document.head.appendChild(script);
  });
  return loading;
}

export type CheckoutSession = {
  keyId: string;
  name: string;
  description: string;
  prefill: { email: string; name?: string; contact?: string };
} & ({ kind: "topup"; orderId: string; amountPaise: number; currency: "INR" } | { kind: "subscription"; subscriptionId: string });

export type CheckoutOutcome =
  | { status: "paid"; response: RazorpayHandlerResponse }
  | { status: "dismissed" }
  | { status: "failed"; message: string };

/**
 * Open Razorpay Checkout and resolve when the user pays or closes it.
 *
 * A failed attempt does NOT end the checkout: Razorpay keeps its window open
 * so the customer can retry with another method, and a later success must
 * still be confirmed. The failure only becomes the outcome if they then close
 * the window without paying.
 */
export async function openCheckout(session: CheckoutSession): Promise<CheckoutOutcome> {
  const Razorpay = await loadRazorpay();
  return new Promise<CheckoutOutcome>((resolve) => {
    let settled = false;
    const done = (outcome: CheckoutOutcome) => {
      if (!settled) {
        settled = true;
        resolve(outcome);
      }
    };
    const instance = new Razorpay({
      key: session.keyId,
      name: session.name,
      description: session.description,
      prefill: session.prefill,
      theme: { color: "#171613" },
      ...(session.kind === "topup"
        ? { order_id: session.orderId, amount: session.amountPaise, currency: session.currency }
        : { subscription_id: session.subscriptionId }),
      handler: (response: RazorpayHandlerResponse) => done({ status: "paid", response }),
      modal: {
        ondismiss: () => done(lastFailure ? { status: "failed", message: lastFailure } : { status: "dismissed" }),
        confirm_close: true,
      },
    });
    let lastFailure: string | null = null;
    instance.on("payment.failed", (response) => {
      lastFailure = response.error?.description || "The payment didn't go through. Please try again or use another method.";
    });
    instance.open();
  });
}
