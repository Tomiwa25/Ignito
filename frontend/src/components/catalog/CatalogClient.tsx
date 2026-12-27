"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { useStore } from "@/components/providers/StoreProvider";
import { api } from "@/lib/api";
import type { Product } from "@/lib/types";

const TABS = [
  { slug: "all", label: "Shop All" },
  { slug: "new-arrivals", label: "New Arrivals" },
  { slug: "best-sellers", label: "Best Sellers" },
  { slug: "earrings", label: "Earrings" },
  { slug: "rings", label: "Rings" },
  { slug: "necklaces", label: "Necklaces" },
];

const TITLES: Record<string, { title: string; subtitle: string }> = {
  all: {
    title: "All Pieces",
    subtitle: "The complete IGNITO studio archive in 18k recycled gold, sterling silver, and baroque pearl.",
  },
  "new-arrivals": {
    title: "New Arrivals",
    subtitle: "Freshly cast small-batch editions released directly from the studio.",
  },
  "best-sellers": {
    title: "Best Sellers",
    subtitle: "Collectors' most coveted silhouettes designed for daily permanence.",
  },
  earrings: {
    title: "Earrings",
    subtitle: "Molten gold hoops, fluid climbers, and luminous freshwater pearl drops.",
  },
  rings: {
    title: "Rings",
    subtitle: "Architectural open bands, signet forms, and organic pearl rings.",
  },
  necklaces: {
    title: "Necklaces",
    subtitle: "Chains, liquid collars, and heirloom pendants proportioned for layering.",
  },
};

