package orders

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"net/mail"
	"sort"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/ignito/backend/internal/models"
	"github.com/ignito/backend/internal/payments"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrEmptyCart           = errors.New("shopping bag is empty")
	ErrOutOfStock          = errors.New("insufficient inventory")
	ErrIdempotencyConflict = errors.New("idempotency key reused with a different payload")
	ErrOrderNotFound       = errors.New("order not found")
	ErrAmountMismatch      = errors.New("payment amount or currency mismatch")
	ErrInvalidTransition   = errors.New("invalid order status transition")
)

type CheckoutInput struct {
	UserID          *uuid.UUID
	CartID          uuid.UUID
	IdempotencyKey  string
	Currency        string
	Email           string
	FirstName       string
	LastName        string
	Phone           string
	ShippingAddress string
	ShippingCity    string
	ShippingCountry string
}

type Service struct {
	pool           *pgxpool.Pool
	provider       payments.Provider
	reservationTTL time.Duration
}

func NewService(pool *pgxpool.Pool, provider payments.Provider, reservationTTL time.Duration) *Service {
	if reservationTTL <= 0 {
		reservationTTL = 30 * time.Minute
	}
	return &Service{
		pool:           pool,
		provider:       provider,
		reservationTTL: reservationTTL,
	}
}

func (s *Service) ValidateCheckoutInput(in CheckoutInput) (CheckoutInput, error) {
	in.Currency = strings.ToUpper(strings.TrimSpace(in.Currency))
	if in.Currency == "" {
		in.Currency = models.CurrencyNGN
	}
	if !models.IsValidCurrency(in.Currency) {
		return in, errors.New("currency must be NGN or USD")
	}

	in.Email = strings.ToLower(strings.TrimSpace(in.Email))
	if _, err := mail.ParseAddress(in.Email); err != nil {
		return in, errors.New("please provide a valid email address")
	}
	in.FirstName = strings.TrimSpace(in.FirstName)
	in.LastName = strings.TrimSpace(in.LastName)
	if len(in.FirstName) < 1 || len(in.LastName) < 1 {
		return in, errors.New("first and last name are required")
	}
	in.Phone = strings.TrimSpace(in.Phone)
	if len(in.Phone) < 7 || len(in.Phone) > 24 {
		return in, errors.New("please provide a valid phone number in international format")
	}
	in.ShippingAddress = strings.TrimSpace(in.ShippingAddress)
	in.ShippingCity = strings.TrimSpace(in.ShippingCity)
	in.ShippingCountry = strings.TrimSpace(in.ShippingCountry)
	if len(in.ShippingAddress) < 5 || len(in.ShippingCity) < 2 || len(in.ShippingCountry) < 2 {
		return in, errors.New("complete shipping address, city, and country are required")
	}
	if in.CartID == uuid.Nil {
		return in, ErrEmptyCart
	}
	return in, nil
}

