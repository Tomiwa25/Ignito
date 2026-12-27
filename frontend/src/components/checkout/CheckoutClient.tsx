"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import { CheckCircle2, Lock, ShieldAlert } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { api } from "@/lib/api";
import { formatMoney, statusBadgeLabel } from "@/lib/format";
import { launchPayazaPopup } from "@/lib/payaza";
import type { CheckoutResponse, Order } from "@/lib/types";

export function CheckoutClient() {
  const { cart, currency, user, accessToken, refreshCart, notify } = useStore();
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("+234");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [country, setCountry] = useState("Nigeria");

  const [submitting, setSubmitting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [checkoutResult, setCheckoutResult] = useState<CheckoutResponse | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState("");

  useEffect(() => {
    setIdempotencyKey(`chk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`);
  }, []);

  useEffect(() => {
    if (!user) return;
    setEmail((v) => v || user.email);
    const parts = user.full_name.trim().split(/\s+/);
    setFirstName((v) => v || parts[0] || "");
    setLastName((v) => v || parts.slice(1).join(" ") || "");
  }, [user]);

  async function verifyServerSide(reference: string) {
    setVerifying(true);
    setError(null);
    try {
      const res = await api.verifyPayment(reference);
      setConfirmedOrder(res.order);
      await refreshCart();
      if (res.order.status === "paid") {
        notify("Payment verified via Payaza.", "success");
      } else {
        setInfoNotice(`Current payment state: ${statusBadgeLabel(res.order.status)}.`);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not verify payment with Payaza yet. Webhooks will reconcile automatically."
      );
    } finally {
      setVerifying(false);
    }
  }

  async function openPayazaForOrder(data: CheckoutResponse) {
    setInfoNotice(null);
    setError(null);
    await launchPayazaPopup(data.payaza, {
      onSuccess: () => {
        void verifyServerSide(data.order.transaction_reference);
      },
      onClose: () => {
        setInfoNotice(
          "Checkout popup closed. If you completed payment, click Verify Payment Status below."
        );
      },
      onUnavailable: (reason) => {
        setInfoNotice(reason);
      },
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setInfoNotice(null);
    setSubmitting(true);
    try {
      const created = await api.checkout(
        {
          currency,
          email: email.trim(),
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          phone: phone.trim(),
          shipping_address: address.trim(),
          shipping_city: city.trim(),
          shipping_country: country.trim(),
        },
        idempotencyKey || `chk-${Date.now()}`,
        accessToken
      );
      setCheckoutResult(created);
      await refreshCart();
      await openPayazaForOrder(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not initiate checkout.");
    } finally {
      setSubmitting(false);
    }
  }

  const activeOrder = confirmedOrder || checkoutResult?.order;

  if (activeOrder && activeOrder.status === "paid") {
    return (
      <main className="mx-auto max-w-2xl px-5 py-20 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-[#2E5A44]" strokeWidth={1.25} />
        <p className="mt-4 text-[11px] font-medium tracking-[0.22em] text-[#8B7553] uppercase">
          Order Confirmed
        </p>
        <h1 className="font-editorial mt-2 text-4xl font-light text-[#141414]">
          Thank you, {activeOrder.customer_first_name}
        </h1>
        <p className="mt-3 text-sm text-[#6E6A63]">
          Reference <strong className="text-[#141414]">{activeOrder.order_number}</strong> has been verified by Payaza and queued in our studio.
        </p>
        <div className="mt-8 border border-[#E4E1DA] bg-white p-6 text-left text-sm">
          <div className="flex justify-between py-1.5">
            <span className="text-[#6E6A63]">Transaction Ref</span>
            <span className="tabular-nums font-medium">{activeOrder.transaction_reference}</span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-[#6E6A63]">Total Paid</span>
            <span className="tabular-nums font-medium">
              {formatMoney(activeOrder.total_minor, activeOrder.currency)}
            </span>
          </div>
          <div className="flex justify-between py-1.5">
            <span className="text-[#6E6A63]">Status</span>
            <span className="text-[#2E5A44]">{statusBadgeLabel(activeOrder.status)}</span>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link
            href="/account"
            className="inline-flex min-h-[44px] items-center justify-center bg-[#141414] px-8 text-[11px] font-medium tracking-[0.16em] text-[#F8F7F4] uppercase"
          >
            View Order History
          </Link>
          <Link
            href="/category/all"
            className="inline-flex min-h-[44px] items-center justify-center border border-[#141414] px-8 text-[11px] font-medium tracking-[0.16em] text-[#141414] uppercase"
          >
            Continue Browsing
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
      <div className="mb-10">
        <p className="text-[11px] font-medium tracking-[0.22em] text-[#8B7553] uppercase">
          Checkout · {currency}
        </p>
        <h1 className="section-title mt-2 text-[#141414]">Complete Your Order</h1>
      </div>

      {checkoutResult ? (
        <div className="border border-[#E4E1DA] bg-white p-6 sm:p-10">
          <p className="text-[11px] font-medium tracking-[0.18em] text-[#8B7553] uppercase">
            Inventory Reserved (30 min hold)
          </p>
          <h2 className="font-editorial mt-2 text-3xl font-light text-[#141414]">
            Order {checkoutResult.order.order_number}
          </h2>
          <p className="mt-2 text-sm text-[#6E6A63]">
            Total due:{" "}
            <strong className="tabular-nums text-[#141414]">
              {formatMoney(checkoutResult.order.total_minor, checkoutResult.order.currency)}
            </strong>{" "}
            · Payaza ref:{" "}
            <code className="bg-[#F3F2EE] px-1.5 py-0.5 text-xs">
              {checkoutResult.order.transaction_reference}
            </code>
          </p>

          {infoNotice && (
            <div className="mt-6 flex items-start gap-3 border border-[#8B7553]/40 bg-[#FAF6EF] p-4 text-xs leading-relaxed text-[#5C4A2F]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoNotice}</span>
            </div>
          )}
          {error && (
            <p className="mt-4 text-xs text-[#8B2C2C]" role="alert">
              {error}
            </p>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void openPayazaForOrder(checkoutResult)}
              className="min-h-[48px] bg-[#141414] px-8 text-[11px] font-medium tracking-[0.18em] text-[#F8F7F4] uppercase hover:bg-[#2a2a2a]"
            >
              Open Payaza Checkout
            </button>
            <button
              type="button"
              disabled={verifying}
              onClick={() => void verifyServerSide(checkoutResult.order.transaction_reference)}
              className="min-h-[48px] border border-[#141414] px-8 text-[11px] font-medium tracking-[0.18em] text-[#141414] uppercase hover:bg-[#F3F2EE] disabled:opacity-50"
            >
              {verifying ? "Verifying..." : "Verify Payment Status"}
            </button>
          </div>
        </div>
      ) : cart.items.length === 0 ? (
        <div className="border border-[#E4E1DA] bg-white px-6 py-20 text-center">
          <p className="font-editorial text-2xl font-light text-[#141414]">Your bag is empty</p>
          <Link
            href="/category/all"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center bg-[#141414] px-8 text-[11px] font-medium tracking-[0.16em] text-[#F8F7F4] uppercase"
          >
            Explore Collection
          </Link>
        </div>
      ) : (
        <div className="grid gap-10 lg:grid-cols-12">
          <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-7">
            <div className="border border-[#E4E1DA] bg-white p-6 sm:p-8">
              <h2 className="font-editorial text-2xl font-light text-[#141414]">
                Contact & Courier Details
              </h2>
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium tracking-[0.14em] text-[#6E6A63] uppercase">
                    Email Address *
                  </span>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#E4E1DA] bg-[#F8F7F4] px-3 text-sm focus:border-[#8B7553] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium tracking-[0.14em] text-[#6E6A63] uppercase">
                    First Name *
                  </span>
                  <input
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#E4E1DA] bg-[#F8F7F4] px-3 text-sm focus:border-[#8B7553] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium tracking-[0.14em] text-[#6E6A63] uppercase">
                    Last Name *
                  </span>
                  <input
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#E4E1DA] bg-[#F8F7F4] px-3 text-sm focus:border-[#8B7553] focus:outline-none"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium tracking-[0.14em] text-[#6E6A63] uppercase">
                    Phone Number (International Format) *
                  </span>
                  <input
                    required
                    type="tel"
                    placeholder="+2348012345678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#E4E1DA] bg-[#F8F7F4] px-3 text-sm focus:border-[#8B7553] focus:outline-none"
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium tracking-[0.14em] text-[#6E6A63] uppercase">
                    Shipping Address *
                  </span>
                  <input
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#E4E1DA] bg-[#F8F7F4] px-3 text-sm focus:border-[#8B7553] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium tracking-[0.14em] text-[#6E6A63] uppercase">
                    City *
                  </span>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#E4E1DA] bg-[#F8F7F4] px-3 text-sm focus:border-[#8B7553] focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium tracking-[0.14em] text-[#6E6A63] uppercase">
                    Country *
                  </span>
                  <input
                    required
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="mt-1.5 min-h-[44px] w-full border border-[#E4E1DA] bg-[#F8F7F4] px-3 text-sm focus:border-[#8B7553] focus:outline-none"
                  />
                </label>
              </div>
            </div>

            {error && (
              <p className="border border-[#8B2C2C]/30 bg-[#FDF6F6] p-3.5 text-xs text-[#8B2C2C]" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 bg-[#141414] px-8 text-[11px] font-medium tracking-[0.2em] text-[#F8F7F4] uppercase hover:bg-[#2a2a2a] disabled:opacity-50"
            >
              <Lock className="h-3.5 w-3.5" strokeWidth={1.5} />
              {submitting
                ? "Reserving Stock..."
                : `Pay ${formatMoney(cart.total_minor, currency)} with Payaza`}
            </button>
            <p className="text-center text-[11px] text-[#6E6A63]">
              Prices are verified server-side. Payaza processes card & bank transfer payments securely.
            </p>
          </form>

          {/* Order Summary */}
          <aside className="lg:col-span-5">
            <div className="border border-[#E4E1DA] bg-white p-6 sm:p-8">
              <h2 className="font-editorial text-2xl font-light text-[#141414]">Order Summary</h2>
              <ul className="mt-5 divide-y divide-[#E4E1DA]">
                {cart.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-4 py-3 text-sm">
                    <div>
                      <p className="font-medium text-[#141414]">{item.product_name}</p>
                      <p className="text-xs text-[#6E6A63]">
                        {item.variant_label} × {item.quantity}
                      </p>
                    </div>
                    <span className="tabular-nums shrink-0">
                      {formatMoney(item.line_total_minor, currency)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 space-y-2 border-t border-[#E4E1DA] pt-4 text-sm">
                <div className="flex justify-between text-[#6E6A63]">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-[#141414]">
                    {formatMoney(cart.subtotal_minor, currency)}
                  </span>
                </div>
                <div className="flex justify-between text-[#6E6A63]">
                  <span>Insured Shipping</span>
                  <span className="tabular-nums text-[#141414]">
                    {cart.shipping_minor === 0
                      ? "Complimentary"
                      : formatMoney(cart.shipping_minor, currency)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E4E1DA] pt-3 text-base font-medium text-[#141414]">
                  <span>Total ({currency})</span>
                  <span className="tabular-nums">{formatMoney(cart.total_minor, currency)}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