export function CatalogClient({
  slug,
  initialProducts,
}: {
  slug: string;
  initialProducts: Product[];
}) {
  const { currency } = useStore();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [loading, setLoading] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);

  const [material, setMaterial] = useState("");
  const [badge, setBadge] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState("recommended");
  const [search, setSearch] = useState("");

  const meta = TITLES[slug] || {
    title: slug.replace(/-/g, " "),
    subtitle: "Curated fine jewelry crafted for quiet luxury.",
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getProducts({
        category: slug,
        material: material || undefined,
        badge: badge || undefined,
        in_stock: inStockOnly,
        sort,
        q: search.trim() || undefined,
        currency,
      });
      setProducts(res.products);
    } catch {
      // keep existing items if offline
    } finally {
      setLoading(false);
    }
  }, [slug, material, badge, inStockOnly, sort, search, currency]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    if (!filterOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFilterOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [filterOpen]);

  const activeFilters =
    (material ? 1 : 0) + (badge ? 1 : 0) + (inStockOnly ? 1 : 0);

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
      <div className="max-w-2xl">
        <p className="text-[11px] font-medium tracking-[0.22em] text-[#8B7553] uppercase">
          Collection
        </p>
        <h1 className="section-title mt-2 capitalize text-[#141414]">{meta.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-[#6E6A63]">{meta.subtitle}</p>
      </div>

      {/* Category Tabs */}
      <nav
        aria-label="Collection categories"
        className="no-scrollbar mt-10 flex gap-6 overflow-x-auto border-b border-[#E4E1DA]"
      >
        {TABS.map((t) => {
          const active = t.slug === slug;
          return (
            <Link
              key={t.slug}
              href={`/category/${t.slug}`}
              className={`shrink-0 border-b-2 pb-3 text-[11px] font-medium tracking-[0.16em] uppercase transition-colors ${
                active
                  ? "border-[#141414] text-[#141414]"
                  : "border-transparent text-[#6E6A63] hover:text-[#141414]"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </nav>

      {/* Toolbar */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            aria-expanded={filterOpen}
            className="inline-flex min-h-[44px] items-center gap-2 border border-[#E4E1DA] bg-white px-4 text-[11px] font-medium tracking-[0.16em] text-[#141414] uppercase hover:border-[#141414]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.6} />
            Filter{activeFilters > 0 ? ` (${activeFilters})` : ""}
          </button>

          <label className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#6E6A63]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pieces..."
              aria-label="Search collection"
              className="min-h-[44px] w-[190px] border border-[#E4E1DA] bg-white pl-9 pr-3 text-xs text-[#141414] placeholder:text-[#6E6A63] focus:border-[#8B7553] focus:outline-none sm:w-[240px]"
            />
          </label>
        </div>

        <div className="flex items-center gap-4">
          <span className="tabular-nums text-xs text-[#6E6A63]">
            {loading ? "Updating..." : `${products.length} ${products.length === 1 ? "product" : "products"}`}
          </span>

          <label className="sr-only" htmlFor="catalog-sort">
            Sort products
          </label>
          <select
            id="catalog-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="h-11 border border-[#E4E1DA] bg-white px-3 py-2 text-xs leading-normal text-[#141414] focus:border-[#8B7553] focus:outline-none"
          >
            <option value="recommended">Recommended</option>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      {/* Grid */}
      {products.length === 0 ? (
        <div className="mt-16 border border-[#E4E1DA] bg-white px-6 py-16 text-center">
          <p className="font-editorial text-2xl font-light text-[#141414]">
            No matching pieces found
          </p>
          <p className="mt-2 text-sm text-[#6E6A63]">
            Try clearing your active filters or search terms.
          </p>
          <button
            type="button"
            onClick={() => {
              setMaterial("");
              setBadge("");
              setInStockOnly(false);
              setSearch("");
            }}
            className="mt-6 min-h-[44px] border border-[#141414] px-6 text-[11px] font-medium tracking-[0.16em] uppercase hover:bg-[#141414] hover:text-[#F8F7F4]"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="mt-10 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {/* Filter Slide-Over Drawer */}
      {filterOpen && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Filter collection">
          <div
            className="absolute inset-0 bg-[#141414]/40 backdrop-blur-[2px]"
            onClick={() => setFilterOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-full max-w-[360px] flex-col bg-[#F8F7F4] shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-[#E4E1DA] px-6">
              <h2 className="font-editorial text-2xl font-light">Filter Pieces</h2>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                aria-label="Close filter drawer"
                className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#E4E1DA]/50"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
              <div>
                <h3 className="text-[11px] font-medium tracking-[0.18em] text-[#6E6A63] uppercase">
                  Material
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["", "18k Gold", "Baroque Pearl", "Sterling Silver", "Onyx"].map((m) => (
                    <button
                      key={m || "all"}
                      type="button"
                      onClick={() => setMaterial(m)}
                      className={`min-h-[38px] border px-3.5 text-xs transition-colors ${
                        material === m
                          ? "border-[#141414] bg-[#141414] text-[#F8F7F4]"
                          : "border-[#E4E1DA] bg-white text-[#191919] hover:border-[#141414]"
                      }`}
                    >
                      {m || "All Materials"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-[11px] font-medium tracking-[0.18em] text-[#6E6A63] uppercase">
                  Edition Badge
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["", "Best Seller", "New"].map((b) => (
                    <button
                      key={b || "any"}
                      type="button"
                      onClick={() => setBadge(b)}
                      className={`min-h-[38px] border px-3.5 text-xs transition-colors ${
                        badge === b
                          ? "border-[#141414] bg-[#141414] text-[#F8F7F4]"
                          : "border-[#E4E1DA] bg-white text-[#191919] hover:border-[#141414]"
                      }`}
                    >
                      {b || "Any Edition"}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex min-h-[44px] cursor-pointer items-center justify-between border border-[#E4E1DA] bg-white px-4">
                <span className="text-xs font-medium text-[#141414]">In stock only</span>
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="h-4 w-4 accent-[#141414]"
                />
              </label>
            </div>

            <div className="flex gap-3 border-t border-[#E4E1DA] bg-white px-6 py-4">
              <button
                type="button"
                onClick={() => {
                  setMaterial("");
                  setBadge("");
                  setInStockOnly(false);
                }}
                className="min-h-[44px] flex-1 border border-[#E4E1DA] text-[11px] font-medium tracking-[0.16em] uppercase"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="min-h-[44px] flex-1 bg-[#141414] text-[11px] font-medium tracking-[0.16em] text-[#F8F7F4] uppercase"
              >
                Show Results
              </button>
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}
