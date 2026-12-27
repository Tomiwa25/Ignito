"use client";

import Link from "next/link";
import { useStore } from "@/components/providers/StoreProvider";
import { StudioArtwork } from "@/components/ui/StudioArtwork";
import { formatMoney, priceForCurrency } from "@/lib/format";
import type { Product } from "@/lib/types";

export function ProductCard({ product }: { product: Product }) {
  const { currency } = useStore();
  const primaryImage = product.images?.[0]?.url;
  const minor = priceForCurrency(
    product.base_price_ngn_kobo,
    product.base_price_usd_cents,
    currency
  );

  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#F3F2EE]">
        <StudioArtwork
          artworkKey={product.artwork_key}
          imageUrl={primaryImage}
          alt={product.name}
          className="transition-transform duration-500 ease-out group-hover:scale-[1.04]"
        />
        {product.badge && (
          <span className="absolute top-3 left-3 border border-[#E4E1DA] bg-[#F8F7F4]/90 px-2.5 py-1 text-[10px] font-medium tracking-[0.14em] text-[#191919] uppercase backdrop-blur-sm">
            {product.badge}
          </span>
        )}
        {product.total_available === 0 && (
          <span className="absolute top-3 right-3 bg-[#141414] px-2.5 py-1 text-[10px] font-medium tracking-[0.14em] text-[#F8F7F4] uppercase">
            Sold Out
          </span>
        )}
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
