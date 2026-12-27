# IGNITO — Implementation Plan (`superpowers`)

## Phased Increments & Verification Criteria

1. **Foundation & Contracts** (`done`)
   - Write `SITE.md` (`stitch-loop`), `docs/PRD.md` (`product-requirement-craft`), `docs/PAYAZA.md`, `docker-compose.yml`, `.env.example`, and `scripts/init-local-pg.sql`.
2. **Database Schema & Seed Data**
   - Embedded PostgreSQL 18 migrations (`001_initial_schema.sql`, `002_seed_catalog.sql`): categories, products, images, dual-currency variants with strict stock `CHECK` constraints, carts, orders, snapshot items, reservations, idempotency keys, payment events, outbox events, users, refresh tokens, newsletter subscribers.
3. **Go Modular Monolith Backend**
   - Config, `pgxpool` + migration runner, `chi` router, security/CORS/rate-limit middleware.
   - `auth` (`Argon2id`, `HS256` JWT, rotating refresh cookie) + unit tests.
   - `payments` (Payaza `Base64` auth client, `X-TenantID`, HMAC-SHA512 verifier) + unit tests.
   - `catalog`, `cart`, `orders` (deadlock-free `FOR UPDATE` locking + idempotency + reaper worker), `newsletter`, `admin`.
4. **Next.js App Router Storefront & Admin**
   - Luxury design tokens (`globals.css`), `StoreProvider`, sticky glass header (overlap-free), obsidian footer + newsletter, mobile nav drawer, slide-over cart drawer.
   - Routes: `/`, `/category/[slug]`, `/product/[slug]`, `/checkout` (Payaza popup + verify flow), `/account`, `/admin`, `/about` (interactive provenance scrubber), `/policies/[slug]`.
   - Swappable studio placeholder artwork (`StudioArtwork.tsx`) + `public/images/ignito/README.md`.
5. **Verification & ECC Audit**
   - Run `go test ./...` and `go build ./...` (once Go finishes installing locally or inside Docker).
   - Run `npm run lint`, `npx tsc --noEmit`, and `npm run build` for Next.js.
   - Boot Docker Compose stack (or local Go + Next.js + PostgreSQL 18), verify live persistence, checkout concurrency, and responsive layouts (`320px`–`1920px`).
