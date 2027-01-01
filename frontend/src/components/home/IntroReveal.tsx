"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { IgnitoMark } from "@/components/ui/IgnitoMark";

const TARGET = ["I", "G", "N", "I", "T", "O"];
const GLYPHS = "IGNITORALEMSUV";

const INITIAL_SCATTER = [
  { x: -68, y: -42, r: -16 },
  { x: 58, y: -52, r: 14 },
  { x: -46, y: 46, r: 11 },
  { x: 74, y: 30, r: -13 },
  { x: -18, y: -58, r: 8 },
  { x: 42, y: 52, r: -15 },
];

type IntroSlide = {
  id: string;
  navLabel: string;
  eyebrow: string;
  titleLead: string;
  titleAccent: string;
  body: string;
  highlights?: readonly string[];
  imageUrl?: string;
  imageAlt?: string;
  ctaLabel: string;
  durationMs: number;
};

const INTRO_SLIDES: readonly IntroSlide[] = [
  {
    id: "what-we-are",
    navLabel: "What We Are",
    eyebrow: "01 / 03 · What We Are",
    titleLead: "A House of ",
    titleAccent: "Quiet Sculptural Poise",
    body: "Born between Lagos and London, IGNITO is a fine jewelry house devoted to quiet permanence. Every piece starts in hand-carved wax—shaped around natural proportion rather than fleeting trends.",
    ctaLabel: "Next: Our Craft",
    durationMs: 4800,
  },
  {
    id: "owned-by-ignito",
    navLabel: "Owned by IGNITO",
    eyebrow: "02 / 03 · Owned by IGNITO",
    titleLead: "Numbered Forms in ",
    titleAccent: "18k Gold, Sterling & Pearls",
    body: "All silhouettes—from organic open-band pearl rings and anatomical ear cuffs to hammered medallions—are designed in-house and cast in small recycled 18k gold and sterling silver editions, set with unhurried freshwater pearls and fine stones.",
    highlights: [
      "18k Recycled Gold & .925 Sterling",
      "Natural Freshwater Baroque Pearls",
      "Original Sculpted House Silhouettes",
    ],
    imageUrl: "/images/ignito/baroque-pearl-open-ring-ii.jpg",
    imageAlt: "IGNITO sculpted 18k gold open-band ring with luminous baroque pearl",
    ctaLabel: "Next: Your Lifestyle",
    durationMs: 5400,
  },
  {
    id: "your-lifestyle",
    navLabel: "Your Lifestyle",
    eyebrow: "03 / 03 · For Your Lifestyle",
    titleLead: "Effortless Elegance, ",
    titleAccent: "Distinctively Yours",
    body: "Weight-balanced curves feel natural against bare skin—shifting effortlessly from daylight studio hours to candlelight. Wear a single ear cuff or build your personal stack knowing few pieces outside the house share the same silhouette.",
    highlights: [
      "Zero-fuss everyday fit with no piercing needed on anatomical cuffs",
      "Curated signature layering without visual noise",
      "Dual-currency NGN & USD atelier service with global dispatch",
    ],
    imageUrl: "/images/ignito/monolith-ear-cuff.jpg",
    imageAlt: "IGNITO brushed sterling silver Monolith ear cuff worn effortlessly",
    ctaLabel: "Enter Storefront",
    durationMs: 6200,
  },
];

