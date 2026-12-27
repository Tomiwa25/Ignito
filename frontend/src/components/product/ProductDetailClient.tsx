"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { StudioArtwork } from "@/components/ui/StudioArtwork";
import { formatMoney, priceForCurrency } from "@/lib/format";
import type { Product } from "@/lib/types";

export function ProductDetailClient({ product }: { product: Product }) {
  const { currency, addToCart, cartLoading } = useStore();
  const variants = product.variants || [];
  const images = product.images || [];
  const [selectedId, setSelectedId] = useState<string>(variants[0]?.id || "");
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);
  const [activeTone, setActiveTone] = useState<"light" | "warm" | "dark">("light");

  const selected = variants.find((v) => v.id === selectedId) || variants[0];
  const minor = selected
    ? priceForCurrency(selected.price_ngn_kobo, selected.price_usd_cents, currency)
    : priceForCurrency(product.base_price_ngn_kobo, product.base_price_usd_cents, currency);

  const inStock = selected ? selected.available_quantity > 0 : product.total_available > 0;

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 lg:px-10 lg:py-16">
      <nav aria-label="Breadcrumb" className="mb-8 text-xs text-[#6E6A63]">
        <Link href="/" className="hover:text-[#141414]">Home</Link>
        <span className="mx-2">/</span>
        <Link
          href={`/category/${product.categories?.[0] || "all"}`}
          className="capitalize hover:text-[#141414]"
        >
          {product.categories?.[0] || "Collection"}
        </Link>
        <span className="mx-2">/</span>
        <span className="text-[#141414]">{product.name}</span>
      </nav>

      <div className="grid gap-10 md:grid-cols-12 lg:gap-12">
        {/* Studio Gallery */}
        <div className="md:col-span-6 lg:col-span-7">
          <div className="aspect-[4/5] max-h-[580px] w-full overflow-hidden bg-[#F3F2EE]">
            <StudioArtwork
              artworkKey={product.artwork_key}
              imageUrl={images[activeImageIdx]?.url || images[0]?.url}
              alt={images[activeImageIdx]?.alt_text || product.name}
              tone={activeTone}
              priority
            />
          </div>
          {images.length > 1 ? (
            <div className="mt-4 grid grid-cols-3 gap-3">
              {images.slice(0, 3).map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View gallery photo ${idx + 1}`}
                  className={`aspect-[4/3] overflow-hidden border bg-[#F3F2EE] transition-colors ${
                    activeImageIdx === idx ? "border-[#141414]" : "border-[#E4E1DA]"
                  }`}
                >
                  <StudioArtwork
                    artworkKey={product.artwork_key}
                    imageUrl={img.url}
                    alt={img.alt_text || `${product.name} view ${idx + 1}`}
                    tone="light"
                  />
                </button>
              ))}
            </div>
          ) : images.length === 0 ? (
            <div className="mt-4 grid grid-cols-3 gap-3">
              {(["light", "warm", "dark"] as const).map((tone, idx) => (
                <button
                  key={tone}
                  type="button"
                  onClick={() => setActiveTone(tone)}
                  aria-label={`View studio lighting ${idx + 1}`}
                  className={`aspect-[4/3] overflow-hidden border transition-colors ${
                    activeTone === tone ? "border-[#141414]" : "border-[#E4E1DA]"
                  }`}
                >
                  <StudioArtwork
                    artworkKey={product.artwork_key}
                    alt={`${product.name} study ${idx + 1}`}
                    tone={tone}
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Details & Configurator */}
        <div className="md:col-span-6 lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            {product.badge && (
              <span className="inline-block border border-[#E4E1DA] bg-white px-2.5 py-1 text-[10px] font-medium tracking-[0.16em] text-[#8B7553] uppercase">
                {product.badge}
              </span>
            )}
            <h1 className="font-editorial mt-3 text-4xl font-light text-[#141414] sm:text-5xl">
              {product.name}
            </h1>
            <p className="mt-2 text-sm text-[#6E6A63]">{product.subtitle}</p>
            <p className="tabular-nums mt-6 text-2xl font-medium text-[#141414]">
              {formatMoney(minor, currency)}
            </p>

            {/* Variant Chips */}
            {variants.length > 0 && (
              <div className="mt-8">
                <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.16em] uppercase">
                  <span className="text-[#6E6A63]">Select Finish / Size</span>
                  <span className="text-[#191919]">{selected?.sku}</span>
                </div>
                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {variants.map((v) => {
                    const active = v.id === selected?.id;
                    const soldOut = v.available_quantity === 0;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedId(v.id)}
                        className={`flex min-h-[48px] items-center justify-between border px-3.5 text-left text-xs transition-colors ${
                          active
                            ? "border-[#141414] bg-[#141414] text-[#F8F7F4]"
                            : "border-[#E4E1DA] bg-white text-[#141414] hover:border-[#141414]"
                        }`}
                      >
                        <span className={soldOut ? "line-through opacity-50" : ""}>
                          {v.label}
                        </span>
                        {active && <Check className="h-3.5 w-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <p className="mt-4 text-xs">
              {inStock ? (
                <span className="text-[#2E5A44]">
                  In stock — {selected?.available_quantity ?? product.total_available} remaining in this studio batch
                </span>
              ) : (
                <span className="text-[#8B2C2C]">Currently sold out</span>
              )}
            </p>

            <button
              type="button"
              disabled={!inStock || !selected || cartLoading}
              onClick={() => selected && void addToCart(selected.id, 1)}
              className="mt-6 flex min-h-[52px] w-full items-center justify-center bg-[#141414] px-8 text-[11px] font-medium tracking-[0.2em] text-[#F8F7F4] uppercase transition-colors hover:bg-[#2a2a2a] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {!inStock ? "Sold Out" : cartLoading ? "Adding..." : `Add to Bag — ${formatMoney(minor, currency)}`}
            </button>

            <div className="mt-8 space-y-3 border-t border-[#E4E1DA] pt-6 text-xs text-[#6E6A63]">
              <div className="flex items-center gap-3">
                <Truck className="h-4 w-4 text-[#8B7553]" strokeWidth={1.5} />
                <span>Complimentary insured shipping over {currency === "USD" ? "$200" : "₦250,000"}.</span>
              </div>
              <div className="flex items-center gap-3">
                <ShieldCheck className="h-4 w-4 text-[#8B7553]" strokeWidth={1.5} />
                <span>Payaza-verified checkout with NGN & USD card or transfer support.</span>
              </div>
              <div className="flex items-center gap-3">
                <Sparkles className="h-4 w-4 text-[#8B7553]" strokeWidth={1.5} />
                <span>Material: {product.material}</span>
              </div>
            </div>

            <div className="mt-8 space-y-5 border-t border-[#E4E1DA] pt-6 text-sm leading-relaxed text-[#6E6A63]">
              <div>
                <h2 className="text-[11px] font-medium tracking-[0.18em] text-[#141414] uppercase">
                  Description
                </h2>
                <p className="mt-2">{product.description}</p>
              </div>
              {product.provenance_note && (
                <div>
                  <h2 className="text-[11px] font-medium tracking-[0.18em] text-[#141414] uppercase">
                    Craft & Provenance
                  </h2>
                  <p className="mt-2">{product.provenance_note}</p>
                </div>
              )}
              {product.care_notes && (
                <div>
                  <h2 className="text-[11px] font-medium tracking-[0.18em] text-[#141414] uppercase">
                    Care Guide
                  </h2>
                  <p className="mt-2">{product.care_notes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
