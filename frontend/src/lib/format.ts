import type { Currency } from "./types";

export function formatMoney(minorUnits: number, currency: Currency): string {
  const major = (Number.isFinite(minorUnits) ? minorUnits : 0) / 100;
  if (currency === "USD") {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(major);
  }
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(major);
}

export function priceForCurrency(
  priceNGNKobo: number,
  priceUSDCents: number,
  currency: Currency
): number {
  return currency === "USD" ? priceUSDCents : priceNGNKobo;
}

export function statusBadgeLabel(status: string): string {
  switch (status) {
    case "pending_payment":
      return "Awaiting Payment";
    case "paid":
      return "Paid & Confirmed";
    case "processing":
      return "In Atelier";
    case "shipped":
      return "Dispatched";
    case "delivered":
      return "Delivered";
    case "cancelled":
      return "Cancelled";
    case "expired":
      return "Expired";
    default:
      return status;
  }
}

export function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    if (typeof window === "undefined") return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function safeWriteStorage(key: string, value: unknown): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}