export function IntroReveal({
  replayToken = 0,
  onComplete,
}: {
  replayToken?: number;
  onComplete?: () => void;
}) {
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [autoPaused, setAutoPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [assembled, setAssembled] = useState(false);
  const [lockedCount, setLockedCount] = useState(0);
  const [displayLetters, setDisplayLetters] = useState<string[]>([
    "O",
    "T",
    "I",
    "N",
    "G",
    "I",
  ]);
  const touchStartXRef = useRef<number | null>(null);

  const finish = useCallback(() => {
    setExiting((prev) => {
      if (prev) return prev;
      try {
        window.sessionStorage.setItem("ignito_intro_seen", "1");
      } catch {
        // Ignore private-mode storage constraints.
      }
      window.setTimeout(() => {
        setVisible(false);
        setExiting(false);
        onComplete?.();
      }, 550);
      return true;
    });
  }, [onComplete]);

  const goToSlide = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(INTRO_SLIDES.length - 1, index));
    setAutoPaused(true);
    setActiveSlide(clamped);
    if (clamped > 0) {
      setDisplayLetters(TARGET);
      setLockedCount(TARGET.length);
      setAssembled(true);
    }
  }, []);

  const stepForward = useCallback(() => {
    if (activeSlide >= INTRO_SLIDES.length - 1) {
      finish();
    } else {
      goToSlide(activeSlide + 1);
    }
  }, [activeSlide, finish, goToSlide]);

  const stepBackward = useCallback(() => {
    if (activeSlide > 0) {
      goToSlide(activeSlide - 1);
    }
  }, [activeSlide, goToSlide]);

  useLayoutEffect(() => {
    if (replayToken > 0) {
      setVisible(true);
      setExiting(false);
      setActiveSlide(0);
      setAutoPaused(false);
      setAssembled(false);
      setLockedCount(0);
      return;
    }

    const params = new URLSearchParams(window.location.search);
    const forceIntro = params.get("intro") === "1";
    let seen = false;
    try {
      seen = window.sessionStorage.getItem("ignito_intro_seen") === "1";
    } catch {
      seen = false;
    }
    if (seen && !forceIntro) {
      setVisible(false);
    }
  }, [replayToken]);

  // Slide 1 brand scramble choreography
  useEffect(() => {
    if (!visible) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReducedMotion(prefersReduced);

    if (prefersReduced) {
      setDisplayLetters(TARGET);
      setLockedCount(TARGET.length);
      setAssembled(true);
      return;
    }

    const startTime = performance.now();
    const gatherDelay = 120;
    const lockBaseMs = 460;
    const lockStepMs = 150;

    const gatherTimer = window.setTimeout(() => setAssembled(true), gatherDelay);

    const scrambleInterval = window.setInterval(() => {
      const elapsed = performance.now() - startTime;
      const nextLocked = TARGET.reduce((acc, _, idx) => {
        return elapsed >= lockBaseMs + idx * lockStepMs ? acc + 1 : acc;
      }, 0);

      setLockedCount(nextLocked);
      setDisplayLetters(
        TARGET.map((ch, idx) =>
          idx < nextLocked
            ? ch
            : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
        )
      );

      if (nextLocked >= TARGET.length) {
        window.clearInterval(scrambleInterval);
      }
    }, 55);

    return () => {
      window.clearTimeout(gatherTimer);
      window.clearInterval(scrambleInterval);
    };
  }, [visible, replayToken]);

  // Gentle auto-advance across slides until user interacts
  useEffect(() => {
    if (!visible || exiting || autoPaused || reducedMotion) return;

    const duration = INTRO_SLIDES[activeSlide].durationMs;
    const timer = window.setTimeout(() => {
      if (activeSlide < INTRO_SLIDES.length - 1) {
        setActiveSlide((prev) => Math.min(prev + 1, INTRO_SLIDES.length - 1));
      } else {
        finish();
      }
    }, duration);

    return () => window.clearTimeout(timer);
  }, [visible, exiting, activeSlide, autoPaused, reducedMotion, finish]);

  // Keyboard navigation
  useEffect(() => {
    if (!visible) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        finish();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepForward();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepBackward();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible, finish, stepForward, stepBackward]);

  if (!visible) return null;

  const slide = INTRO_SLIDES[activeSlide];
  const allLocked = lockedCount >= TARGET.length;
  const isLastSlide = activeSlide === INTRO_SLIDES.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="IGNITO house introduction"
      onTouchStart={(e) => {
        touchStartXRef.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartXRef.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartXRef.current;
        touchStartXRef.current = null;
        if (dx < -45) stepForward();
        else if (dx > 45) stepBackward();
      }}
      className={`fixed inset-0 z-[100] flex flex-col justify-between overflow-y-auto bg-[#141414] px-5 py-6 text-[#F8F7F4] transition-opacity duration-700 ease-out sm:px-10 sm:py-8 ${
        exiting ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Warm champagne radial depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_38%,rgba(197,168,122,0.14)_0%,rgba(20,20,20,0)_60%)]"
      />

      {/* Top Bar: Persistent Wordmark (on slides 2-3) & Skip Action */}
      <header className="relative z-10 mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => goToSlide(0)}
          className={`font-editorial inline-flex items-center gap-2.5 text-xl tracking-[0.26em] text-[#F8F7F4] transition-opacity duration-500 ${
            activeSlide === 0 ? "pointer-events-none opacity-0" : "opacity-90 hover:opacity-100"
          }`}
        >
          <IgnitoMark tone="dark" className="h-6 w-[16px]" />
          <span>IGNITO</span>
        </button>

        <button
          type="button"
          onClick={finish}
          className="inline-flex min-h-[44px] items-center gap-2 px-4 text-[10px] font-semibold tracking-[0.22em] text-[#F8F7F4]/70 uppercase transition-colors hover:text-[#F1D89F]"
        >
          Skip Intro
        </button>
      </header>

      {/* Main Centered Stage */}
      <main className="relative z-10 mx-auto my-auto flex w-full max-w-[1160px] flex-col items-center py-6">
        {activeSlide === 0 ? (
          <div className="flex max-w-2xl flex-col items-center text-center">
            <IgnitoMark
              tone="dark"
              className={`mb-5 h-16 w-[43px] drop-shadow-[0_0_24px_rgba(216,184,120,0.28)] transition-all duration-700 sm:h-20 sm:w-[54px] ${
                assembled ? "scale-100 opacity-100" : "scale-90 opacity-60"
              }`}
            />
            <div
              aria-label="IGNITO"
              className="font-editorial flex items-center justify-center gap-3 text-[clamp(2.5rem,7vw,5.25rem)] font-bold tracking-[0.24em] select-none sm:gap-5"
            >
              {displayLetters.map((letter, idx) => {
                const scatter = INITIAL_SCATTER[idx];
                const isLocked = idx < lockedCount;
                return (
                  <span
                    key={idx}
                    className="inline-block transition-all duration-[850ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      transform: assembled
                        ? "translate3d(0px, 0px, 0px) rotate(0deg)"
                        : `translate3d(${scatter.x}px, ${scatter.y}px, 0px) rotate(${scatter.r}deg)`,
                      color: isLocked ? "#F8F7F4" : "#C5A87A",
                      opacity: assembled ? 1 : 0.65,
                    }}
                  >
                    {letter}
                  </span>
                );
              })}
            </div>

            <div
              className={`mt-5 h-[1px] bg-gradient-to-r from-transparent via-[#C5A87A] to-transparent transition-all duration-700 ease-out ${
                allLocked ? "w-48 opacity-100" : "w-0 opacity-0"
              }`}
            />

            <div
              className={`mt-6 flex flex-col items-center transition-all duration-700 ease-out ${
                allLocked ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
              }`}
            >
              <p className="inline-flex items-center gap-2.5 text-[10px] font-bold tracking-[0.28em] text-[#E6D2A8] uppercase">
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-1.5 rotate-45 bg-[#FFFFFF]"
                />
                {slide.eyebrow}
              </p>
              <h2 className="font-editorial mt-3 text-[clamp(1.75rem,3.6vw,2.9rem)] leading-tight font-semibold text-[#F8F7F4]">
                {slide.titleLead}
                <span className="text-gold-leaf italic">{slide.titleAccent}</span>
              </h2>
              <p className="mt-4 max-w-xl text-balance text-sm leading-relaxed text-[#F8F7F4]/78 sm:text-base">
                {slide.body}
              </p>

              <button
                type="button"
                onClick={stepForward}
                className="btn-gold-plaque mt-8 inline-flex min-h-[44px] items-center gap-2.5 px-7 text-[11px] font-bold tracking-[0.2em] uppercase transition-all"
              >
                {slide.ctaLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div
            key={slide.id}
            className="grid w-full items-center gap-8 lg:grid-cols-12 lg:gap-12"
          >
            <div className="flex flex-col items-start text-left lg:col-span-7">
              <p className="inline-flex items-center gap-2.5 text-[10px] font-bold tracking-[0.28em] text-[#E6D2A8] uppercase">
                <span
                  aria-hidden="true"
                  className="inline-block h-1.5 w-1.5 rotate-45 bg-[#FFFFFF]"
                />
                {slide.eyebrow}
              </p>

              <h2 className="font-editorial mt-3 text-[clamp(2rem,4vw,3.35rem)] leading-[1.06] font-semibold text-[#F8F7F4]">
                {slide.titleLead}
                <span className="text-gold-leaf italic">{slide.titleAccent}</span>
              </h2>

              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#F8F7F4]/80 sm:text-base">
                {slide.body}
              </p>

              {slide.highlights ? (
                <ul className="mt-6 grid w-full max-w-xl gap-2.5 border-t border-[#E6D2A8]/20 pt-5">
                  {slide.highlights.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-xs tracking-[0.04em] text-[#F8F7F4]/88 sm:text-sm"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 rotate-45 bg-[#D8B878]"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={stepForward}
                  className={`${
                    isLastSlide
                      ? "btn-gold-plaque"
                      : "border border-[#E6D2A8]/60 bg-[#F8F7F4]/10 text-[#F8F7F4] hover:border-[#F6E3B4] hover:bg-[#F8F7F4] hover:text-[#141414]"
                  } inline-flex min-h-[44px] items-center gap-2.5 px-7 text-[11px] font-bold tracking-[0.2em] uppercase transition-all`}
                >
                  {slide.ctaLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={stepBackward}
                  aria-label="Previous slide"
                  className="inline-flex min-h-[44px] items-center gap-2 px-4 text-[10px] font-semibold tracking-[0.2em] text-[#F8F7F4]/70 uppercase transition-colors hover:text-[#F8F7F4]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back
                </button>
              </div>
            </div>

            {slide.imageUrl ? (
              <div className="mx-auto w-full max-w-[300px] sm:max-w-[360px] lg:col-span-5 lg:max-w-[400px]">
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#191919] shadow-[0_30px_80px_rgba(0,0,0,0.65)]">
                  <img
                    src={slide.imageUrl}
                    alt={slide.imageAlt || slide.titleAccent}
                    className="h-full w-full object-cover object-center"
                  />
                  {/* Soft vignette dissolving image edges cleanly into obsidian */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_54%,rgba(20,20,20,0.72)_100%)]"
                  />
                </div>
              </div>
            ) : null}
          </div>
        )}
      </main>

      {/* Bottom Bar: 3 Chapter Progress Tabs & Prev/Next Arrows */}
      <footer className="relative z-10 mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-4 border-t border-[#F8F7F4]/10 pt-4">
        <div
          role="tablist"
          aria-label="Intro chapters"
          className="flex flex-1 flex-wrap items-center gap-4 sm:gap-7"
        >
          {INTRO_SLIDES.map((s, idx) => {
            const isCurrent = idx === activeSlide;
            const isPast = idx < activeSlide;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => goToSlide(idx)}
                className="group flex min-h-[44px] flex-col justify-center gap-1.5 text-left"
              >
                <span
                  className={`text-[10px] font-semibold tracking-[0.2em] uppercase transition-colors ${
                    isCurrent
                      ? "text-[#F1D89F]"
                      : isPast
                        ? "text-[#F8F7F4]/65"
                        : "text-[#F8F7F4]/40 group-hover:text-[#F8F7F4]/75"
                  }`}
                >
                  0{idx + 1} · {s.navLabel}
                </span>
                <span className="relative block h-[2px] w-24 overflow-hidden bg-[#F8F7F4]/15 sm:w-32">
                  {isPast || (isCurrent && (autoPaused || reducedMotion)) ? (
                    <span className="block h-full w-full bg-[#C5A87A]" />
                  ) : isCurrent ? (
                    <span
                      key={`prog-${activeSlide}`}
                      className="block h-full w-full origin-left bg-[#E6D2A8]"
                      style={{
                        animation: `introProgress ${s.durationMs}ms linear forwards`,
                      }}
                    />
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={stepBackward}
            disabled={activeSlide === 0}
            aria-label="Previous intro slide"
            className="flex h-10 w-10 items-center justify-center border border-[#F8F7F4]/20 text-[#F8F7F4] transition-colors hover:border-[#E6D2A8] disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={stepForward}
            aria-label={isLastSlide ? "Enter storefront" : "Next intro slide"}
            className="flex h-10 w-10 items-center justify-center border border-[#F8F7F4]/20 text-[#F8F7F4] transition-colors hover:border-[#E6D2A8]"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </footer>
    </div>
  );
}
