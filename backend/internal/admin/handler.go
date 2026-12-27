package admin

import (
	"errors"
	"net/http"
	"regexp"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/ignito/backend/internal/httpx"
	"github.com/ignito/backend/internal/models"
	"github.com/ignito/backend/internal/orders"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

var slugPattern = regexp.MustCompile(`^[a-z0-9-]+$`)

type Handler struct {
	pool *pgxpool.Pool
}

func NewHandler(pool *pgxpool.Pool) *Handler {
	return &Handler{pool: pool}
}

func (h *Handler) Summary(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	var productCount, orderCount, subscriberCount, lowStockCount int
	var revenueNGN, revenueUSD int64

	_ = h.pool.QueryRow(ctx, "SELECT COUNT(*)::int FROM products").Scan(&productCount)
	_ = h.pool.QueryRow(ctx, "SELECT COUNT(*)::int FROM orders").Scan(&orderCount)
	_ = h.pool.QueryRow(ctx, "SELECT COUNT(*)::int FROM newsletter_subscribers").Scan(&subscriberCount)
	_ = h.pool.QueryRow(ctx, "SELECT COUNT(*)::int FROM product_variants WHERE (stock_quantity - reserved_quantity) <= 5").Scan(&lowStockCount)
	_ = h.pool.QueryRow(ctx, "SELECT COALESCE(SUM(total_minor), 0) FROM orders WHERE currency = 'NGN' AND status IN ('paid','processing','shipped','delivered')").Scan(&revenueNGN)
	_ = h.pool.QueryRow(ctx, "SELECT COALESCE(SUM(total_minor), 0) FROM orders WHERE currency = 'USD' AND status IN ('paid','processing','shipped','delivered')").Scan(&revenueUSD)

	httpx.WriteJSON(w, http.StatusOK, map[string]any{
		"products":          productCount,
		"orders":            orderCount,
		"subscribers":       subscriberCount,
		"low_stock_count":   lowStockCount,
		"revenue_ngn_kobo":  revenueNGN,
		"revenue_usd_cents": revenueUSD,
	})
}

func (h *Handler) ListProducts(w http.ResponseWriter, r *http.Request) {
	rows, err := h.pool.Query(r.Context(), `
		SELECT
			p.id, p.slug, p.name, p.subtitle, p.material, p.badge, p.artwork_key,
			p.base_price_ngn_kobo, p.base_price_usd_cents, p.status,
			COALESCE((SELECT SUM(pv.stock_quantity - pv.reserved_quantity)::int FROM product_variants pv WHERE pv.product_id = p.id), 0)
		FROM products p
		ORDER BY p.created_at DESC
	`)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not load catalog.")
		return
	}
	defer rows.Close()

	type rowProduct struct {
		ID                uuid.UUID               `json:"id"`
		Slug              string                  `json:"slug"`
		Name              string                  `json:"name"`
		Subtitle          string                  `json:"subtitle"`
		Material          string                  `json:"material"`
		Badge             string                  `json:"badge"`
		ArtworkKey        string                  `json:"artwork_key"`
		BasePriceNGNKobo  int64                   `json:"base_price_ngn_kobo"`
		BasePriceUSDCents int64                   `json:"base_price_usd_cents"`
		Status            string                  `json:"status"`
		TotalAvailable    int                     `json:"total_available"`
		Variants          []models.ProductVariant `json:"variants"`
	}

	list := make([]rowProduct, 0)
	for rows.Next() {
		var p rowProduct
		if err := rows.Scan(
			&p.ID, &p.Slug, &p.Name, &p.Subtitle, &p.Material, &p.Badge, &p.ArtworkKey,
			&p.BasePriceNGNKobo, &p.BasePriceUSDCents, &p.Status, &p.TotalAvailable,
		); err != nil {
			httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not read catalog row.")
			return
		}
		list = append(list, p)
	}

	for i := range list {
		vRows, err := h.pool.Query(r.Context(), `
			SELECT id, product_id, sku, label, finish, size,
				price_ngn_kobo, price_usd_cents, stock_quantity, reserved_quantity
			FROM product_variants WHERE product_id = $1 ORDER BY sku ASC
		`, list[i].ID)
		if err != nil {
			continue
		}
		for vRows.Next() {
			var v models.ProductVariant
			if err := vRows.Scan(
				&v.ID, &v.ProductID, &v.SKU, &v.Label, &v.Finish, &v.Size,
				&v.PriceNGNKobo, &v.PriceUSDCents, &v.StockQuantity, &v.ReservedQuantity,
			); err == nil {
				v.AvailableQuantity = v.StockQuantity - v.ReservedQuantity
				list[i].Variants = append(list[i].Variants, v)
			}
		}
		vRows.Close()
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{"products": list})
}

