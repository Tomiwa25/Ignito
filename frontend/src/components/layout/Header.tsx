"use client";

import Link from "next/link";
import { Menu, ShoppingBag, User as UserIcon } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";

const NAV_LINKS = [
  { href: "/category/all", label: "Shop All" },
  { href: "/category/new-arrivals", label: "New Arrivals" },
  { href: "/category/rings", label: "Rings" },
  { href: "/category/necklaces", label: "Necklaces" },
  { href: "/category/earrings", label: "Earrings" },
  { href: "/about", label: "About Us" },
];

export function Header() {
  const { currency, setCurrency, cart, setCartOpen, navOpen, setNavOpen, user } =
    useStore();

  return (
    <header className="glass-header sticky top-0 z-40 w-full border-b border-[#E4E1DA]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3 sm:h-[72px] sm:px-6 lg:px-10">
        {/* Left: Wordmark */}
        <Link
          href="/"
          className="font-editorial shrink-0 text-[1.25rem] tracking-[0.18em] text-[#141414] sm:text-[1.7rem] sm:tracking-[0.22em]"
          aria-label="IGNITO Home"
        >
          IGNITO
        </Link>

        {/* Center: Desktop Editorial Nav */}
        <nav aria-label="Primary navigation" className="hidden items-center gap-6 lg:flex xl:gap-8">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[11px] font-medium tracking-[0.16em] text-[#191919]/80 uppercase transition-colors hover:text-[#141414]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Right: Utility Controls (engineered with explicit gaps for zero overlap at 320px+) */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
          <div
            role="group"
            aria-label="Select currency"
            className="hidden items-center rounded-full border border-[#E4E1DA] bg-white/70 p-0.5 text-[10px] font-medium tracking-[0.12em] min-[440px]:flex"
          >
            {(["NGN", "USD"] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setCurrency(code)}
                aria-pressed={currency === code}
                className={`min-h-[30px] rounded-full px-2 py-1 transition-colors sm:px-2.5 ${
                  currency === code
                    ? "bg-[#141414] text-[#F8F7F4]"
                    : "text-[#6E6A63] hover:text-[#141414]"
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          <Link
            href={user?.role === "admin" ? "/admin" : "/account"}
            aria-label={user ? `Account (${user.full_name})` : "Account"}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#191919] transition-colors hover:bg-[#E4E1DA]/40"
          >
            <UserIcon className="h-[18px] w-[18px]" strokeWidth={1.5} />
          </Link>

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open cart, ${cart.item_count} items`}
            className="flex h-11 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium tracking-[0.12em] text-[#191919] uppercase transition-colors hover:bg-[#E4E1DA]/40"
          >
            <ShoppingBag className="h-[18px] w-[18px]" strokeWidth={1.5} />
            <span className="tabular-nums hidden sm:inline">Cart ({cart.item_count})</span>
            <span className="tabular-nums sm:hidden">{cart.item_count}</span>
          </button>

          <button
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open menu"
            aria-expanded={navOpen}
            aria-controls="mobile-nav-drawer"
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#191919] transition-colors hover:bg-[#E4E1DA]/40 lg:hidden"
          >
            <Menu className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </header>
  );
}
