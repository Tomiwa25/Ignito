"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { StudioArtwork } from "@/components/ui/StudioArtwork";
import { formatMoney } from "@/lib/format";

export function CartDrawer() {
  const {
    cart,
    cartOpen,
    setCartOpen,
    cartLoading,
    currency,
    updateCartQuantity,
    removeCartItem,
  } = useStore();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!cartOpen) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCartOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  const remainingForFree = Math.max(cart.free_shipping_above_minor - cart.subtotal_minor, 0);
  const progressPct = Math.min(
    100,
    Math.round((cart.subtotal_minor / Math.max(cart.free_shipping_above_minor, 1)) * 100)
  );

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping bag"
    >
      <div
        className="absolute inset-0 bg-[#141414]/45 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-[420px] flex-col bg-[#F8F7F4] shadow-2xl">
        <div className="flex h-16 items-center justify-between border-b border-[#E4E1DA] px-6">
          <h2 className="font-editorial text-2xl font-light text-[#141414]">
            Your Bag <span className="tabular-nums text-base text-[#6E6A63]">({cart.item_count})</span>
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#E4E1DA]/50"
          >
            <X className="h-5 w-5" strokeWidth={1.5} />
          </button>
        </div>

        {/* Free insured shipping meter */}
        <div className="border-b border-[#E4E1DA] bg-[#F3F2EE] px-6 py-3.5">
          <p className="text-xs text-[#191919]">
            {remainingForFree === 0
              ? "Complimentary insured courier shipping unlocked."
              : `Add ${formatMoney(remainingForFree, currency)} more for complimentary insured shipping.`}
          </p>
          <div className="mt-2 h-[2px] w-full overflow-hidden bg-[#E4E1DA]">
            <div
              className="h-full bg-[#8B7553] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="font-editorial text-2xl font-light text-[#191919]">
                Your bag is quiet
              </p>
              <p className="mt-2 max-w-[240px] text-sm text-[#6E6A63]">
                Explore sculptural rings, molten hoops, and heirloom pearls crafted in small batches.
              </p>
              <Link
                href="/category/all"
                onClick={() => setCartOpen(false)}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center border border-[#141414] bg-[#141414] px-8 text-[11px] font-medium tracking-[0.16em] text-[#F8F7F4] uppercase hover:bg-transparent hover:text-[#141414]"
              >
                Explore Collection
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-[#E4E1DA]">
              {cart.items.map((item) => (
                <li key={item.id} className="flex gap-4 py-5 first:pt-0">
                  <Link
                    href={`/product/${item.product_slug}`}
                    onClick={() => setCartOpen(false)}
                    className="block h-24 w-20 shrink-0 overflow-hidden bg-[#F3F2EE]"
                  >
                    <StudioArtwork
                      artworkKey={item.artwork_key}
                      imageUrl={item.image_url}
                      alt={item.product_name}
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <Link
                          href={`/product/${item.product_slug}`}
                          onClick={() => setCartOpen(false)}
                          className="font-editorial text-lg leading-snug text-[#141414] hover:text-[#8B7553]"
                        >
                          {item.product_name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => void removeCartItem(item.id)}
                          disabled={cartLoading}
                          aria-label={`Remove ${item.product_name}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center text-[#6E6A63] hover:text-[#8B2C2C]"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                      </div>
                      <p className="mt-0.5 text-xs text-[#6E6A63]">{item.variant_label}</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="inline-flex items-center border border-[#E4E1DA] bg-white">
                        <button
                          type="button"
                          onClick={() => void updateCartQuantity(item.id, item.quantity - 1)}
                          disabled={cartLoading}
                          aria-label="Decrease quantity"
                          className="flex h-9 w-9 items-center justify-center hover:bg-[#F3F2EE]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="tabular-nums min-w-[2rem] text-center text-xs font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => void updateCartQuantity(item.id, item.quantity + 1)}
                          disabled={cartLoading || item.quantity >= item.available_stock}
                          aria-label="Increase quantity"
                          className="flex h-9 w-9 items-center justify-center hover:bg-[#F3F2EE] disabled:opacity-40"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="tabular-nums text-sm font-medium text-[#141414]">
                        {formatMoney(item.line_total_minor, currency)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="border-t border-[#E4E1DA] bg-white px-6 py-5">
            <div className="space-y-2 text-sm">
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
                <span className="tabular-nums">
                  {formatMoney(cart.total_minor, currency)}
                </span>
              </div>
            </div>

            <Link
              href="/checkout"
              onClick={() => setCartOpen(false)}
              className="mt-5 flex min-h-[48px] w-full items-center justify-center bg-[#141414] px-6 text-[11px] font-medium tracking-[0.18em] text-[#F8F7F4] uppercase transition-colors hover:bg-[#2a2a2a]"
            >
              Proceed to Checkout
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