type createProductRequest struct {
	Slug              string `json:"slug"`
	Name              string `json:"name"`
	Subtitle          string `json:"subtitle"`
	Description       string `json:"description"`
	Material          string `json:"material"`
	Badge             string `json:"badge"`
	ArtworkKey        string `json:"artwork_key"`
	CategorySlug      string `json:"category_slug"`
	BasePriceNGNKobo  int64  `json:"base_price_ngn_kobo"`
	BasePriceUSDCents int64  `json:"base_price_usd_cents"`
	InitialSKU        string `json:"initial_sku"`
	InitialStock      int    `json:"initial_stock"`
}

func (h *Handler) CreateProduct(w http.ResponseWriter, r *http.Request) {
	var req createProductRequest
	if err := httpx.DecodeJSON(w, r, &req, 64<<10); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_json", "Invalid product payload.")
		return
	}
	req.Slug = strings.ToLower(strings.TrimSpace(req.Slug))
	req.Name = strings.TrimSpace(req.Name)
	req.InitialSKU = strings.ToUpper(strings.TrimSpace(req.InitialSKU))
	if !slugPattern.MatchString(req.Slug) || req.Name == "" || req.BasePriceNGNKobo <= 0 || req.BasePriceUSDCents <= 0 {
		httpx.WriteError(w, http.StatusBadRequest, "validation_error", "Valid slug, name, NGN price, and USD price are required.")
		return
	}
	if req.ArtworkKey == "" {
		req.ArtworkKey = "pearl-hoop"
	}
	if req.InitialSKU == "" {
		req.InitialSKU = "IGN-" + strings.ToUpper(req.Slug[:min(len(req.Slug), 6)]) + "-01"
	}
	if req.InitialStock < 0 {
		req.InitialStock = 0
	}

	tx, err := h.pool.Begin(r.Context())
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not start transaction.")
		return
	}
	defer func() { _ = tx.Rollback(r.Context()) }()

	var productID uuid.UUID
	err = tx.QueryRow(r.Context(), `
		INSERT INTO products (
			slug, name, subtitle, description, material, badge, artwork_key,
			base_price_ngn_kobo, base_price_usd_cents, is_new_arrival, status
		) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, 'active')
		RETURNING id
	`, req.Slug, req.Name, req.Subtitle, req.Description, req.Material, req.Badge, req.ArtworkKey,
		req.BasePriceNGNKobo, req.BasePriceUSDCents).Scan(&productID)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			httpx.WriteError(w, http.StatusConflict, "duplicate_slug", "A piece with this slug already exists.")
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not create piece.")
		return
	}

	if req.CategorySlug != "" {
		_, _ = tx.Exec(r.Context(), `
			INSERT INTO product_categories (product_id, category_id, sort_order)
			SELECT $1, id, 10 FROM categories WHERE slug = $2
			ON CONFLICT DO NOTHING
		`, productID, strings.ToLower(strings.TrimSpace(req.CategorySlug)))
	}

	_, err = tx.Exec(r.Context(), `
		INSERT INTO product_variants (product_id, sku, label, finish, price_ngn_kobo, price_usd_cents, stock_quantity)
		VALUES ($1, $2, 'Standard Edition', $3, $4, $5, $6)
	`, productID, req.InitialSKU, req.Material, req.BasePriceNGNKobo, req.BasePriceUSDCents, req.InitialStock)
	if err != nil {
		httpx.WriteError(w, http.StatusConflict, "variant_error", "Could not create initial SKU variant.")
		return
	}

	if err := tx.Commit(r.Context()); err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not commit product.")
		return
	}
	httpx.WriteJSON(w, http.StatusCreated, map[string]any{"id": productID, "slug": req.Slug})
}

type updateVariantStockRequest struct {
	StockQuantity    int   `json:"stock_quantity"`
	PriceNGNKobo     int64 `json:"price_ngn_kobo"`
	PriceUSDCents    int64 `json:"price_usd_cents"`
}

