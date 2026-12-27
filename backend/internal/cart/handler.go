package cart

import (
	"context"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/ignito/backend/internal/auth"
	"github.com/ignito/backend/internal/httpx"
	"github.com/ignito/backend/internal/models"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Handler struct {
	pool         *pgxpool.Pool
	cookieSecure bool
}

func NewHandler(pool *pgxpool.Pool, cookieSecure bool) *Handler {
	return &Handler{pool: pool, cookieSecure: cookieSecure}
}

func (h *Handler) GetCart(w http.ResponseWriter, r *http.Request) {
	currency := requestedCurrency(r)
	cartID, _, err := h.resolveOrCreateCart(w, r, currency, false)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not load cart.")
		return
	}
	if cartID == uuid.Nil {
		_, freeAbove := models.ComputeShippingMinor(currency, 0)
		httpx.WriteJSON(w, http.StatusOK, models.Cart{
			Currency:      currency,
			Items:         []models.CartItem{},
			FreeShipAbove: freeAbove,
		})
		return
	}
	cart, err := h.loadCart(r.Context(), cartID, currency)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not load cart.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, cart)
}

type addItemRequest struct {
	VariantID string `json:"variant_id"`
	Quantity  int    `json:"quantity"`
}

func (h *Handler) AddItem(w http.ResponseWriter, r *http.Request) {
	var req addItemRequest
	if err := httpx.DecodeJSON(w, r, &req, 32<<10); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_json", "Invalid cart item request.")
		return
	}
	variantID, err := uuid.Parse(strings.TrimSpace(req.VariantID))
	if err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_variant", "Invalid product variant.")
		return
	}
	if req.Quantity <= 0 || req.Quantity > 20 {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_quantity", "Quantity must be between 1 and 20.")
		return
	}

	var available int
	err = h.pool.QueryRow(r.Context(), `
		SELECT GREATEST(stock_quantity - reserved_quantity, 0)
		FROM product_variants pv
		JOIN products p ON p.id = pv.product_id
		WHERE pv.id = $1 AND p.status = 'active'
	`, variantID).Scan(&available)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httpx.WriteError(w, http.StatusNotFound, "variant_not_found", "Selected piece is no longer available.")
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not verify inventory.")
		return
	}
	if available < req.Quantity {
		httpx.WriteError(w, http.StatusConflict, "out_of_stock", "Insufficient pieces remaining in stock.")
		return
	}

	currency := requestedCurrency(r)
	cartID, _, err := h.resolveOrCreateCart(w, r, currency, true)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not update cart.")
		return
	}

	var existingQty int
	_ = h.pool.QueryRow(r.Context(), "SELECT quantity FROM cart_items WHERE cart_id = $1 AND variant_id = $2", cartID, variantID).Scan(&existingQty)
	nextQty := existingQty + req.Quantity
	if nextQty > available {
		nextQty = available
	}
	if nextQty > 20 {
		nextQty = 20
	}

	_, err = h.pool.Exec(r.Context(), `
		INSERT INTO cart_items (cart_id, variant_id, quantity)
		VALUES ($1, $2, $3)
		ON CONFLICT (cart_id, variant_id)
		DO UPDATE SET quantity = EXCLUDED.quantity, updated_at = NOW()
	`, cartID, variantID, nextQty)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not add piece to bag.")
		return
	}

	cart, err := h.loadCart(r.Context(), cartID, currency)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not reload bag.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, cart)
}

type updateItemRequest struct {
	Quantity int `json:"quantity"`
}

