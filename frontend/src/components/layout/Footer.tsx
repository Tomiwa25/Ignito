"use client";

import Link from "next/link";
import React, { useState } from "react";
import { IgnitoMark } from "@/components/ui/IgnitoMark";
import { api } from "@/lib/api";

export function Footer() {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function onSubscribe(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    if (!email.trim()) {
      setFeedback({ type: "err", text: "Please enter your email address." });
      return;
    }
    if (!consent) {
      setFeedback({ type: "err", text: "Please confirm marketing consent." });
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.subscribeNewsletter(email.trim(), true);
      setFeedback({ type: "ok", text: res.message || "Welcome to The Inner Circle." });
      setEmail("");
      setConsent(false);
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Could not subscribe right now.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="bg-[#141414] text-[#F8F7F4]">
      <div className="mx-auto max-w-[1440px] px-5 py-16 sm:px-8 lg:px-12 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link
              href="/"
              className="font-editorial inline-flex items-center gap-3 text-3xl font-light tracking-[0.26em] text-[#F8F7F4]"
            >
              <IgnitoMark tone="dark" className="h-10 w-[27px]" />
              <span>IGNITO</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#F8F7F4]/65">
              Sculptural fine jewelry forged in recycled 18k gold, sterling silver,
              and organic freshwater baroque pearls. Designed to move quietly with you.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 lg:col-span-4">
            <div>
              <h2 className="text-[11px] font-medium tracking-[0.18em] text-[#F8F7F4]/50 uppercase">
                Store & Collections
              </h2>
              <ul className="mt-5 space-y-3 text-sm text-[#F8F7F4]/80">
                <li><Link href="/category/all" className="hover:text-white">Shop All</Link></li>
                <li><Link href="/category/new-arrivals" className="hover:text-white">New Arrivals</Link></li>
                <li><Link href="/category/best-sellers" className="hover:text-white">Best Sellers</Link></li>
                <li><Link href="/category/rings" className="hover:text-white">Rings</Link></li>
                <li><Link href="/category/necklaces" className="hover:text-white">Necklaces</Link></li>
                <li><Link href="/category/earrings" className="hover:text-white">Earrings</Link></li>
                <li><Link href="/about" className="hover:text-white">About Us</Link></li>
              </ul>
            </div>

            <div>
              <h2 className="text-[11px] font-medium tracking-[0.18em] text-[#F8F7F4]/50 uppercase">
                Client Care & Policies
              </h2>
              <ul className="mt-5 space-y-3 text-sm text-[#F8F7F4]/80">
                <li><Link href="/policies/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
                <li><Link href="/policies/terms-conditions" className="hover:text-white">Terms & Conditions</Link></li>
                <li><Link href="/policies/shipping-policy" className="hover:text-white">Shipping Policy</Link></li>
                <li><Link href="/policies/refund-policy" className="hover:text-white">Refund Policy</Link></li>
                <li><Link href="/policies/accessibility-statement" className="hover:text-white">Accessibility Statement</Link></li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-4">
            <h2 className="font-editorial text-2xl font-light text-[#F8F7F4]">
              The Inner Circle
            </h2>
            <p className="mt-2 text-sm text-[#F8F7F4]/65">
              Private previews of small-batch studio releases, care guides, and archive editions.
            </p>
            <form onSubmit={onSubscribe} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="newsletter-email" className="sr-only">
                  Email Address
                </label>
                <input
                  id="newsletter-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="min-h-[44px] w-full border-b border-[#F8F7F4]/30 bg-transparent py-2 text-sm text-[#F8F7F4] placeholder:text-[#F8F7F4]/45 focus:border-[#8B7553] focus:outline-none"
                />
              </div>
              <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#F8F7F4]/70">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#8B7553]"
                />
                <span>I agree to receive occasional studio notes and release invitations from IGNITO.</span>
              </label>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full border border-[#F8F7F4] bg-transparent px-6 text-[11px] font-medium tracking-[0.18em] text-[#F8F7F4] uppercase transition-colors hover:bg-[#F8F7F4] hover:text-[#141414] disabled:opacity-50"
              >
                {submitting ? "Subscribing..." : "Subscribe"}
              </button>
              {feedback && (
                <p
                  role="status"
                  className={`text-xs ${
                    feedback.type === "ok" ? "text-[#9BC7AC]" : "text-[#E69A9A]"
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </form>
          </div>
        </div>

        <div className="mt-16 flex flex-col items-start justify-between gap-4 border-t border-[#F8F7F4]/12 pt-8 text-xs text-[#F8F7F4]/45 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} IGNITO Studio. All rights reserved.</p>
          <p className="tracking-[0.14em] uppercase">Payments secured by Payaza</p>
        </div>
      </div>
    </footer>
  );
}
