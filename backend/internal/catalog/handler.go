package catalog

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"strconv"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/ignito/backend/internal/httpx"
	"github.com/ignito/backend/internal/models"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Handler struct {
	pool *pgxpool.Pool
}

func NewHandler(pool *pgxpool.Pool) *Handler {
	return &Handler{pool: pool}
}

func (h *Handler) Categories(w http.ResponseWriter, r *http.Request) {
	cats, err := h.listCategories(r.Context())
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not load categories.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]any{"categories": cats})
}

func (h *Handler) Home(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	cats, err := h.listCategories(ctx)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not load homepage.")
		return
	}

	all, err := h.queryProducts(ctx, productFilter{Sort: "recommended"})
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not load products.")
		return
	}

	payload := models.HomePayload{
		Categories:      cats,
		MostCoveted:     make([]models.Product, 0),
		PopularEarrings: make([]models.Product, 0),
	}

	for _, p := range all {
		if p.IsFeatured && len(payload.MostCoveted) < 6 {
			payload.MostCoveted = append(payload.MostCoveted, p)
		}
		if p.Slug == "baroque-pearl-open-ring-ii" {
			copyP := p
			payload.SpotlightRing = &copyP
		}
		for _, c := range p.Categories {
			if c == "earrings" && len(payload.PopularEarrings) < 3 {
				payload.PopularEarrings = append(payload.PopularEarrings, p)
				break
			}
		}
	}

	httpx.WriteJSON(w, http.StatusOK, payload)
}

func (h *Handler) ListProducts(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	filter := productFilter{
		Category: strings.ToLower(strings.TrimSpace(q.Get("category"))),
		Material: strings.TrimSpace(q.Get("material")),
		Badge:    strings.TrimSpace(q.Get("badge")),
		Search:   strings.TrimSpace(q.Get("q")),
		Sort:     strings.ToLower(strings.TrimSpace(q.Get("sort"))),
		Currency: strings.ToUpper(strings.TrimSpace(q.Get("currency"))),
		InStock:  q.Get("in_stock") == "true" || q.Get("in_stock") == "1",
	}
	if !models.IsValidCurrency(filter.Currency) {
		filter.Currency = models.CurrencyNGN
	}
	if v, err := strconv.ParseInt(q.Get("min_price"), 10, 64); err == nil && v >= 0 {
		filter.MinPrice = &v
	}
	if v, err := strconv.ParseInt(q.Get("max_price"), 10, 64); err == nil && v > 0 {
		filter.MaxPrice = &v
	}

	items, err := h.queryProducts(r.Context(), filter)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not load products.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]any{
		"products": items,
		"total":    len(items),
	})
}

func (h *Handler) GetProduct(w http.ResponseWriter, r *http.Request) {
	slug := strings.ToLower(strings.TrimSpace(chi.URLParam(r, "slug")))
	p, err := h.getProductBySlug(r.Context(), slug)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httpx.WriteError(w, http.StatusNotFound, "not_found", "Piece not found.")
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not load piece.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]any{"product": p})
}

type productFilter struct {
	Category string
	Material string
	Badge    string
	Search   string
	Sort     string
	Currency string
	MinPrice *int64
	MaxPrice *int64
	InStock  bool
}

