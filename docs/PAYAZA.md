# Payaza Test & Live Integration Guide

Verified against official Payaza developer documentation (`payaza.africa`).

## 1. Obtaining Sandbox / Test API Keys
1. Sign in at `https://business.payaza.africa` (you can use Test Mode even while KYB verification is pending).
2. Open **Settings → Developers**.
3. Switch to **Test Mode** and click **Generate Keys**.
4. Copy your **Public Key** (`PZ78-PKTEST-...`) and **Secret Key** (`PZ78-SKTEST-...`) into your local `.env` (never commit keys or paste secrets into chat):
   - `NEXT_PUBLIC_PAYAZA_PUBLIC_KEY` and `PAYAZA_PUBLIC_KEY` = Public Key (`PZ78-PKTEST-...`)
   - `PAYAZA_SECRET_KEY` = Secret Key (`PZ78-SKTEST-...`, used for HMAC-SHA512 webhook signature verification)
   - `PAYAZA_API_KEY` = *Optional* (if left blank, the Go backend automatically Base64-encodes `PAYAZA_PUBLIC_KEY` for REST calls as documented by Payaza's transaction-query API)
   - `PAYAZA_TENANT_ID=test` (`live` when switching to production)
   - `NEXT_PUBLIC_PAYAZA_MODE=Test` (`Live` in production)

## 2. Authentication Rules (Implemented in `backend/internal/payments/payaza.go`)
- **Base URL:** `https://api.payaza.africa/live` *(the `/live` path segment stays fixed; `X-TenantID: test` switches to sandbox).*
- **REST Headers:**
  - `Authorization: Payaza <base64-encoded-api-key>`
  - `X-TenantID: test` (or `live`)
  - `X-ProductID: app`
- **Web Checkout SDK:** `https://checkout-v2.payaza.africa/js/v1/bundle.js` configured with `connection_mode: "Test"` and `merchant_key: NEXT_PUBLIC_PAYAZA_PUBLIC_KEY`.

## 3. Webhook Verification
Configure your Payaza Dashboard webhook URL to point to:
`https://<your-domain-or-tunnel>/api/v1/payments/webhook/payaza`

- Header: `x-payaza-signature`
- Algorithm: **HMAC-SHA512** over the **raw** POST body bytes using `PAYAZA_SECRET_KEY`.
- The Go handler enforces a 1 MB body cap, constant-time comparison, `payment_events` idempotency, and strict `amount` + `currency` matching against the database order before fulfilling inventory.

## 4. Official Payaza Test Cards

| Card | Number | 3DS | CVV |
| --- | --- | --- | --- |
| Visa | `4508750015741019` | Yes | `100` |
| Mastercard | `5123450000000008` | Yes | `100` |
| Mastercard | `5111111111111118` | No | `100` |

**Expiry date controls the simulated outcome:**
- `01/39` → Approved
- `05/39` → Declined
- `04/27` → Expired card
- `08/28` → Timed out
- `01/37` → Acquirer system error
- `02/37` → Unspecified failure
- `05/37` → Unknown error

## 5. Multi-Currency Note
`NGN` works out of the box in Nigerian merchant accounts. Live `USD` collections require multi-currency settlement to be enabled on your Payaza merchant profile.