func (s *Service) CreateCheckout(ctx context.Context, in CheckoutInput) (models.CheckoutResponse, int, error) {
	in, err := s.ValidateCheckoutInput(in)
	if err != nil {
		return models.CheckoutResponse{}, 400, err
	}

	const routeKey = "POST:/api/v1/checkout"
	payloadHash := hashCheckoutInput(in)

	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return models.CheckoutResponse{}, 500, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if in.IdempotencyKey != "" {
		var existingHash string
		var statusCode int
		var cachedBody []byte
		err = tx.QueryRow(ctx, `
			SELECT payload_hash, status_code, response_body
			FROM idempotency_keys
			WHERE key = $1 AND route = $2
		`, in.IdempotencyKey, routeKey).Scan(&existingHash, &statusCode, &cachedBody)
		if err == nil {
			if existingHash != payloadHash {
				return models.CheckoutResponse{}, 422, ErrIdempotencyConflict
			}
			var cached models.CheckoutResponse
			if unmarshalErr := json.Unmarshal(cachedBody, &cached); unmarshalErr == nil {
				return cached, statusCode, nil
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return models.CheckoutResponse{}, 500, err
		}
	}

	type cartLine struct {
		variantID uuid.UUID
		qty       int
	}
	rows, err := tx.Query(ctx, "SELECT variant_id, quantity FROM cart_items WHERE cart_id = $1", in.CartID)
	if err != nil {
		return models.CheckoutResponse{}, 500, err
	}
	lines := make([]cartLine, 0)
	variantIDs := make([]uuid.UUID, 0)
	for rows.Next() {
		var l cartLine
		if err := rows.Scan(&l.variantID, &l.qty); err != nil {
			rows.Close()
			return models.CheckoutResponse{}, 500, err
		}
		lines = append(lines, l)
		variantIDs = append(variantIDs, l.variantID)
	}
	rows.Close()
	if err := rows.Err(); err != nil {
		return models.CheckoutResponse{}, 500, err
	}
	if len(lines) == 0 {
		return models.CheckoutResponse{}, 400, ErrEmptyCart
	}

	sort.Slice(variantIDs, func(i, j int) bool {
		return variantIDs[i].String() < variantIDs[j].String()
	})
	qtyByVariant := make(map[uuid.UUID]int, len(lines))
	for _, l := range lines {
		qtyByVariant[l.variantID] = l.qty
	}

	type lockedVariant struct {
		id           uuid.UUID
		productID    uuid.UUID
		productTitle string
		sku          string
		label        string
		priceNGN     int64
		priceUSD     int64
		stock        int
		reserved     int
	}

	lockRows, err := tx.Query(ctx, `
		SELECT pv.id, pv.product_id, p.name, pv.sku, pv.label,
			pv.price_ngn_kobo, pv.price_usd_cents, pv.stock_quantity, pv.reserved_quantity
		FROM product_variants pv
		JOIN products p ON p.id = pv.product_id
		WHERE pv.id = ANY($1) AND p.status = 'active'
		ORDER BY pv.id ASC
		FOR UPDATE OF pv
	`, variantIDs)
	if err != nil {
		return models.CheckoutResponse{}, 500, err
	}
	locked := make([]lockedVariant, 0, len(variantIDs))
	for lockRows.Next() {
		var lv lockedVariant
		if err := lockRows.Scan(
			&lv.id, &lv.productID, &lv.productTitle, &lv.sku, &lv.label,
			&lv.priceNGN, &lv.priceUSD, &lv.stock, &lv.reserved,
		); err != nil {
			lockRows.Close()
			return models.CheckoutResponse{}, 500, err
		}
		locked = append(locked, lv)
	}
	lockRows.Close()
	if err := lockRows.Err(); err != nil {
		return models.CheckoutResponse{}, 500, err
	}
	if len(locked) != len(variantIDs) {
		return models.CheckoutResponse{}, 409, ErrOutOfStock
	}

	var subtotal int64
	orderItems := make([]models.OrderItem, 0, len(locked))
	for _, lv := range locked {
		qty := qtyByVariant[lv.id]
		if lv.stock-lv.reserved < qty {
			return models.CheckoutResponse{}, 409, fmt.Errorf("%w: %s (%s)", ErrOutOfStock, lv.productTitle, lv.label)
		}
		unit := lv.priceNGN
		if in.Currency == models.CurrencyUSD {
			unit = lv.priceUSD
		}
		lineTotal := unit * int64(qty)
		subtotal += lineTotal
		orderItems = append(orderItems, models.OrderItem{
			ID:             uuid.New(),
			ProductID:      lv.productID,
			VariantID:      lv.id,
			ProductTitle:   lv.productTitle,
			VariantSKU:     lv.sku,
			VariantLabel:   lv.label,
			Quantity:       qty,
			UnitPriceMinor: unit,
			LineTotalMinor: lineTotal,
			Currency:       in.Currency,
		})
	}

	shipping, _ := models.ComputeShippingMinor(in.Currency, subtotal)
	total := subtotal + shipping
	orderNumber := generateRef("ORD")
	txRef := generateRef("IGN")
	expiresAt := time.Now().UTC().Add(s.reservationTTL)

	var order models.Order
	err = tx.QueryRow(ctx, `
		INSERT INTO orders (
			order_number, transaction_reference, user_id,
			customer_email, customer_first_name, customer_last_name, customer_phone,
			shipping_address, shipping_city, shipping_country,
			currency, subtotal_minor, shipping_minor, total_minor,
			status, payment_provider, payment_status, expires_at
		) VALUES (
			$1, $2, $3,
			$4, $5, $6, $7,
			$8, $9, $10,
			$11, $12, $13, $14,
			'pending_payment', 'payaza', 'pending', $15
		)
		RETURNING id, created_at, updated_at
	`,
		orderNumber, txRef, in.UserID,
		in.Email, in.FirstName, in.LastName, in.Phone,
		in.ShippingAddress, in.ShippingCity, in.ShippingCountry,
		in.Currency, subtotal, shipping, total, expiresAt,
	).Scan(&order.ID, &order.CreatedAt, &order.UpdatedAt)
	if err != nil {
		return models.CheckoutResponse{}, 500, err
	}

	order.OrderNumber = orderNumber
	order.TransactionReference = txRef
	order.UserID = in.UserID
	order.CustomerEmail = in.Email
	order.CustomerFirstName = in.FirstName
	order.CustomerLastName = in.LastName
	order.CustomerPhone = in.Phone
	order.ShippingAddress = in.ShippingAddress
	order.ShippingCity = in.ShippingCity
	order.ShippingCountry = in.ShippingCountry
	order.Currency = in.Currency
	order.SubtotalMinor = subtotal
	order.ShippingMinor = shipping
	order.TotalMinor = total
	order.Status = models.OrderStatusPendingPayment
	order.PaymentProvider = s.provider.Name()
	order.PaymentStatus = "pending"
	order.ExpiresAt = &expiresAt
	order.Items = orderItems

	for _, item := range orderItems {
		if _, err := tx.Exec(ctx, `
			INSERT INTO order_items (
				id, order_id, product_id, variant_id, product_title,
				variant_sku, variant_label, quantity, unit_price_minor, line_total_minor, currency
			) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
		`,
			item.ID, order.ID, item.ProductID, item.VariantID, item.ProductTitle,
			item.VariantSKU, item.VariantLabel, item.Quantity, item.UnitPriceMinor, item.LineTotalMinor, item.Currency,
		); err != nil {
			return models.CheckoutResponse{}, 500, err
		}

		if _, err := tx.Exec(ctx, `
			UPDATE product_variants
			SET reserved_quantity = reserved_quantity + $1, updated_at = NOW()
			WHERE id = $2
		`, item.Quantity, item.VariantID); err != nil {
			return models.CheckoutResponse{}, 500, err
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO inventory_reservations (order_id, variant_id, quantity, status, expires_at)
			VALUES ($1, $2, $3, 'active', $4)
		`, order.ID, item.VariantID, item.Quantity, expiresAt); err != nil {
			return models.CheckoutResponse{}, 500, err
		}
	}

	outboxPayload, _ := json.Marshal(map[string]any{
		"order_number":          order.OrderNumber,
		"transaction_reference": order.TransactionReference,
		"currency":              order.Currency,
		"total_minor":           order.TotalMinor,
	})
	if _, err := tx.Exec(ctx, `
		INSERT INTO outbox_events (event_type, aggregate_id, payload)
		VALUES ('order.created', $1, $2)
	`, order.ID, outboxPayload); err != nil {
		return models.CheckoutResponse{}, 500, err
	}

	if _, err := tx.Exec(ctx, "DELETE FROM cart_items WHERE cart_id = $1", in.CartID); err != nil {
		return models.CheckoutResponse{}, 500, err
	}

	resp := models.CheckoutResponse{
		Order: order,
		Payaza: models.PayazaCheckoutInit{
			MerchantKey:          s.provider.PublicKey(),
			ConnectionMode:       s.provider.ConnectionMode(),
			CheckoutAmount:       payments.MinorToMajor(order.TotalMinor),
			CurrencyCode:         order.Currency,
			EmailAddress:         order.CustomerEmail,
			FirstName:            order.CustomerFirstName,
			LastName:             order.CustomerLastName,
			PhoneNumber:          order.CustomerPhone,
			TransactionReference: order.TransactionReference,
			OrderNumber:          order.OrderNumber,
			Configured:           s.provider.IsConfigured(),
		},
	}

	if in.IdempotencyKey != "" {
		respBytes, _ := json.Marshal(resp)
		_, _ = tx.Exec(ctx, `
			INSERT INTO idempotency_keys (key, route, payload_hash, status_code, response_body)
			VALUES ($1, $2, $3, 201, $4)
			ON CONFLICT (key, route) DO NOTHING
		`, in.IdempotencyKey, routeKey, payloadHash, respBytes)
	}

	if err := tx.Commit(ctx); err != nil {
		return models.CheckoutResponse{}, 500, err
	}
	return resp, 201, nil
}

func (s *Service) SettlePayment(ctx context.Context, eventID string, res payments.VerificationResult) (models.Order, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return models.Order{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	if eventID != "" {
		payload := res.RawPayload
		if len(payload) == 0 {
			payload = []byte(`{}`)
		}
		tag, err := tx.Exec(ctx, `
			INSERT INTO payment_events (provider, provider_event_id, transaction_reference, event_status, payload)
			VALUES ('payaza', $1, $2, $3, $4)
			ON CONFLICT (provider_event_id) DO NOTHING
		`, eventID, res.TransactionReference, res.Status, payload)
		if err != nil {
			return models.Order{}, err
		}
		if tag.RowsAffected() == 0 {
			// Already processed webhook/event
			order, loadErr := loadOrderByTxRef(ctx, tx, res.TransactionReference)
			return order, loadErr
		}
	}

	var orderID uuid.UUID
	var status, currency string
	var totalMinor int64
	err = tx.QueryRow(ctx, `
		SELECT id, status, currency, total_minor
		FROM orders
		WHERE transaction_reference = $1
		FOR UPDATE
	`, res.TransactionReference).Scan(&orderID, &status, &currency, &totalMinor)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return models.Order{}, ErrOrderNotFound
		}
		return models.Order{}, err
	}

	// Idempotent if already paid/fulfilled
	if status == models.OrderStatusPaid || status == models.OrderStatusProcessing ||
		status == models.OrderStatusShipped || status == models.OrderStatusDelivered {
		if err := tx.Commit(ctx); err != nil {
			return models.Order{}, err
		}
		return s.GetOrderByTransactionRef(ctx, res.TransactionReference)
	}

	if res.Status == "failed" {
		if status == models.OrderStatusPendingPayment {
			if err := releaseOrderInventoryTx(ctx, tx, orderID); err != nil {
				return models.Order{}, err
			}
			_, _ = tx.Exec(ctx, `
				UPDATE orders SET status = 'cancelled', payment_status = 'failed', updated_at = NOW()
				WHERE id = $1
			`, orderID)
		}
		if err := tx.Commit(ctx); err != nil {
			return models.Order{}, err
		}
		return s.GetOrderByTransactionRef(ctx, res.TransactionReference)
	}

	if res.Status != "completed" {
		if err := tx.Commit(ctx); err != nil {
			return models.Order{}, err
		}
		return s.GetOrderByTransactionRef(ctx, res.TransactionReference)
	}

	if strings.ToUpper(res.Currency) != currency || res.AmountMinor != totalMinor {
		return models.Order{}, fmt.Errorf("%w: expected %s %d, got %s %d", ErrAmountMismatch, currency, totalMinor, res.Currency, res.AmountMinor)
	}

	// Commit stock deduction in ascending variant ID order.
	resRows, err := tx.Query(ctx, `
		SELECT variant_id, quantity, status
		FROM inventory_reservations
		WHERE order_id = $1
		ORDER BY variant_id ASC
	`, orderID)
	if err != nil {
		return models.Order{}, err
	}
	type resLine struct {
		variantID uuid.UUID
		qty       int
		status    string
	}
	rLines := make([]resLine, 0)
	for resRows.Next() {
		var rl resLine
		if err := resRows.Scan(&rl.variantID, &rl.qty, &rl.status); err != nil {
			resRows.Close()
			return models.Order{}, err
		}
		rLines = append(rLines, rl)
	}
	resRows.Close()

	for _, rl := range rLines {
		if rl.status == "active" {
			_, err = tx.Exec(ctx, `
				UPDATE product_variants
				SET stock_quantity = stock_quantity - $1,
					reserved_quantity = GREATEST(reserved_quantity - $1, 0),
					updated_at = NOW()
				WHERE id = $2
			`, rl.qty, rl.variantID)
		} else {
			tag, execErr := tx.Exec(ctx, `
				UPDATE product_variants
				SET stock_quantity = stock_quantity - $1,
					updated_at = NOW()
				WHERE id = $2 AND (stock_quantity - reserved_quantity) >= $1
			`, rl.qty, rl.variantID)
			if execErr != nil {
				return models.Order{}, execErr
			}
			if tag.RowsAffected() == 0 {
				return models.Order{}, ErrOutOfStock
			}
		}
	}

	_, _ = tx.Exec(ctx, `
		UPDATE inventory_reservations SET status = 'committed'
		WHERE order_id = $1 AND status IN ('active', 'released')
	`, orderID)

	if _, err := tx.Exec(ctx, `
		UPDATE orders
		SET status = 'paid', payment_status = 'verified', paid_at = NOW(), updated_at = NOW()
		WHERE id = $1
	`, orderID); err != nil {
		return models.Order{}, err
	}

	paidPayload, _ := json.Marshal(map[string]any{
		"order_id":              orderID,
		"transaction_reference": res.TransactionReference,
		"currency":              currency,
		"total_minor":           totalMinor,
	})
	_, _ = tx.Exec(ctx, `
		INSERT INTO outbox_events (event_type, aggregate_id, payload)
		VALUES ('order.paid', $1, $2)
	`, orderID, paidPayload)

	if err := tx.Commit(ctx); err != nil {
		return models.Order{}, err
	}
	return s.GetOrderByTransactionRef(ctx, res.TransactionReference)
}

func (s *Service) ReleaseExpiredReservations(ctx context.Context) (int, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return 0, err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	rows, err := tx.Query(ctx, `
		SELECT id
		FROM orders
		WHERE status = 'pending_payment' AND expires_at IS NOT NULL AND expires_at < NOW()
		ORDER BY id ASC
		LIMIT 50
		FOR UPDATE SKIP LOCKED
	`)
	if err != nil {
		return 0, err
	}
	orderIDs := make([]uuid.UUID, 0)
	for rows.Next() {
		var id uuid.UUID
		if err := rows.Scan(&id); err != nil {
			rows.Close()
			return 0, err
		}
		orderIDs = append(orderIDs, id)
	}
	rows.Close()

	for _, oid := range orderIDs {
		if err := releaseOrderInventoryTx(ctx, tx, oid); err != nil {
			return 0, err
		}
		if _, err := tx.Exec(ctx, `
			UPDATE orders SET status = 'expired', updated_at = NOW()
			WHERE id = $1 AND status = 'pending_payment'
		`, oid); err != nil {
			return 0, err
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return 0, err
	}
	return len(orderIDs), nil
}

func releaseOrderInventoryTx(ctx context.Context, tx pgx.Tx, orderID uuid.UUID) error {
	rows, err := tx.Query(ctx, `
		SELECT variant_id, quantity
		FROM inventory_reservations
		WHERE order_id = $1 AND status = 'active'
		ORDER BY variant_id ASC
		FOR UPDATE
	`, orderID)
	if err != nil {
		return err
	}
	type pair struct {
		variantID uuid.UUID
		qty       int
	}
	pairs := make([]pair, 0)
	for rows.Next() {
		var p pair
		if err := rows.Scan(&p.variantID, &p.qty); err != nil {
			rows.Close()
			return err
		}
		pairs = append(pairs, p)
	}
	rows.Close()

	for _, p := range pairs {
		if _, err := tx.Exec(ctx, `
			UPDATE product_variants
			SET reserved_quantity = GREATEST(reserved_quantity - $1, 0), updated_at = NOW()
			WHERE id = $2
		`, p.qty, p.variantID); err != nil {
			return err
		}
	}

	_, err = tx.Exec(ctx, `
		UPDATE inventory_reservations SET status = 'released'
		WHERE order_id = $1 AND status = 'active'
	`, orderID)
	return err
}

func (s *Service) GetOrderByNumber(ctx context.Context, orderNumber string) (models.Order, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return models.Order{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	o, err := loadOrderWhere(ctx, tx, "order_number = $1", orderNumber)
	if err != nil {
		return models.Order{}, err
	}
	return o, tx.Commit(ctx)
}

func (s *Service) GetOrderByTransactionRef(ctx context.Context, ref string) (models.Order, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return models.Order{}, err
	}
	defer func() { _ = tx.Rollback(ctx) }()
	o, err := loadOrderByTxRef(ctx, tx, ref)
	if err != nil {
		return models.Order{}, err
	}
	return o, tx.Commit(ctx)
}

func (s *Service) ListOrdersByUser(ctx context.Context, userID uuid.UUID) ([]models.Order, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, order_number, transaction_reference, user_id,
			customer_email, customer_first_name, customer_last_name, customer_phone,
			shipping_address, shipping_city, shipping_country,
			currency, subtotal_minor, shipping_minor, total_minor,
			status, payment_provider, payment_status, expires_at, paid_at, created_at, updated_at
		FROM orders
		WHERE user_id = $1
		ORDER BY created_at DESC
	`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]models.Order, 0)
	for rows.Next() {
		var o models.Order
		if err := scanOrderRow(rows, &o); err != nil {
			return nil, err
		}
		out = append(out, o)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	for i := range out {
		items, err := loadOrderItems(ctx, s.pool, out[i].ID)
		if err == nil {
			out[i].Items = items
		}
	}
	return out, nil
}

func IsValidAdminTransition(from, to string) bool {
	if from == to {
		return true
	}
	switch from {
	case models.OrderStatusPendingPayment:
		return to == models.OrderStatusCancelled
	case models.OrderStatusPaid:
		return to == models.OrderStatusProcessing || to == models.OrderStatusCancelled
	case models.OrderStatusProcessing:
		return to == models.OrderStatusShipped || to == models.OrderStatusCancelled
	case models.OrderStatusShipped:
		return to == models.OrderStatusDelivered
	default:
		return false
	}
}

func loadOrderByTxRef(ctx context.Context, tx pgx.Tx, ref string) (models.Order, error) {
	return loadOrderWhere(ctx, tx, "transaction_reference = $1", ref)
}

func loadOrderWhere(ctx context.Context, tx pgx.Tx, whereClause, val string) (models.Order, error) {
	row := tx.QueryRow(ctx, `
		SELECT id, order_number, transaction_reference, user_id,
			customer_email, customer_first_name, customer_last_name, customer_phone,
			shipping_address, shipping_city, shipping_country,
			currency, subtotal_minor, shipping_minor, total_minor,
			status, payment_provider, payment_status, expires_at, paid_at, created_at, updated_at
		FROM orders
		WHERE `+whereClause, val)
	var o models.Order
	if err := scanOrderRow(row, &o); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return models.Order{}, ErrOrderNotFound
		}
		return models.Order{}, err
	}
	items, err := loadOrderItemsTx(ctx, tx, o.ID)
	if err != nil {
		return models.Order{}, err
	}
	o.Items = items
	return o, nil
}