func (h *Handler) UpdateItem(w http.ResponseWriter, r *http.Request) {
	itemID, err := uuid.Parse(strings.TrimSpace(chi.URLParam(r, "itemId")))
	if err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_item", "Invalid cart item identifier.")
		return
	}
	var req updateItemRequest
	if err := httpx.DecodeJSON(w, r, &req, 32<<10); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_json", "Invalid quantity request.")
		return
	}

	currency := requestedCurrency(r)
	cartID, _, err := h.resolveOrCreateCart(w, r, currency, false)
	if err != nil || cartID == uuid.Nil {
		httpx.WriteError(w, http.StatusNotFound, "cart_not_found", "Shopping bag not found.")
		return
	}

	if req.Quantity <= 0 {
		_, _ = h.pool.Exec(r.Context(), "DELETE FROM cart_items WHERE id = $1 AND cart_id = $2", itemID, cartID)
	} else {
		var available int
		err = h.pool.QueryRow(r.Context(), `
			SELECT GREATEST(pv.stock_quantity - pv.reserved_quantity, 0)
			FROM cart_items ci
			JOIN product_variants pv ON pv.id = ci.variant_id
			WHERE ci.id = $1 AND ci.cart_id = $2
		`, itemID, cartID).Scan(&available)
		if err != nil {
			httpx.WriteError(w, http.StatusNotFound, "item_not_found", "Item not found in bag.")
			return
		}
		if req.Quantity > available {
			httpx.WriteError(w, http.StatusConflict, "out_of_stock", "Only limited pieces remain in stock.")
			return
		}
		if req.Quantity > 20 {
			req.Quantity = 20
		}
		_, err = h.pool.Exec(r.Context(),
			"UPDATE cart_items SET quantity = $1, updated_at = NOW() WHERE id = $2 AND cart_id = $3",
			req.Quantity, itemID, cartID,
		)
		if err != nil {
			httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not update quantity.")
			return
		}
	}

	cart, err := h.loadCart(r.Context(), cartID, currency)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not reload bag.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, cart)
}

func (h *Handler) DeleteItem(w http.ResponseWriter, r *http.Request) {
	itemID, err := uuid.Parse(strings.TrimSpace(chi.URLParam(r, "itemId")))
	if err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_item", "Invalid cart item identifier.")
		return
	}
	currency := requestedCurrency(r)
	cartID, _, err := h.resolveOrCreateCart(w, r, currency, false)
	if err != nil || cartID == uuid.Nil {
		httpx.WriteError(w, http.StatusNotFound, "cart_not_found", "Shopping bag not found.")
		return
	}
	_, _ = h.pool.Exec(r.Context(), "DELETE FROM cart_items WHERE id = $1 AND cart_id = $2", itemID, cartID)

	cart, err := h.loadCart(r.Context(), cartID, currency)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not reload bag.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, cart)
}

func (h *Handler) ResolveCartID(r *http.Request) (uuid.UUID, error) {
	if claims, ok := auth.ClaimsFromContext(r.Context()); ok {
		if uid, err := uuid.Parse(claims.UserID); err == nil {
			var id uuid.UUID
			err = h.pool.QueryRow(r.Context(), "SELECT id FROM carts WHERE user_id = $1", uid).Scan(&id)
			if err == nil {
				return id, nil
			}
		}
	}
	if cookie, err := r.Cookie(auth.GuestCartCookieName); err == nil && strings.TrimSpace(cookie.Value) != "" {
		var id uuid.UUID
		err = h.pool.QueryRow(r.Context(), "SELECT id FROM carts WHERE guest_token = $1", strings.TrimSpace(cookie.Value)).Scan(&id)
		if err == nil {
			return id, nil
		}
	}
	return uuid.Nil, pgx.ErrNoRows
}

