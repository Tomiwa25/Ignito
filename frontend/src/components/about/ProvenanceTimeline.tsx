"use client";

import React, { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

const CHAPTERS = [
  {
    step: "01",
    title: "Hand-Carved Wax",
    detail:
      "Every IGNITO piece begins in soft jeweler's wax rather than rigid CAD geometry—allowing thumb pressure and curved blades to capture organic asymmetry.",
    origin: "Lagos Design Studio",
  },
  {
    step: "02",
    title: "Recycled Precious Metal",
    detail:
      "We cast in certified recycled 18k gold vermeil and solid 925 sterling silver, honoring both heirloom longevity and responsible sourcing.",
    origin: "Small-Batch Foundry",
  },
  {
    step: "03",
    title: "Baroque Pearl Selection",
    detail:
      "Freshwater pearls are sorted strictly under diffused daylight for nacre depth and natural curve—pairing mismatched pieces that converse rather than mirror.",
    origin: "Ethically Cultured Lots",
  },
  {
    step: "04",
    title: "Three-Stage Finish",
    detail:
      "Each clasp, bezel, and open band is hand-sanded, satin-balanced inside for comfort, and mirror-burnished before receiving its studio hallmark.",
    origin: "Atelier Inspection",
  },
];

export function ProvenanceTimeline() {
  const [index, setIndex] = useState(0);
  const current = CHAPTERS[index];

  return (
    <div className="border border-[#E4E1DA] bg-white p-6 sm:p-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-[11px] font-medium tracking-[0.2em] text-[#8B7553] uppercase">
          Chapter {current.step} · {current.origin}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
            disabled={index === 0}
            aria-label="Previous chapter"
            className="flex h-10 w-10 items-center justify-center border border-[#E4E1DA] disabled:opacity-35"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIndex((i) => Math.min(CHAPTERS.length - 1, i + 1))}
            disabled={index === CHAPTERS.length - 1}
            aria-label="Next chapter"
            className="flex h-10 w-10 items-center justify-center border border-[#E4E1DA] disabled:opacity-35"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <h3 className="font-editorial mt-6 text-3xl font-light text-[#141414] sm:text-4xl">
        {current.title}
      </h3>
      <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#6E6A63] sm:text-base">
        {current.detail}
      </p>

      <div className="mt-8 grid grid-cols-4 gap-2">
        {CHAPTERS.map((c, idx) => (
          <button
            key={c.step}
            type="button"
            onClick={() => setIndex(idx)}
            className="text-left"
          >
            <div
              className={`h-[2px] w-full transition-colors ${
                idx <= index ? "bg-[#141414]" : "bg-[#E4E1DA]"
              }`}
            />
            <span className="mt-2 block text-[10px] tracking-[0.16em] text-[#6E6A63] uppercase">
              {c.step}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