type orderScanner interface {
	Scan(dest ...any) error
}

func scanOrderRow(s orderScanner, o *models.Order) error {
	return s.Scan(
		&o.ID, &o.OrderNumber, &o.TransactionReference, &o.UserID,
		&o.CustomerEmail, &o.CustomerFirstName, &o.CustomerLastName, &o.CustomerPhone,
		&o.ShippingAddress, &o.ShippingCity, &o.ShippingCountry,
		&o.Currency, &o.SubtotalMinor, &o.ShippingMinor, &o.TotalMinor,
		&o.Status, &o.PaymentProvider, &o.PaymentStatus, &o.ExpiresAt, &o.PaidAt, &o.CreatedAt, &o.UpdatedAt,
	)
}

func loadOrderItems(ctx context.Context, pool *pgxpool.Pool, orderID uuid.UUID) ([]models.OrderItem, error) {
	rows, err := pool.Query(ctx, `
		SELECT id, product_id, variant_id, product_title, variant_sku, variant_label,
			quantity, unit_price_minor, line_total_minor, currency
		FROM order_items WHERE order_id = $1
	`, orderID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return collectOrderItems(rows)
}

func loadOrderItemsTx(ctx context.Context, tx pgx.Tx, orderID uuid.UUID) ([]models.OrderItem, error) {
	rows, err := tx.Query(ctx, `
		SELECT id, product_id, variant_id, product_title, variant_sku, variant_label,
			quantity, unit_price_minor, line_total_minor, currency
		FROM order_items WHERE order_id = $1
	`, orderID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return collectOrderItems(rows)
}

func collectOrderItems(rows pgx.Rows) ([]models.OrderItem, error) {
	items := make([]models.OrderItem, 0)
	for rows.Next() {
		var it models.OrderItem
		if err := rows.Scan(
			&it.ID, &it.ProductID, &it.VariantID, &it.ProductTitle, &it.VariantSKU, &it.VariantLabel,
			&it.Quantity, &it.UnitPriceMinor, &it.LineTotalMinor, &it.Currency,
		); err != nil {
			return nil, err
		}
		items = append(items, it)
	}
	return items, rows.Err()
}

func hashCheckoutInput(in CheckoutInput) string {
	canonical := strings.Join([]string{
		in.CartID.String(), in.Currency, in.Email, in.FirstName, in.LastName,
		in.Phone, in.ShippingAddress, in.ShippingCity, in.ShippingCountry,
	}, "|")
	sum := sha256.Sum256([]byte(canonical))
	return hex.EncodeToString(sum[:])
}

func generateRef(prefix string) string {
	buf := make([]byte, 4)
	_, _ = rand.Read(buf)
	return fmt.Sprintf("%s-%s-%s", prefix, time.Now().UTC().Format("20060102"), strings.ToUpper(hex.EncodeToString(buf)))
}
