"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useStore } from "@/components/providers/StoreProvider";
import { StudioArtwork } from "@/components/ui/StudioArtwork";
import { formatMoney, priceForCurrency } from "@/lib/format";
import type { Product } from "@/lib/types";

export function ProductCard({
  product,
  hideBestSellerBadge = false,
}: {
  product: Product;
  hideBestSellerBadge?: boolean;
}) {
  const { currency } = useStore();
  const primaryImage = product.images?.[0]?.url;
  const secondaryImage = product.images?.[1]?.url;
  const minor = priceForCurrency(
    product.base_price_ngn_kobo,
    product.base_price_usd_cents,
    currency
  );

  const showBadge =
    Boolean(product.badge) &&
    (!hideBestSellerBadge || (product.badge ?? "").toLowerCase() !== "best seller");

  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F3F2EE]">
        <StudioArtwork
          artworkKey={product.artwork_key}
          imageUrl={primaryImage}
          alt={product.name}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        {secondaryImage ? (
          <div className="pointer-events-none absolute inset-0 bg-[#F3F2EE] opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100">
            <StudioArtwork
              artworkKey={`${product.artwork_key}-alt`}
              imageUrl={secondaryImage}
              alt={`${product.name} alternate view`}
              className="transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          </div>
        ) : null}

        {showBadge && (
          <span className="absolute top-3 left-3 border border-[#E4E1DA] bg-[#F8F7F4]/92 px-2.5 py-1 text-[10px] font-medium tracking-[0.14em] text-[#191919] uppercase backdrop-blur-sm">
            {product.badge}
          </span>
        )}
        {product.total_available === 0 && (
          <span className="absolute top-3 right-3 bg-[#141414] px-2.5 py-1 text-[10px] font-medium tracking-[0.14em] text-[#F8F7F4] uppercase">
            Sold Out
          </span>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 bottom-3 flex translate-y-2 items-center justify-between border border-[#E4E1DA]/80 bg-[#F8F7F4]/92 px-3.5 py-2 text-[10px] font-semibold tracking-[0.18em] text-[#141414] uppercase opacity-0 backdrop-blur-sm transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100"
        >
          <span>View Piece</span>
          <ArrowRight className="h-3 w-3" />
        </div>
      </div>

      <div className="mt-3.5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-editorial truncate text-[1.15rem] font-normal text-[#141414] transition-colors group-hover:text-[#8B7553]">
            {product.name}
          </h3>
          <p className="mt-0.5 text-xs text-[#6E6A63]">{product.material}</p>
        </div>
        <span className="tabular-nums shrink-0 pt-0.5 text-sm font-medium text-[#141414]">
          {formatMoney(minor, currency)}
        </span>
      </div>
    </Link>
  );
}