func (h *Handler) listCategories(ctx context.Context) ([]models.Category, error) {
	rows, err := h.pool.Query(ctx, `
		SELECT id, slug, name, description, sort_order, image_url
		FROM categories
		ORDER BY sort_order ASC, name ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]models.Category, 0)
	for rows.Next() {
		var c models.Category
		if err := rows.Scan(&c.ID, &c.Slug, &c.Name, &c.Description, &c.SortOrder, &c.ImageURL); err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

func (h *Handler) queryProducts(ctx context.Context, f productFilter) ([]models.Product, error) {
	args := make([]any, 0, 8)
	where := []string{"p.status = 'active'"}
	addArg := func(val any) string {
		args = append(args, val)
		return fmt.Sprintf("$%d", len(args))
	}

	switch f.Category {
	case "", "all":
	case "new-arrivals":
		where = append(where, "p.is_new_arrival = TRUE")
	case "best-sellers":
		where = append(where, "p.is_best_seller = TRUE")
	default:
		ph := addArg(f.Category)
		where = append(where, fmt.Sprintf(`EXISTS (
			SELECT 1 FROM product_categories pc
			JOIN categories c ON c.id = pc.category_id
			WHERE pc.product_id = p.id AND c.slug = %s
		)`, ph))
	}

	if f.Material != "" {
		ph := addArg("%" + f.Material + "%")
		where = append(where, fmt.Sprintf("p.material ILIKE %s", ph))
	}
	if f.Badge != "" {
		ph := addArg(f.Badge)
		where = append(where, fmt.Sprintf("LOWER(p.badge) = LOWER(%s)", ph))
	}
	if f.Search != "" {
		ph := addArg(f.Search)
		where = append(where, fmt.Sprintf("(p.search_vector @@ websearch_to_tsquery('english', %s) OR p.name ILIKE '%%' || %s || '%%')", ph, ph))
	}

	priceCol := "p.base_price_ngn_kobo"
	if f.Currency == models.CurrencyUSD {
		priceCol = "p.base_price_usd_cents"
	}
	if f.MinPrice != nil {
		ph := addArg(*f.MinPrice)
		where = append(where, fmt.Sprintf("%s >= %s", priceCol, ph))
	}
	if f.MaxPrice != nil {
		ph := addArg(*f.MaxPrice)
		where = append(where, fmt.Sprintf("%s <= %s", priceCol, ph))
	}
	if f.InStock {
		where = append(where, `EXISTS (
			SELECT 1 FROM product_variants pv
			WHERE pv.product_id = p.id AND (pv.stock_quantity - pv.reserved_quantity) > 0
		)`)
	}

	orderBy := "p.is_featured DESC, p.is_best_seller DESC, p.created_at DESC"
	switch f.Sort {
	case "price_asc":
		orderBy = priceCol + " ASC, p.name ASC"
	case "price_desc":
		orderBy = priceCol + " DESC, p.name ASC"
	case "newest":
		orderBy = "p.is_new_arrival DESC, p.created_at DESC"
	}

	sqlQuery := fmt.Sprintf(`
		SELECT
			p.id, p.slug, p.name, p.subtitle, p.description, p.material,
			p.care_notes, p.provenance_note, p.badge, p.artwork_key,
			p.base_price_ngn_kobo, p.base_price_usd_cents,
			p.is_featured, p.is_new_arrival, p.is_best_seller, p.status,
			p.created_at, p.updated_at,
			COALESCE((
				SELECT ARRAY_AGG(c.slug ORDER BY c.sort_order)
				FROM product_categories pc
				JOIN categories c ON c.id = pc.category_id
				WHERE pc.product_id = p.id
			), '{}') AS categories,
			COALESCE((
				SELECT SUM(GREATEST(pv.stock_quantity - pv.reserved_quantity, 0))::int
				FROM product_variants pv
				WHERE pv.product_id = p.id
			), 0) AS total_available
		FROM products p
		WHERE %s
		ORDER BY %s
	`, strings.Join(where, " AND "), orderBy)

	rows, err := h.pool.Query(ctx, sqlQuery, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	products := make([]models.Product, 0)
	ids := make([]uuid.UUID, 0)
	for rows.Next() {
		var p models.Product
		if err := rows.Scan(
			&p.ID, &p.Slug, &p.Name, &p.Subtitle, &p.Description, &p.Material,
			&p.CareNotes, &p.ProvenanceNote, &p.Badge, &p.ArtworkKey,
			&p.BasePriceNGNKobo, &p.BasePriceUSDCents,
			&p.IsFeatured, &p.IsNewArrival, &p.IsBestSeller, &p.Status,
			&p.CreatedAt, &p.UpdatedAt, &p.Categories, &p.TotalAvailable,
		); err != nil {
			return nil, err
		}
		products = append(products, p)
		ids = append(ids, p.ID)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}

	if len(ids) > 0 {
		vMap, err := h.loadVariants(ctx, ids)
		if err != nil {
			return nil, err
		}
		iMap, err := h.loadImages(ctx, ids)
		if err != nil {
			return nil, err
		}
		for idx := range products {
			products[idx].Variants = vMap[products[idx].ID]
			products[idx].Images = iMap[products[idx].ID]
		}
	}

	return products, nil
}

func (h *Handler) getProductBySlug(ctx context.Context, slug string) (models.Product, error) {
	var p models.Product
	err := h.pool.QueryRow(ctx, `
		SELECT
			p.id, p.slug, p.name, p.subtitle, p.description, p.material,
			p.care_notes, p.provenance_note, p.badge, p.artwork_key,
			p.base_price_ngn_kobo, p.base_price_usd_cents,
			p.is_featured, p.is_new_arrival, p.is_best_seller, p.status,
			p.created_at, p.updated_at,
			COALESCE((
				SELECT ARRAY_AGG(c.slug ORDER BY c.sort_order)
				FROM product_categories pc
				JOIN categories c ON c.id = pc.category_id
				WHERE pc.product_id = p.id
			), '{}') AS categories,
			COALESCE((
				SELECT SUM(GREATEST(pv.stock_quantity - pv.reserved_quantity, 0))::int
				FROM product_variants pv
				WHERE pv.product_id = p.id
			), 0) AS total_available
		FROM products p
		WHERE p.slug = $1 AND p.status = 'active'
	`, slug).Scan(
		&p.ID, &p.Slug, &p.Name, &p.Subtitle, &p.Description, &p.Material,
		&p.CareNotes, &p.ProvenanceNote, &p.Badge, &p.ArtworkKey,
		&p.BasePriceNGNKobo, &p.BasePriceUSDCents,
		&p.IsFeatured, &p.IsNewArrival, &p.IsBestSeller, &p.Status,
		&p.CreatedAt, &p.UpdatedAt, &p.Categories, &p.TotalAvailable,
	)
	if err != nil {
		return models.Product{}, err
	}

	vMap, err := h.loadVariants(ctx, []uuid.UUID{p.ID})
	if err != nil {
		return models.Product{}, err
	}
	iMap, err := h.loadImages(ctx, []uuid.UUID{p.ID})
	if err != nil {
		return models.Product{}, err
	}
	p.Variants = vMap[p.ID]
	p.Images = iMap[p.ID]
	return p, nil
}

func (h *Handler) loadVariants(ctx context.Context, productIDs []uuid.UUID) (map[uuid.UUID][]models.ProductVariant, error) {
	rows, err := h.pool.Query(ctx, `
		SELECT id, product_id, sku, label, finish, size,
			price_ngn_kobo, price_usd_cents, stock_quantity, reserved_quantity
		FROM product_variants
		WHERE product_id = ANY($1)
		ORDER BY created_at ASC, sku ASC
	`, productIDs)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	res := make(map[uuid.UUID][]models.ProductVariant, len(productIDs))
	for rows.Next() {
		var v models.ProductVariant
		if err := rows.Scan(
			&v.ID, &v.ProductID, &v.SKU, &v.Label, &v.Finish, &v.Size,
			&v.PriceNGNKobo, &v.PriceUSDCents, &v.StockQuantity, &v.ReservedQuantity,
		); err != nil {
			return nil, err
		}
		v.AvailableQuantity = v.StockQuantity - v.ReservedQuantity
		if v.AvailableQuantity < 0 {
			v.AvailableQuantity = 0
		}
		res[v.ProductID] = append(res[v.ProductID], v)
	}
	return res, rows.Err()
}

func (h *Handler) loadImages(ctx context.Context, productIDs []uuid.UUID) (map[uuid.UUID][]models.ProductImage, error) {
	rows, err := h.pool.Query(ctx, `
		SELECT id, product_id, url, alt_text, sort_order, is_primary
		FROM product_images
		WHERE product_id = ANY($1)
		ORDER BY is_primary DESC, sort_order ASC
	`, productIDs)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	res := make(map[uuid.UUID][]models.ProductImage, len(productIDs))
	for rows.Next() {
		var img models.ProductImage
		var productID uuid.UUID
		if err := rows.Scan(&img.ID, &productID, &img.URL, &img.AltText, &img.SortOrder, &img.IsPrimary); err != nil {
			return nil, err
		}
		res[productID] = append(res[productID], img)
	}
	return res, rows.Err()
}
