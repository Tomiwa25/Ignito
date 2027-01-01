import React, { useId } from "react";

/**
 * Vector hallmark crest for IGNITO ("Faceted Starburst Signet Crest"):
 * elongated chamfered octagonal double bezel with a four-point compass starburst
 * and central vertical seam line.
 */
export function IgnitoMark({
  tone = "light",
  className = "h-7 w-5",
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  const gradId = useId();
  const isDarkSurface = tone === "dark";

  return (
    <svg
      viewBox="0 0 64 96"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="8"
          y1="4"
          x2="56"
          y2="92"
          gradientUnits="userSpaceOnUse"
        >
          {isDarkSurface ? (
            <>
              <stop offset="0%" stopColor="#FFF4D2" />
              <stop offset="45%" stopColor="#E6C67E" />
              <stop offset="100%" stopColor="#B48C42" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#9C8052" />
              <stop offset="50%" stopColor="#6D5734" />
              <stop offset="100%" stopColor="#3B3123" />
            </>
          )}
        </linearGradient>
      </defs>

      {/* Outer & inner chamfered octagonal hallmark bezel */}
      <polygon
        points="14,4 50,4 60,14 60,82 50,92 14,92 4,82 4,14"
        stroke={`url(#${gradId})`}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <polygon
        points="16.5,8 47.5,8 56,16.5 56,79.5 47.5,88 16.5,88 8,79.5 8,16.5"
        stroke={`url(#${gradId})`}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Bevel corner facet lines */}
      <line x1="14" y1="4" x2="16.5" y2="8" stroke={`url(#${gradId})`} strokeWidth="1.4" />
      <line x1="50" y1="4" x2="47.5" y2="8" stroke={`url(#${gradId})`} strokeWidth="1.4" />
      <line x1="60" y1="14" x2="56" y2="16.5" stroke={`url(#${gradId})`} strokeWidth="1.4" />
      <line x1="60" y1="82" x2="56" y2="79.5" stroke={`url(#${gradId})`} strokeWidth="1.4" />
      <line x1="50" y1="92" x2="47.5" y2="88" stroke={`url(#${gradId})`} strokeWidth="1.4" />
      <line x1="14" y1="92" x2="16.5" y2="88" stroke={`url(#${gradId})`} strokeWidth="1.4" />
      <line x1="4" y1="82" x2="8" y2="79.5" stroke={`url(#${gradId})`} strokeWidth="1.4" />
      <line x1="4" y1="14" x2="8" y2="16.5" stroke={`url(#${gradId})`} strokeWidth="1.4" />

      {/* Central vertical piercing seam line */}
      <line
        x1="32"
        y1="8"
        x2="32"
        y2="88"
        stroke={`url(#${gradId})`}
        strokeWidth="1.6"
      />

      {/* Elongated 4-point faceted compass diamond starburst */}
      <polygon
        points="32,25 36.2,44 50,48 36.2,52 32,71 27.8,52 14,48 27.8,44"
        fill={isDarkSurface ? "#141414" : "#F8F7F4"}
        stroke={`url(#${gradId})`}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <line x1="14" y1="48" x2="50" y2="48" stroke={`url(#${gradId})`} strokeWidth="1.5" />
      <line x1="32" y1="25" x2="32" y2="71" stroke={`url(#${gradId})`} strokeWidth="1.5" />
      <line
        x1="27.8"
        y1="44"
        x2="36.2"
        y2="52"
        stroke={`url(#${gradId})`}
        strokeWidth="1.15"
        opacity="0.7"
      />
      <line
        x1="36.2"
        y1="44"
        x2="27.8"
        y2="52"
        stroke={`url(#${gradId})`}
        strokeWidth="1.15"
        opacity="0.7"
      />
    </svg>
  );
}
