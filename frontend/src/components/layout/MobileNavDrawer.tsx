"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

const LINKS = [
  { href: "/category/all", label: "Shop All" },
  { href: "/category/new-arrivals", label: "New Arrivals" },
  { href: "/category/best-sellers", label: "Best Sellers" },
  { href: "/category/rings", label: "Rings" },
  { href: "/category/necklaces", label: "Necklaces" },
  { href: "/category/earrings", label: "Earrings" },
  { href: "/about", label: "About IGNITO" },
  { href: "/account", label: "Account & Orders" },
];

export function MobileNavDrawer() {
  const { navOpen, setNavOpen, user, currency, setCurrency } = useStore();
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!navOpen) return;
    closeBtnRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navOpen, setNavOpen]);

  if (!navOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Navigation menu"
      id="mobile-nav-drawer"
    >
      <div
        className="absolute inset-0 bg-[#141414]/45 backdrop-blur-[2px]"
        onClick={() => setNavOpen(false)}
      />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-[340px] flex-col bg-[#F8F7F4] shadow-2xl">
        <div className="flex h-16 items-center justify-between border-b border-[#E4E1DA] px-5">
          <span className="font-editorial text-xl tracking-[0.22em]">IGNITO</span>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => setNavOpen(false)}
            aria-label="Close navigation menu"
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#E4E1DA]/50"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-[#E4E1DA] px-5 py-3">
          <span className="text-[10px] font-medium tracking-[0.18em] text-[#6E6A63] uppercase">
            Currency
          </span>
          <div
            role="group"
            aria-label="Select currency"
            className="flex items-center rounded-full border border-[#E4E1DA] bg-white p-0.5 text-[10px] font-medium tracking-[0.12em]"
          >
            {(["NGN", "USD"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setCurrency(code)}
                aria-pressed={currency === code}
                className={`min-h-[32px] rounded-full px-3 py-1 transition-colors ${
                  currency === code
                    ? "bg-[#141414] text-[#F8F7F4]"
                    : "text-[#6E6A63] hover:text-[#141414]"
                }`}
              >
                {code}
              </button>
            ))}
          </div>
        </div>

        <nav className="flex flex-1 flex-col divide-y divide-[#E4E1DA] overflow-y-auto px-5 py-4">
          {LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setNavOpen(false)}
              className="font-editorial flex min-h-[52px] items-center justify-between text-2xl font-light text-[#191919] transition-colors hover:text-[#8B7553]"
            >
              <span>{item.label}</span>
              <span className="text-xs font-sans tracking-[0.14em] text-[#6E6A63]">→</span>
            </Link>
          ))}
          {user?.role === "admin" && (
            <Link
              href="/admin"
              onClick={() => setNavOpen(false)}
              className="font-editorial flex min-h-[52px] items-center justify-between text-2xl font-light text-[#8B7553]"
            >
              <span>Admin Console</span>
              <span className="text-xs font-sans">→</span>
            </Link>
          )}
        </nav>

        <div className="border-t border-[#E4E1DA] px-5 py-5 text-[11px] tracking-[0.12em] text-[#6E6A63] uppercase">
          Intentionally Timeless Jewelry
        </div>
      </aside>
    </div>
  );
}