func (h *Handler) resolveOrCreateCart(w http.ResponseWriter, r *http.Request, currency string, create bool) (uuid.UUID, string, error) {
	if claims, ok := auth.ClaimsFromContext(r.Context()); ok {
		if uid, err := uuid.Parse(claims.UserID); err == nil {
			var id uuid.UUID
			err = h.pool.QueryRow(r.Context(), "SELECT id FROM carts WHERE user_id = $1", uid).Scan(&id)
			if err == nil {
				return id, "", nil
			}
			if !create {
				return uuid.Nil, "", nil
			}
			err = h.pool.QueryRow(r.Context(), `
				INSERT INTO carts (user_id, currency) VALUES ($1, $2)
				ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW()
				RETURNING id
			`, uid, currency).Scan(&id)
			return id, "", err
		}
	}

	if cookie, err := r.Cookie(auth.GuestCartCookieName); err == nil && strings.TrimSpace(cookie.Value) != "" {
		token := strings.TrimSpace(cookie.Value)
		var id uuid.UUID
		err = h.pool.QueryRow(r.Context(), "SELECT id FROM carts WHERE guest_token = $1", token).Scan(&id)
		if err == nil {
			return id, token, nil
		}
		if !create {
			return uuid.Nil, token, nil
		}
		err = h.pool.QueryRow(r.Context(), `
			INSERT INTO carts (guest_token, currency) VALUES ($1, $2)
			RETURNING id
		`, token, currency).Scan(&id)
		return id, token, err
	}

	if !create {
		return uuid.Nil, "", nil
	}

	buf := make([]byte, 24)
	if _, err := rand.Read(buf); err != nil {
		return uuid.Nil, "", err
	}
	token := base64.RawURLEncoding.EncodeToString(buf)
	var id uuid.UUID
	err := h.pool.QueryRow(r.Context(), `
		INSERT INTO carts (guest_token, currency) VALUES ($1, $2)
		RETURNING id
	`, token, currency).Scan(&id)
	if err != nil {
		return uuid.Nil, "", err
	}

	http.SetCookie(w, &http.Cookie{
		Name:     auth.GuestCartCookieName,
		Value:    token,
		Path:     "/",
		HttpOnly: true,
		Secure:   h.cookieSecure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   30 * 24 * 3600,
	})
	return id, token, nil
}

func (h *Handler) loadCart(ctx context.Context, cartID uuid.UUID, currency string) (models.Cart, error) {
	if !models.IsValidCurrency(currency) {
		currency = models.CurrencyNGN
	}
	_, _ = h.pool.Exec(ctx, "UPDATE carts SET currency = $1, updated_at = NOW() WHERE id = $2 AND currency <> $1", currency, cartID)

	rows, err := h.pool.Query(ctx, `
		SELECT
			ci.id, ci.variant_id, p.id, p.slug, p.name, p.artwork_key,
			COALESCE((
				SELECT pi.url FROM product_images pi
				WHERE pi.product_id = p.id
				ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1
			), ''),
			pv.sku, pv.label, ci.quantity,
			GREATEST(pv.stock_quantity - pv.reserved_quantity, 0),
			pv.price_ngn_kobo, pv.price_usd_cents
		FROM cart_items ci
		JOIN product_variants pv ON pv.id = ci.variant_id
		JOIN products p ON p.id = pv.product_id
		WHERE ci.cart_id = $1
		ORDER BY ci.created_at ASC
	`, cartID)
	if err != nil {
		return models.Cart{}, err
	}
	defer rows.Close()

	cart := models.Cart{
		ID:       cartID,
		Currency: currency,
		Items:    make([]models.CartItem, 0),
	}
	for rows.Next() {
		var item models.CartItem
		if err := rows.Scan(
			&item.ID, &item.VariantID, &item.ProductID, &item.ProductSlug, &item.ProductName,
			&item.ArtworkKey, &item.ImageURL, &item.VariantSKU, &item.VariantLabel, &item.Quantity,
			&item.AvailableStock, &item.PriceNGNKobo, &item.PriceUSDCents,
		); err != nil {
			return models.Cart{}, err
		}
		if currency == models.CurrencyUSD {
			item.UnitPriceMinor = item.PriceUSDCents
		} else {
			item.UnitPriceMinor = item.PriceNGNKobo
		}
		item.LineTotalMinor = item.UnitPriceMinor * int64(item.Quantity)
		cart.ItemCount += item.Quantity
		cart.SubtotalMinor += item.LineTotalMinor
		cart.Items = append(cart.Items, item)
	}
	if err := rows.Err(); err != nil {
		return models.Cart{}, err
	}
	cart.ShippingMinor, cart.FreeShipAbove = models.ComputeShippingMinor(currency, cart.SubtotalMinor)
	cart.TotalMinor = cart.SubtotalMinor + cart.ShippingMinor
	return cart, nil
}

func requestedCurrency(r *http.Request) string {
	raw := strings.ToUpper(strings.TrimSpace(r.URL.Query().Get("currency")))
	if raw == "" {
		raw = strings.ToUpper(strings.TrimSpace(r.Header.Get("X-Currency")))
	}
	if models.IsValidCurrency(raw) {
		return raw
	}
	return models.CurrencyNGN
}
