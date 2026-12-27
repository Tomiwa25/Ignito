import type { PayazaCheckoutInit } from "./types";

declare global {
  interface Window {
    PayazaCheckout?: {
      setup: (options: Record<string, unknown>) => {
        setCallback: (cb: (response: Record<string, unknown>) => void) => void;
        setOnClose: (cb: () => void) => void;
        showPopup: () => void;
      };
    };
  }
}

const PAYAZA_BUNDLE_URL = "https://checkout-v2.payaza.africa/js/v1/bundle.js";
let scriptPromise: Promise<boolean> | null = null;

export function loadPayazaSDK(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.PayazaCheckout) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${PAYAZA_BUNDLE_URL}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.PayazaCheckout)));
      existing.addEventListener("error", () => {
        scriptPromise = null;
        resolve(false);
      });
      return;
    }

    const script = document.createElement("script");
    script.src = PAYAZA_BUNDLE_URL;
    script.async = true;
    script.onload = () => resolve(Boolean(window.PayazaCheckout));
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export async function launchPayazaPopup(
  init: PayazaCheckoutInit,
  callbacks: {
    onSuccess: (response: Record<string, unknown>) => void;
    onClose: () => void;
    onUnavailable: (reason: string) => void;
  }
): Promise<void> {
  const publicKey =
    init.merchant_key || process.env.NEXT_PUBLIC_PAYAZA_PUBLIC_KEY || "";
  if (!publicKey) {
    callbacks.onUnavailable(
      "Payaza Test Mode public key is not configured yet. Add NEXT_PUBLIC_PAYAZA_PUBLIC_KEY and backend Payaza keys to your .env file."
    );
    return;
  }

  const ready = await loadPayazaSDK();
  if (!ready || !window.PayazaCheckout) {
    callbacks.onUnavailable(
      "Unable to load the Payaza Web Checkout script. Check your internet connection or ad-blocker and try again."
    );
    return;
  }

  const mode =
    init.connection_mode ||
    ((process.env.NEXT_PUBLIC_PAYAZA_MODE || "Test") === "Live" ? "Live" : "Test");

  const checkout = window.PayazaCheckout.setup({
    merchant_key: publicKey,
    connection_mode: mode,
    checkout_amount: init.checkout_amount,
    currency_code: init.currency_code,
    email_address: init.email_address,
    first_name: init.first_name,
    last_name: init.last_name,
    phone_number: init.phone_number,
    transaction_reference: init.transaction_reference,
    additional_details: {
      order_number: init.order_number,
    },
  });

  checkout.setCallback((response) => {
    callbacks.onSuccess(response || {});
  });
  checkout.setOnClose(() => {
    callbacks.onClose();
  });
  checkout.showPopup();
}
