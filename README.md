# IGNITO — Sculptural Fine Jewelry Platform

Full-stack luxury DTC jewelry storefront and order management platform built with:
- **Backend:** Go (`chi` + `pgx/v5` + `Argon2id` + `JWT` + embedded migrations + Payaza verification/webhooks)
- **Frontend:** Next.js App Router (TypeScript + Tailwind CSS v4 + dual-currency `NGN` / `USD` + Payaza Web Checkout v2)
- **Database:** PostgreSQL 18

See [SITE.md](./SITE.md), [docs/PRD.md](./docs/PRD.md), [docs/PLAN.md](./docs/PLAN.md), and [docs/PAYAZA.md](./docs/PAYAZA.md).

## Quickstart — Docker Compose (Recommended)

1. Ensure **Docker Desktop** is running.
2. Copy `.env.example` to `.env` and fill in your secrets (including optional Payaza Test Mode keys):
   ```powershell
   Copy-Item .env.example .env
   ```
3. Boot PostgreSQL 18, Go API (with automatic embedded migrations & catalog seed), and Next.js:
   ```powershell
   docker compose up --build
   ```
4. Open:
   - Storefront: `http://localhost:3000`
   - Admin console: `http://localhost:3000/admin` (sign in with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` configured in `.env`)
   - API health: `http://localhost:8080/api/v1/readyz`

## Quickstart — Local Native PostgreSQL 18 + Go + Next.js

1. Run [scripts/init-local-pg.sql](./scripts/init-local-pg.sql) inside **pgAdmin** or **SQL Shell (`psql`)** to create the lowercase `ignito` database and `ignito_app` role (replace the placeholder password).
2. Configure `backend/.env` (from `.env.example`) with your local `DATABASE_URL` and `JWT_SECRET`, then:
   ```powershell
   cd backend
   go mod tidy
   go run ./cmd/api
   ```
3. In a second terminal, configure `frontend/.env.local` and run:
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
