# SITE.md — IGNITO Design Constitution (`stitch-loop` + `21st-dev`)

> **Brand:** IGNITO — Sculptural Fine Jewelry & Modern Heirlooms  
> **Aesthetic:** Quiet luxury, warm alabaster editorial minimalism, high-contrast serif display headings, molten 18k gold & organic baroque pearl craft.

## 1. Color Tokens

| Token | Hex | Usage |
| --- | --- | --- |
| `--color-alabaster` | `#F8F7F4` | Primary page canvas |
| `--color-studio` | `#F3F2EE` | Studio product backdrop & subtle cards |
| `--color-paper` | `#FFFFFF` | Elevated surfaces, spotlight inset card, drawers |
| `--color-obsidian` | `#141414` | Footer background, high-contrast primary buttons |
| `--color-ink` | `#191919` | Primary body & heading text |
| `--color-stone` | `#6E6A63` | Secondary copy, captions, metadata |
| `--color-champagne` | `#8B7553` | Subtle luxury accent, active rings, badges |
| `--color-hairline` | `#E4E1DA` | 1px dividers, card outlines, input underlines |
| `--color-danger` | `#8B2C2C` | Restrained editorial error feedback |
| `--color-success` | `#2E5A44` | Verified payment & in-stock indicators |

## 2. Typography

- **Display / Wordmark / Editorial Headings:** `Cormorant Garamond` (weights 300, 400, 500, 600, italic 400) via `next/font/google` with graceful Georgia/serif fallback if offline.
- **UI / Navigation / Body / Pricing:** `Plus Jakarta Sans` (weights 300, 400, 500, 600) with `tabular-nums` on every price, counter, and SKU.
- **Fluid Scale (`clamp()`):**
  - Hero Headline: `clamp(2.8rem, 6.2vw, 5.5rem)`, leading `0.98`, tracking `-0.02em`
  - Section Heading: `clamp(2rem, 3.6vw, 3.2rem)`, leading `1.08`
  - Card Title: `clamp(1.05rem, 1.4vw, 1.2rem)`
  - Micro Labels / Badges: `0.6875rem` (11px), uppercase, tracking `0.16em`

## 3. Elevation, Motion & Glassmorphism

- **Sticky Header:** `backdrop-filter: blur(14px)` over `rgba(248, 247, 244, 0.86)` with a crisp `1px solid var(--color-hairline)` bottom rule. Zero overlap between logo, currency toggle, account icon, `Cart (N)`, and mobile menu across `320px`–`4K`.
- **Micro-Interactions:** `280ms cubic-bezier(0.22, 1, 0.36, 1)` hover image zoom (`scale(1.04)`), hairline underline sweeps, drawer slide transitions.
- **Reduced Motion:** Respect `@media (prefers-reduced-motion: reduce)` by disabling transforms/smooth-scroll transitions while preserving instant state feedback.

## 4. Layout Cadence & Core Sections

1. **Sticky Glass Pill Header** → Left wordmark `IGNITO`, center editorial nav (`Shop All`, `New Arrivals`, `Rings`, `Necklaces`, `Earrings`, `About us`), right utility cluster (`NGN | USD`, Account, `Cart (N)`, Mobile Menu trigger).
2. **Full-Bleed Hero** → Centered `Quietly / Extraordinary`, subtitle `Intentionally Timeless Jewelry`, underlined `New Arrivals` CTA.
3. **Manifesto Band** → Centered serif statement with quiet brand ethos.
4. **Dual Category Feature Split** → `Chains & Pendants` → `Shop Necklaces` and `Sculptural Rings` → `Shop Rings`.
5. **Most Coveted Carousel (`The Icons of IGNITO`)** → Horizontal scroll-snap gallery, directional controls, progress track, discreet `Best Seller` / `New` badges.
6. **Golden Hour Editorial Spotlight** → Full-bleed dark monochrome atmospheric canvas with inset alabaster card (*Baroque Pearl Open Ring II*, `See Details`) and `Shop Rings` CTA.
7. **Popular Earrings & Editorial Showcase** → 3-column studio grid + macro `Earrings` link card + monochrome ear-cuff banner.
8. **Obsidian Footer (`#141414`)** → Brand lockup, Collections, Policies, and **The Inner Circle** newsletter subscription (`Email *`, marketing consent checkbox, `Subscribe`).

## 5. Studio Placeholder Media Contract

Because IGNITO launches with swappable studio placeholders, every visual surface renders through `<StudioArtwork />` using exact aspect ratios (`aspect-[4/5]`, `aspect-[3/4]`, `aspect-[16/9]`). Drop real photography into `frontend/public/images/ignito/` matching the filenames in `frontend/public/images/ignito/README.md` to upgrade automatically with zero layout shift.
