"use client";

import Link from "next/link";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { IntroReveal } from "@/components/home/IntroReveal";
import { useStore } from "@/components/providers/StoreProvider";
import { StudioArtwork } from "@/components/ui/StudioArtwork";
import { formatMoney, priceForCurrency } from "@/lib/format";
import type { HomePayload } from "@/lib/types";

export function HomeClient({ data }: { data: HomePayload }) {
  const { currency } = useStore();
  const trackRef = useRef<HTMLDivElement>(null);
  const [scrollPct, setScrollPct] = useState(55);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);

  const handleTrackScroll = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = Math.max(el.scrollWidth - el.clientWidth, 0);
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(max - el.scrollLeft > 4);
    if (max <= 0) {
      setScrollPct(100);
      return;
    }
    const visibleFraction = el.clientWidth / el.scrollWidth;
    const ratio = el.scrollLeft / max;
    const pct = Math.round((visibleFraction + (1 - visibleFraction) * ratio) * 100);
    setScrollPct(Math.max(15, Math.min(100, pct)));
  }, []);

  useEffect(() => {
    handleTrackScroll();
    window.addEventListener("resize", handleTrackScroll);
    return () => window.removeEventListener("resize", handleTrackScroll);
  }, [handleTrackScroll, data.most_coveted.length]);

  function nudgeCarousel(dir: -1 | 1) {
    const el = trackRef.current;
    if (!el) return;
    const max = Math.max(el.scrollWidth - el.clientWidth, 0);
    const step = Math.min(el.clientWidth * 0.78, 360);
    if (dir === 1) {
      const target = max - el.scrollLeft <= step * 1.35 ? max : el.scrollLeft + step;
      el.scrollTo({ left: target, behavior: "smooth" });
    } else {
      const target = el.scrollLeft <= step * 1.35 ? 0 : el.scrollLeft - step;
      el.scrollTo({ left: target, behavior: "smooth" });
    }
  }

  const spotlight = data.spotlight_ring;

  return (
    <main>
      <IntroReveal />

      {/* 1. Full-Bleed Motion Hero */}
      <section className="relative min-h-[78vh] w-full overflow-hidden bg-[#141414] sm:min-h-[86vh]">
        <div className="absolute inset-0">
          {!videoFailed ? (
            <video
              autoPlay
              muted
              loop
              playsInline
              preload="auto"
              poster="/images/ignito/hero-poster.jpg"
              onError={() => setVideoFailed(true)}
              className="h-full w-full object-cover"
              aria-label="18k gold diamond and pearl rings being set, tightened, and mirror-polished in the IGNITO studio"
            >
              <source src="/videos/ignito-hero.mp4" type="video/mp4" />
            </video>
          ) : (
            <StudioArtwork
              artworkKey="hero"
              imageUrl="/images/ignito/home-custom-design_224e6d67.jpg"
              alt="IGNITO sculptural fine jewelry campaign"
              tone="dark"
              priority
            />
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#141414]/90 via-[#141414]/45 to-transparent" />
        </div>

        <div className="relative mx-auto flex min-h-[78vh] w-full max-w-[1440px] flex-col items-center justify-end px-4 pb-5 text-center sm:min-h-[86vh] sm:px-8 sm:pb-7 lg:px-12">
          <div className="flex w-full max-w-3xl flex-col items-center">
            <p className="inline-flex items-center gap-2.5 text-[10px] font-bold tracking-[0.3em] text-[#F1D89F] uppercase">
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 rotate-45 bg-[#FFFFFF] shadow-[0_0_8px_rgba(255,255,255,0.85)]"
              />
              Lagos · London
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 rotate-45 bg-[#FFFFFF] shadow-[0_0_8px_rgba(255,255,255,0.85)]"
              />
            </p>

            <h1 className="hero-title-plaque mt-1.5">
              <span className="text-diamond-leaf">Quietly </span>
              <span className="text-gold-leaf italic">Extraordinary</span>
            </h1>

            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/category/new-arrivals"
                className="btn-gold-plaque inline-flex min-h-[40px] items-center px-6 text-[10px] font-bold tracking-[0.22em] uppercase transition-all"
              >
                New Arrivals
              </Link>
              <Link
                href="/category/all"
                className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#141414]/55 px-5 text-[10px] font-bold tracking-[0.22em] text-[#F8F7F4] uppercase backdrop-blur-sm transition-colors hover:text-[#F1D89F]"
              >
                Shop All
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Manifesto Band */}
      <section className="border-b border-[#E4E1DA] bg-[#F8F7F4] px-5 py-14 text-center sm:py-20">
        <div className="mx-auto max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.24em] text-[#8B7553] uppercase">
            The IGNITO House Ethos
          </p>
          <h2 className="section-title mt-3 text-[#141414]">
            Sculpted by Hand, Kept for Generations
          </h2>
          <p className="mt-4 text-balance text-sm leading-relaxed text-[#6E6A63] sm:text-base">
            Each form begins in hand-carved wax—balanced against warm skin, cast in small
            18k recycled gold and sterling silver editions, and anchored by freshwater pearls.
          </p>
        </div>
      </section>

      {/* 3. Dual Category Feature Split */}
      <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-10 lg:py-16">
        <div className="grid gap-6 md:grid-cols-2">
          <Link
            href="/category/necklaces"
            className="group relative block aspect-[5/6] overflow-hidden bg-[#EFEAE1] lg:aspect-auto lg:h-[600px]"
          >
            <StudioArtwork
              artworkKey="split-necklaces"
              imageUrl="/images/ignito/cat-fine-jewelry_a9c39c72.jpg"
              alt="18k gold medallions, chains, and fine sculptural staples"
              tone="warm"
              className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/72 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 text-[#F8F7F4] sm:p-10">
              <p className="text-[10px] font-semibold tracking-[0.24em] text-[#E6D2A8] uppercase">
                01 · Necklaces
              </p>
              <h3 className="font-editorial mt-2 text-3xl font-light sm:text-4xl">
                Chains & Medallions
              </h3>
              <span className="editorial-link mt-4">
                Shop Necklaces
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </Link>

          <Link
            href="/category/rings"
            className="group relative block aspect-[5/6] overflow-hidden bg-[#F3F2EE] lg:aspect-auto lg:h-[600px]"
          >
            <StudioArtwork
              artworkKey="split-rings"
              imageUrl="/images/ignito/cat-engagement-rings_d056cd2f.jpg"
              alt="Diamond solitaires and sculpted fine rings on warm satin"
              tone="warm"
              className="transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414]/68 via-transparent to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-7 text-[#F8F7F4] sm:p-10">
              <p className="text-[10px] font-semibold tracking-[0.24em] text-[#E6D2A8] uppercase">
                02 · Rings
              </p>
              <h3 className="font-editorial mt-2 text-3xl font-light sm:text-4xl">
                Statement & Solitaire Rings
              </h3>
              <span className="editorial-link mt-4">
                Shop Rings
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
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

          <div className="flex flex-wrap items-center gap-4">
            <Link
              href="/category/best-sellers"
              className="editorial-link text-[#141414]"
            >
              View All ({data.most_coveted.length})
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => nudgeCarousel(-1)}
                disabled={!canScrollLeft}
                aria-label="Scroll featured pieces left"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E4E1DA] bg-white text-[#141414] transition-colors hover:border-[#141414] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#E4E1DA]"
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
              </button>
              <button
                type="button"
                onClick={() => nudgeCarousel(1)}
                disabled={!canScrollRight}
                aria-label="Scroll featured pieces right"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E4E1DA] bg-white text-[#141414] transition-colors hover:border-[#141414] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#E4E1DA]"
              >
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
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
              <ProductCard product={product} hideBestSellerBadge />
            </div>
          ))}
        </div>

        <div className="mt-4 h-[2px] w-full overflow-hidden bg-[#E4E1DA]">
          <div
            className="h-full bg-[#8B7553] transition-all duration-200"
            style={{ width: `${scrollPct}%` }}
          />
        </div>
      </section>

      {/* 5. Golden Hour Editorial Spotlight */}
      <section className="relative overflow-hidden bg-[#141414] py-14 text-[#F8F7F4] lg:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_48%,rgba(197,168,122,0.14)_0%,rgba(20,20,20,0)_62%)]"
        />

        <div className="relative mx-auto grid max-w-[1440px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:gap-12 lg:px-12">
          <div className="lg:col-span-6">
            <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold tracking-[0.26em] text-[#E6D2A8] uppercase">
              <span
                aria-hidden="true"
                className="inline-block h-1.5 w-1.5 rotate-45 bg-[#FFFFFF] shadow-[0_0_8px_rgba(255,255,255,0.75)]"
              />
              Golden Hour Study
            </p>
            <h2 className="section-title mt-3 text-[#F8F7F4]">
              Forms shaped by{" "}
              <span className="text-gold-leaf italic">shadow and quiet radiance</span>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#F8F7F4]/76 sm:text-base">
              In low evening light, molten gold loses its hard edge and reads like silk.
              Our signature open-band ring pairs that warmth with an irregular baroque pearl
              chosen for unmistakable luster.
            </p>

            <ul className="mt-6 grid max-w-md gap-2 border-t border-[#E6D2A8]/20 pt-5 text-xs tracking-[0.05em] text-[#F8F7F4]/85">
              <li className="flex items-center gap-2.5">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#D8B878]" />
                <span>18k Recycled Gold Band</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#D8B878]" />
                <span>Individually Matched Freshwater Baroque Pearl</span>
              </li>
              <li className="flex items-center gap-2.5">
                <span aria-hidden="true" className="h-1.5 w-1.5 rotate-45 bg-[#D8B878]" />
                <span>Lost-Wax Cast Atelier Edition</span>
              </li>
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-5">
              {spotlight ? (
                <Link
                  href={`/product/${spotlight.slug}`}
                  className="btn-gold-plaque inline-flex min-h-[44px] items-center gap-2 px-7 text-[11px] font-bold tracking-[0.2em] uppercase transition-all"
                >
                  Explore Spotlight
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              ) : null}
              <Link
                href="/category/rings"
                className="editorial-link min-h-[44px] text-[#F8F7F4]"
              >
                Shop Rings
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            {spotlight ? (
              <div className="mx-auto max-w-[400px] bg-[#F8F7F4] p-5 text-[#141414] shadow-2xl sm:p-6">
                <div className="aspect-[5/6] w-full overflow-hidden bg-[#F3F2EE]">
                  <StudioArtwork
                    artworkKey={spotlight.artwork_key}
                    imageUrl={spotlight.images?.[0]?.url}
                    alt={spotlight.name}
                  />
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold tracking-[0.18em] text-[#735F41] uppercase">
                      Spotlight Piece
                    </p>
                    <h3 className="font-editorial mt-1 text-2xl font-normal text-[#141414]">
                      {spotlight.name}
                    </h3>
                  </div>
                  <span className="tabular-nums shrink-0 text-sm font-semibold text-[#141414]">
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
                <p className="mt-2.5 text-xs leading-relaxed text-[#6E6A63]">
                  {spotlight.subtitle}
                </p>
                <Link
                  href={`/product/${spotlight.slug}`}
                  className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 border border-[#141414] bg-[#141414] px-6 text-[11px] font-semibold tracking-[0.18em] text-[#F8F7F4] uppercase transition-colors hover:border-[#8B7553] hover:bg-[#8B7553]"
                >
                  See Details
                  <ArrowRight className="h-3.5 w-3.5" />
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
