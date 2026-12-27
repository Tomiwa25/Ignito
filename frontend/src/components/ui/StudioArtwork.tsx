"use client";

import React, { useId } from "react";

interface StudioArtworkProps {
  artworkKey: string;
  imageUrl?: string;
  alt: string;
  className?: string;
  tone?: "light" | "dark" | "warm";
  priority?: boolean;
}

/**
 * Swappable studio placeholder renderer.
 * When `imageUrl` is populated (real product photography in public/images/ignito/),
 * it renders the image cleanly with zero layout shift.
 */
export function StudioArtwork({
  artworkKey,
  imageUrl,
  alt,
  className = "",
  tone = "light",
  priority = false,
}: StudioArtworkProps) {
  const uid = useId().replace(/:/g, "");
  const goldId = `gold-${uid}`;
  const pearlId = `pearl-${uid}`;
  const silverId = `silver-${uid}`;
  const shadowId = `shadow-${uid}`;
  if (imageUrl) {
    const blend = tone === "light" ? "mix-blend-multiply" : "";
    return (
      <img
        src={imageUrl}
        alt={alt}
        className={`h-full w-full object-cover ${blend} ${className}`}
        loading={priority ? "eager" : "lazy"}
      />
    );
  }

  const bgClass =
    tone === "dark"
      ? "bg-[radial-gradient(circle_at_30%_22%,#312c26_0%,#191816_58%,#101010_100%)]"
      : tone === "warm"
      ? "bg-[radial-gradient(circle_at_68%_24%,#f4ede2_0%,#e8dfd2_52%,#dad0c2_100%)]"
      : "bg-[radial-gradient(circle_at_50%_22%,#faf8f4_0%,#f1eee7_60%,#e7e2d9_100%)]";

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative flex h-full w-full items-center justify-center overflow-hidden ${bgClass} ${className}`}
    >
      <svg
        viewBox="0 0 360 440"
        className="h-full w-full max-w-[92%] select-none transition-transform duration-500 ease-out"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E6D2A8" />
            <stop offset="42%" stopColor="#B8935B" />
            <stop offset="78%" stopColor="#8F6E3C" />
            <stop offset="100%" stopColor="#E2CA9E" />
          </linearGradient>
          <radialGradient id={pearlId} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor="#F1ECE4" />
            <stop offset="85%" stopColor="#D7CEC2" />
            <stop offset="100%" stopColor="#C1B6A7" />
          </radialGradient>
          <linearGradient id={silverId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#F6F7F8" />
            <stop offset="45%" stopColor="#BCC1C6" />
            <stop offset="80%" stopColor="#81868C" />
            <stop offset="100%" stopColor="#ECEEEF" />
          </linearGradient>
          <filter id={shadowId} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor="#141414" floodOpacity={tone === "dark" ? "0.45" : "0.14"} />
          </filter>
        </defs>

        {/* Subtle editorial frame line */}
        <rect
          x="22"
          y="22"
          width="316"
          height="396"
          fill="none"
          stroke={tone === "dark" ? "rgba(255,255,255,0.12)" : "rgba(20,20,20,0.06)"}
          strokeWidth="1"
        />

        <g filter={`url(#${shadowId})`}>
          {artworkKey === "hero" && (
            <>
              <ellipse cx="180" cy="218" rx="92" ry="120" fill="none" stroke={`url(#${goldId})`} strokeWidth="18" transform="rotate(-14 180 218)" />
              <ellipse cx="180" cy="218" rx="64" ry="86" fill="none" stroke={`url(#${silverId})`} strokeWidth="7" opacity="0.65" transform="rotate(24 180 218)" />
              <path d="M126 146 C158 106, 232 114, 240 162 C248 206, 198 258, 152 246 C112 236, 98 180, 126 146 Z" fill={`url(#${pearlId})`} />
              <circle cx="242" cy="296" r="24" fill={`url(#${pearlId})`} />
              <circle cx="122" cy="292" r="14" fill={`url(#${goldId})`} />
            </>
          )}

          {(artworkKey === "pearl-hoop" || artworkKey === "split-earrings") && (
            <>
              <path d="M118 148 C96 205, 114 276, 146 276 C178 276, 184 210, 158 144 C150 124, 126 126, 118 148 Z" fill="none" stroke={`url(#${goldId})`} strokeWidth="15" />
              <path d="M143 272 C132 292, 128 320, 144 334 C162 346, 178 322, 170 296 C164 278, 150 266, 143 272 Z" fill={`url(#${pearlId})`} />
              <path d="M214 126 C192 182, 206 250, 238 250 C270 250, 276 184, 250 118 C242 98, 218 100, 214 126 Z" fill="none" stroke={`url(#${goldId})`} strokeWidth="14" />
              <path d="M236 246 C225 266, 224 294, 240 306 C256 318, 272 294, 264 268 C258 252, 242 242, 236 246 Z" fill={`url(#${pearlId})`} />
            </>
          )}

          {artworkKey === "ear-climber" && (
            <>
              <path d="M126 300 C114 236, 142 156, 176 112" fill="none" stroke={`url(#${goldId})`} strokeWidth="16" strokeLinecap="round" />
              <path d="M126 300 C150 270, 160 218, 156 176" fill="none" stroke={`url(#${goldId})`} strokeWidth="8" strokeLinecap="round" opacity="0.7" />
              <path d="M212 316 C200 252, 228 172, 262 128" fill="none" stroke={`url(#${goldId})`} strokeWidth="16" strokeLinecap="round" />
              <circle cx="212" cy="316" r="14" fill={`url(#${goldId})`} />
              <circle cx="126" cy="300" r="14" fill={`url(#${goldId})`} />
            </>
          )}

          {artworkKey === "fluidity-stud" && (
            <>
              <path d="M122 184 C96 196, 86 240, 114 262 C142 284, 176 244, 156 204 C146 184, 134 178, 122 184 Z" fill={`url(#${goldId})`} />
              <circle cx="236" cy="222" r="46" fill={`url(#${goldId})`} />
              <circle cx="236" cy="222" r="28" fill="#181716" />
              <ellipse cx="226" cy="210" rx="8" ry="5" fill="#4D4A45" opacity="0.55" transform="rotate(-24 226 210)" />
            </>
          )}

          {(artworkKey === "pearl-ring" || artworkKey === "split-rings") && (
            <>
              <ellipse cx="180" cy="252" rx="92" ry="62" fill="none" stroke={`url(#${goldId})`} strokeWidth="18" />
              <path d="M104 206 C100 176, 138 156, 166 174 C194 192, 186 232, 150 236 C122 240, 108 228, 104 206 Z" fill={`url(#${pearlId})`} />
              <circle cx="246" cy="194" r="19" fill={`url(#${goldId})`} />
            </>
          )}

          {artworkKey === "signet-ring" && (
            <>
              <ellipse cx="180" cy="242" rx="88" ry="74" fill="none" stroke={`url(#${goldId})`} strokeWidth="26" />
              <ellipse cx="180" cy="166" rx="58" ry="30" fill={`url(#${goldId})`} />
              <ellipse cx="180" cy="162" rx="34" ry="13" fill="#F2E2BF" opacity="0.5" />
            </>
          )}

          {artworkKey === "wrap-ring" && (
            <>
              <ellipse cx="174" cy="218" rx="84" ry="50" fill="none" stroke={`url(#${silverId})`} strokeWidth="15" transform="rotate(-18 174 218)" />
              <ellipse cx="188" cy="248" rx="82" ry="48" fill="none" stroke={`url(#${silverId})`} strokeWidth="13" transform="rotate(14 188 248)" />
            </>
          )}

          {(artworkKey === "solis-pendant" || artworkKey === "split-necklaces") && (
            <>
              <path d="M98 62 C112 200, 148 258, 180 264 C212 258, 248 200, 262 62" fill="none" stroke={`url(#${goldId})`} strokeWidth="4.5" />
              <path d="M180 250 C160 282, 152 332, 180 344 C208 332, 200 282, 180 250 Z" fill={`url(#${goldId})`} />
              <ellipse cx="172" cy="306" rx="6" ry="16" fill="#F4E5C7" opacity="0.65" />
            </>
          )}

          {artworkKey === "collar-chain" && (
            <>
              <path d="M68 124 C74 252, 128 310, 180 310 C232 310, 286 252, 292 124" fill="none" stroke={`url(#${goldId})`} strokeWidth="20" strokeLinecap="round" />
              <path d="M88 126 C94 234, 138 286, 180 286 C222 286, 266 234, 272 126" fill="none" stroke="#F6E9CE" strokeWidth="3" opacity="0.55" />
            </>
          )}

          {artworkKey === "pearl-strand" && (
            <>
              {[
                [98, 124, 14], [108, 160, 16], [122, 198, 15], [142, 234, 17],
                [172, 258, 20], [206, 254, 18], [234, 228, 16], [250, 192, 15],
                [260, 154, 15], [268, 118, 14],
              ].map(([cx, cy, r], i) => (
                <circle key={i} cx={cx} cy={cy} r={r} fill={`url(#${pearlId})`} />
              ))}
              <rect x="160" y="294" width="40" height="8" rx="4" fill={`url(#${goldId})`} />
              <circle cx="180" cy="284" r="14" fill="none" stroke={`url(#${goldId})`} strokeWidth="5" />
            </>
          )}

          {artworkKey === "ear-cuff" && (
            <>
              <path d="M236 160 C168 134, 108 176, 114 238 C120 300, 188 320, 240 282" fill="none" stroke={`url(#${silverId})`} strokeWidth="28" strokeLinecap="round" />
              <path d="M232 184 C180 168, 138 198, 142 238 C146 276, 192 292, 234 268" fill="none" stroke="#FFFFFF" strokeWidth="4" opacity="0.45" strokeLinecap="round" />
            </>
          )}
        </g>

        <text
          x="180"
          y="394"
          textAnchor="middle"
          fontSize="9"
          letterSpacing="3.5"
          fill={tone === "dark" ? "rgba(248,247,244,0.38)" : "rgba(25,25,25,0.34)"}
          style={{ fontFamily: "var(--font-sans)" }}
        >
          IGNITO STUDIO ARCHIVE
        </text>
      </svg>
    </div>
  );
}
