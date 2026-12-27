"use client";

import Link from "next/link";
import React, { useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { useStore } from "@/components/providers/StoreProvider";
import { StudioArtwork } from "@/components/ui/StudioArtwork";
import { formatMoney, priceForCurrency } from "@/lib/format";
import type { HomePayload } from "@/lib/types";

export function HomeClient({ data }: { data: HomePayload }) {
  const { currency } = useStore();
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollPct, setScrollPct] = useState(25);

  function handleTrackScroll() {
    const el = trackRef.current;
    if (!el) return;
    const max = Math.max(el.scrollWidth - el.clientWidth, 1);
    setScrollPct(Math.max(15, Math.min(100, Math.round((el.scrollLeft / max) * 100) || 15)));
  }

  function nudgeCarousel(dir: -1 | 1) {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.min(el.clientWidth * 0.78, 360), behavior: "smooth" });
  }

  const spotlight = data.spotlight_ring;

  return (
    <main>
      {/* 1. Full-Bleed Hero */}
      <section className="relative min-h-[78vh] w-full overflow-hidden bg-[#1D1B18] sm:min-h-[84vh]">
        <div className="absolute inset-0">
          <StudioArtwork
            artworkKey="hero"
            imageUrl="/images/ignito/home-custom-design_224e6d67.jpg"
            alt="IGNITO sculptural fine jewelry campaign"
            tone="dark"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#141414]/55 via-[#141414]/45 to-[#141414]/70" />
        </div>

        <div className="relative mx-auto flex min-h-[78vh] max-w-[1440px] flex-col items-center justify-center px-5 text-center text-[#F8F7F4] sm:min-h-[84vh]">
          <p className="mb-5 text-[11px] font-medium tracking-[0.26em] text-[#E6D2A8] uppercase">
            Lagos · London · Global Courier
          </p>
          <h1 className="hero-title">
            Quietly
            <br />
            <span className="italic">Extraordinary</span>
          </h1>
          <p className="mt-5 max-w-md text-sm tracking-[0.06em] text-[#F8F7F4]/85 sm:text-base">
            Intentionally Timeless Jewelry
          </p>
          <Link
            href="/category/new-arrivals"
            className="editorial-link mt-9 min-h-[44px] text-[#F8F7F4]"
          >
            New Arrivals
          </Link>
        </div>
      </section>

      {/* 2. Manifesto Band */}
      <section className="border-b border-[#E4E1DA] bg-[#F8F7F4] px-5 py-20 text-center sm:py-28">
        <div className="mx-auto max-w-2xl">
          <p className="text-[11px] font-medium tracking-[0.24em] text-[#8B7553] uppercase">
            The IGNITO House Ethos
          </p>
          <h2 className="section-title mt-4 text-[#141414]">
            Intentionally Timeless Jewelry
          </h2>
          <p className="mt-5 text-sm leading-relaxed text-[#6E6A63] sm:text-base">
            Each form begins in hand-carved wax—balanced against the warmth of skin,
            cast in small recycled 18k gold and sterling silver editions, and anchored by
            unhurried freshwater pearls.
          </p>
        </div>
      </section>

      {/* 3. Dual Category Feature Split */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
        <div className="grid gap-6 md:grid-cols-2">
          <Link
            href="/category/necklaces"
            className="group relative block aspect-[4/5] overflow-hidden bg-[#EFEAE1]"
          >
            <StudioArtwork
              artworkKey="split-necklaces"
              imageUrl="/images/ignito/cat-fine-jewelry_a9c39c72.jpg"
              alt="Chains and pendants sculpted in 18k gold"
              tone="warm"
              className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/65 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 text-[#F8F7F4] sm:p-10">
              <h3 className="font-editorial text-3xl font-light sm:text-4xl">
                Chains & Pendants
              </h3>
              <span className="editorial-link mt-4">Shop Necklaces</span>
            </div>
          </Link>

          <Link
            href="/category/rings"
            className="group relative block aspect-[4/5] overflow-hidden bg-[#F3F2EE]"
          >
            <StudioArtwork
              artworkKey="split-rings"
              imageUrl="/images/ignito/cat-engagement-rings_d056cd2f.jpg"
              alt="Sculptural open rings and signet bands"
              tone="warm"
              className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/60 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 text-[#F8F7F4] sm:p-10">
              <h3 className="font-editorial text-3xl font-light sm:text-4xl">
                Sculptural Rings
              </h3>
              <span className="editorial-link mt-4">Shop Rings</span>
            </div>
          </Link>
        </div>
      </section>

      {/* 4. Most Coveted Carousel */}
      <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-10 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.22em] text-[#8B7553] uppercase">
              Most Coveted
            </p>
            <h2 className="section-title mt-2 text-[#141414]">
              The Icons of IGNITO
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => nudgeCarousel(-1)}
              aria-label="Scroll featured pieces left"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E4E1DA] bg-white text-[#141414] transition-colors hover:border-[#141414]"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => nudgeCarousel(1)}
              aria-label="Scroll featured pieces right"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E4E1DA] bg-white text-[#141414] transition-colors hover:border-[#141414]"
            >
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4"
        >
          {data.most_coveted.map((product) => (
            <div
              key={product.id}
              className="w-[78vw] max-w-[340px] shrink-0 snap-start sm:w-[44vw] lg:w-[30vw]"
            >
              <ProductCard product={product} />
            </div>
          ))}
        </div>

        <div className="mt-4 h-[2px] w-full overflow-hidden bg-[#E4E1DA]">
          <div
            className="h-full bg-[#141414] transition-all duration-200"
            style={{ width: `${scrollPct}%` }}
          />
        </div>
      </section>

      {/* 5. Golden Hour Editorial Spotlight */}
      <section className="relative overflow-hidden bg-[#141414] py-20 text-[#F8F7F4] lg:py-28">
        <div className="mx-auto grid max-w-[1440px] items-center gap-12 px-5 sm:px-8 lg:grid-cols-12 lg:px-12">
          <div className="lg:col-span-6">
            <p className="text-[11px] font-medium tracking-[0.24em] text-[#E6D2A8] uppercase">
              Golden Hour Study
            </p>
            <h2 className="section-title mt-4 text-[#F8F7F4]">
              Forms shaped by shadow and quiet radiance
            </h2>
            <p className="mt-5 max-w-lg text-sm leading-relaxed text-[#F8F7F4]/72 sm:text-base">
              In low evening light, molten gold loses its hard edge and reads like silk.
              Our signature open-band ring pairs that warmth with an irregular baroque pearl
              chosen for unmistakable luster.
            </p>
            <Link
              href="/category/rings"
              className="editorial-link mt-8 min-h-[44px] text-[#F8F7F4]"
            >
              Shop Rings
            </Link>
          </div>

          <div className="lg:col-span-6">
            {spotlight ? (
              <div className="mx-auto max-w-md bg-[#F8F7F4] p-5 text-[#141414] shadow-2xl sm:p-7">
                <div className="aspect-[4/5] w-full overflow-hidden bg-[#F3F2EE]">
                  <StudioArtwork
                    artworkKey={spotlight.artwork_key}
                    imageUrl={spotlight.images?.[0]?.url}
                    alt={spotlight.name}
                  />
                </div>
                <div className="mt-5 flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[10px] tracking-[0.18em] text-[#8B7553] uppercase">
                      Spotlight Piece
                    </p>
                    <h3 className="font-editorial mt-1 text-2xl font-light text-[#141414]">
                      {spotlight.name}
                    </h3>
                  </div>
                  <span className="tabular-nums pt-5 text-sm font-medium text-[#141414]">
                    {formatMoney(
                      priceForCurrency(
                        spotlight.base_price_ngn_kobo,
                        spotlight.base_price_usd_cents,
                        currency
                      ),
                      currency
                    )}
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#6E6A63]">
                  {spotlight.subtitle}
                </p>
                <Link
                  href={`/product/${spotlight.slug}`}
                  className="mt-5 flex min-h-[44px] w-full items-center justify-center border border-[#141414] px-6 text-[11px] font-medium tracking-[0.18em] text-[#141414] uppercase transition-colors hover:bg-[#141414] hover:text-[#F8F7F4]"
                >
                  See Details
                </Link>
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* 6. Popular Earrings Grid */}
      <section className="mx-auto max-w-[1440px] px-4 py-16 sm:px-6 lg:px-10 lg:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-medium tracking-[0.22em] text-[#8B7553] uppercase">
              Curated Edit
            </p>
            <h2 className="section-title mt-2 text-[#141414]">Popular Earrings</h2>
          </div>
          <Link href="/category/earrings" className="editorial-link text-[#141414]">
            View All Earrings
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {data.popular_earrings.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 7. Monochrome Ear-Cuff Banner */}
      <section className="border-t border-[#E4E1DA] bg-[#F3F2EE]">
        <div className="mx-auto grid max-w-[1440px] items-center lg:grid-cols-2">
          <div className="aspect-[16/11] w-full overflow-hidden bg-[#1D1D1D] lg:aspect-auto lg:h-[520px]">
            <StudioArtwork
              artworkKey="ear-cuff"
              imageUrl="/images/ignito/monolith-ear-cuff.jpg"
              alt="Brushed sterling silver Monolith ear cuff study"
              tone="dark"
              className="object-center"
            />
          </div>
          <div className="px-6 py-16 sm:px-12 lg:px-16">
            <p className="text-[11px] font-medium tracking-[0.22em] text-[#6E6A63] uppercase">
              Studio Study · 04
            </p>
            <h2 className="section-title mt-3 text-[#141414]">
              Minimal tension, zero piercing required
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#6E6A63]">
              The Monolith Ear Cuff balances sculptural volume against an anatomical inner
              curve so it sits effortlessly from morning studio hours into evening.
            </p>
            <Link
              href="/product/monolith-ear-cuff"
              className="mt-8 inline-flex min-h-[44px] items-center justify-center border border-[#141414] bg-[#141414] px-8 text-[11px] font-medium tracking-[0.18em] text-[#F8F7F4] uppercase transition-colors hover:bg-transparent hover:text-[#141414]"
            >
              Discover Monolith
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