func (h *Handler) UpdateVariant(w http.ResponseWriter, r *http.Request) {
	variantID, err := uuid.Parse(strings.TrimSpace(chi.URLParam(r, "variantId")))
	if err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_id", "Invalid variant ID.")
		return
	}
	var req updateVariantStockRequest
	if err := httpx.DecodeJSON(w, r, &req, 16<<10); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_json", "Invalid update payload.")
		return
	}
	if req.StockQuantity < 0 {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_stock", "Stock cannot be negative.")
		return
	}

	tag, err := h.pool.Exec(r.Context(), `
		UPDATE product_variants
		SET stock_quantity = $1,
			price_ngn_kobo = CASE WHEN $2 > 0 THEN $2 ELSE price_ngn_kobo END,
			price_usd_cents = CASE WHEN $3 > 0 THEN $3 ELSE price_usd_cents END,
			updated_at = NOW()
		WHERE id = $4 AND $1 >= reserved_quantity
	`, req.StockQuantity, req.PriceNGNKobo, req.PriceUSDCents, variantID)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not update variant.")
		return
	}
	if tag.RowsAffected() == 0 {
		httpx.WriteError(w, http.StatusConflict, "update_conflict", "Variant not found or stock is below active reserved quantity.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) ListOrders(w http.ResponseWriter, r *http.Request) {
	rows, err := h.pool.Query(r.Context(), `
		SELECT id, order_number, transaction_reference, user_id,
			customer_email, customer_first_name, customer_last_name, customer_phone,
			shipping_address, shipping_city, shipping_country,
			currency, subtotal_minor, shipping_minor, total_minor,
			status, payment_provider, payment_status, expires_at, paid_at, created_at, updated_at
		FROM orders
		ORDER BY created_at DESC
		LIMIT 100
	`)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not load orders.")
		return
	}
	defer rows.Close()

	list := make([]models.Order, 0)
	for rows.Next() {
		var o models.Order
		if err := rows.Scan(
			&o.ID, &o.OrderNumber, &o.TransactionReference, &o.UserID,
			&o.CustomerEmail, &o.CustomerFirstName, &o.CustomerLastName, &o.CustomerPhone,
			&o.ShippingAddress, &o.ShippingCity, &o.ShippingCountry,
			&o.Currency, &o.SubtotalMinor, &o.ShippingMinor, &o.TotalMinor,
			&o.Status, &o.PaymentProvider, &o.PaymentStatus, &o.ExpiresAt, &o.PaidAt, &o.CreatedAt, &o.UpdatedAt,
		); err != nil {
			httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not read order.")
			return
		}
		list = append(list, o)
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]any{"orders": list})
}

type updateOrderStatusRequest struct {
	Status string `json:"status"`
}

func (h *Handler) UpdateOrderStatus(w http.ResponseWriter, r *http.Request) {
	orderID, err := uuid.Parse(strings.TrimSpace(chi.URLParam(r, "orderId")))
	if err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_id", "Invalid order ID.")
		return
	}
	var req updateOrderStatusRequest
	if err := httpx.DecodeJSON(w, r, &req, 16<<10); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_json", "Invalid status update.")
		return
	}
	target := strings.ToLower(strings.TrimSpace(req.Status))

	tx, err := h.pool.Begin(r.Context())
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not start transaction.")
		return
	}
	defer func() { _ = tx.Rollback(r.Context()) }()

	var current string
	err = tx.QueryRow(r.Context(), "SELECT status FROM orders WHERE id = $1 FOR UPDATE", orderID).Scan(&current)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httpx.WriteError(w, http.StatusNotFound, "not_found", "Order not found.")
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not read order.")
		return
	}
	if !orders.IsValidAdminTransition(current, target) {
		httpx.WriteError(w, http.StatusConflict, "invalid_transition", "Order cannot transition from "+current+" to "+target+".")
		return
	}

	if target == models.OrderStatusCancelled && current == models.OrderStatusPendingPayment {
		rows, _ := tx.Query(r.Context(), `
			SELECT variant_id, quantity FROM inventory_reservations
			WHERE order_id = $1 AND status = 'active' ORDER BY variant_id ASC FOR UPDATE
		`, orderID)
		type pair struct {
			id  uuid.UUID
			qty int
		}
		var pairs []pair
		for rows.Next() {
			var p pair
			if rows.Scan(&p.id, &p.qty) == nil {
				pairs = append(pairs, p)
			}
		}
		rows.Close()
		for _, p := range pairs {
			_, _ = tx.Exec(r.Context(), `
				UPDATE product_variants SET reserved_quantity = GREATEST(reserved_quantity - $1, 0), updated_at = NOW()
				WHERE id = $2
			`, p.qty, p.id)
		}
		_, _ = tx.Exec(r.Context(), "UPDATE inventory_reservations SET status = 'released' WHERE order_id = $1 AND status = 'active'", orderID)
	}

	_, err = tx.Exec(r.Context(), "UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2", target, orderID)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not update order status.")
		return
	}
	if err := tx.Commit(r.Context()); err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not commit update.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]any{"ok": true, "status": target})
}
