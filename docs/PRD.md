# IGNITO — Product Requirements Document (`product-requirement-craft`)

> **Readiness Score:** 🟢 **Green (Production-Ready Blueprint)**  
> **All 3 questioning layers resolved on 2026-12-27.**

---

## Tier 1: Problem Framing (Why?)

- **Core Problem:** Independent sculptural jewelry labels need a quiet-luxury DTC storefront that preserves editorial atmosphere while delivering rock-solid transactional correctness (no double-selling limited editions, accurate multi-currency pricing, and verified Payaza payment settlement).
- **Primary User Archetypes:**
  1. **Design-Conscious Shopper (Mobile & Desktop):** Discovers sculptural pieces via editorial storytelling, switches currency (`NGN` / `USD`), inspects provenance/sizing, adds to bag, and pays via Payaza (card or bank transfer).
  2. **Returning Collector:** Signs in, tracks order fulfillment status, and reviews receipts whose prices never mutate when catalog pricing changes.
  3. **Atelier Administrator (`/admin`):** Adjusts stock counts, creates/edits products, toggles edition badges, and advances order fulfillment states.
- **North Star Success Metrics:**
  - Checkout reliability: **0%** oversold SKUs under concurrent checkout attempts.
  - Payment integrity: **100%** of orders marked `paid` verified server-side via Payaza query or HMAC-SHA512 webhook.
  - Responsive polish: Zero horizontal overflow and zero header collisions from `320px` to `1920px+`.
- **Explicit Non-Goals (MVP):** Marketplace multi-vendor payouts, live FX rate scraping, custom direct card form handling (PCI SAQ-D), and real-time courier GPS tracking.

---

## Tier 2: Solution Requirements Document (What?)

- **Architecture:** Modular Go monolith (`chi` + `pgx/v5`) + Next.js App Router (TypeScript + Tailwind CSS v4) + PostgreSQL 18, packaged for local **Docker Compose** and compatible with local PostgreSQL 18 via `DATABASE_URL`.
- **Dual Currency:** Curated per-variant integer prices stored separately as `price_ngn_kobo` (default) and `price_usd_cents`. Server strictly enforces pricing and shipping thresholds on checkout.
- **Payments:** Payaza Web Checkout v2 popup SDK (`connection_mode: "Test" | "Live"`) paired with Go server-side verification (`Authorization: Payaza <base64>`, `X-TenantID: test|live`) and HMAC-SHA512 raw-body webhook handler (`x-payaza-signature`).
- **Auth:** Built-in Go authentication with `Argon2id` password hashing, short-lived `HS256` JWT access tokens, and rotating `HttpOnly`, `SameSite=Lax` refresh cookies.
- **Media:** Clean, swappable studio placeholder artwork (`StudioArtwork`) matching exact final photography aspect ratios under `frontend/public/images/ignito/`.
- **Admin Scope:** Protected RBAC (`role = 'admin'`) `/admin` console for catalog management, stock updates, and order state transitions.

---

## Tier 3: Functional Specifications & Acceptance Criteria (How?)

### 1. Catalog, Search & Currency Switching
- **Given** a shopper visits `/` or `/category/[slug]`, **When** they toggle `NGN` ↔ `USD`, **Then** all displayed prices, shipping thresholds, and cart totals re-render using server-authoritative minor units without floating-point drift, persisted safely in `localStorage` (`try/catch`).
- **Given** a shopper opens the Filter Drawer on `/category/earrings`, **When** they filter by material (`18k Gold`, `Baroque Pearl`, `Sterling Silver`), badge (`Best Seller`, `New`), price ceiling, or in-stock status and choose sort (`Recommended`, `Price: Low to High`, `Price: High to Low`, `Newest`), **Then** results and the product count update from PostgreSQL.

### 2. Product Detail & Provenance
- **Given** a shopper opens `/product/[slug]`, **When** they choose a ring size or metal finish chip, **Then** SKU, live available stock (`stock_quantity - reserved_quantity`), and price update immediately, and `Add to Cart` persists the line item to the backend cart (or falls back gracefully with an error toast if offline).

### 3. Cart Drawer & Checkout (Anti-Oversell)
- **Given** a shopper clicks `Proceed to Checkout`, **When** the client sends `POST /api/v1/checkout` with an `Idempotency-Key` header, **Then** the Go backend opens a PostgreSQL transaction, checks `idempotency_keys`, locks selected `product_variants` in ascending UUID order via `SELECT ... FOR UPDATE`, rejects insufficient inventory with `409 Conflict`, reserves stock for 30 minutes, snapshots immutable `order_items`, emits an `outbox_events` record, and returns the generated `transaction_reference` for Payaza Checkout.

### 4. Payaza Verification & Webhook Settlement
- **Given** Payaza completes a checkout transaction, **When** Payaza sends `POST /api/v1/payments/webhook/payaza`, **Then** the backend reads raw bytes, verifies `x-payaza-signature` with HMAC-SHA512 (`hmac.Equal`), deduplicates in `payment_events`, verifies `amount` and `currency` match the order, marks the order `paid`, converts `reserved_quantity` to decremented `stock_quantity`, and returns `200 OK`.
- **Given** the webhook is delayed, **When** the checkout page triggers `POST /api/v1/payments/verify/{reference}`, **Then** the backend queries Payaza's transaction query API directly and applies the same idempotent settlement logic.

### 5. Auth, Customer Orders & `/admin`
- **Given** a guest with items in their cart signs in or registers, **Then** guest cart items merge atomically into their user cart.
- **Given** an authenticated `admin` opens `/admin`, **Then** they can view revenue/order summaries, create or edit products and stock levels, and update order statuses (`paid` → `processing` → `shipped` → `delivered` / `cancelled` with inventory release).

### 6. Accessibility, Resilience & Empty States (`ecc`)
- Semantic landmarks (`header`, `main`, `section`, `aside`, `footer`, `nav`), `44px+` touch targets, `:focus-visible` outlines, `Escape` / backdrop-click / focus-trapped drawers, `prefers-reduced-motion` support, and graceful handling if Google Fonts or Payaza CDN scripts are blocked.

---

## Multi-Role Post-Generation Review

| Lens | Assessment |
| --- | --- |
| **Product** | Clear high-AOV DTC journey with dual-currency pricing tailored for Nigerian & international buyers (`NGN` default + `USD`), zero fake payment flows, and practical `/admin` operations in MVP. |
| **Design** | Cohesive `SITE.md` constitution preserves ÈRICE-inspired alabaster minimalism while fixing narrow-viewport header overlap and delivering swappable studio placeholders with zero CLS. |
| **Engineering** | Modular Go monolith prioritizes ACID row-locked inventory, raw-body HMAC-SHA512 webhook security, embedded migrations, and single-command Docker Compose startup with clean native PostgreSQL 18 compatibility. |
