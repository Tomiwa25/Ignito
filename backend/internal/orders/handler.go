package orders

import (
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"io"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/ignito/backend/internal/auth"
	"github.com/ignito/backend/internal/cart"
	"github.com/ignito/backend/internal/httpx"
	"github.com/ignito/backend/internal/models"
	"github.com/ignito/backend/internal/payments"
)

type Handler struct {
	service  *Service
	cartH    *cart.Handler
	provider payments.Provider
}

func NewHandler(service *Service, cartH *cart.Handler, provider payments.Provider) *Handler {
	return &Handler{
		service:  service,
		cartH:    cartH,
		provider: provider,
	}
}

type checkoutRequest struct {
	Currency        string `json:"currency"`
	Email           string `json:"email"`
	FirstName       string `json:"first_name"`
	LastName        string `json:"last_name"`
	Phone           string `json:"phone"`
	ShippingAddress string `json:"shipping_address"`
	ShippingCity    string `json:"shipping_city"`
	ShippingCountry string `json:"shipping_country"`
}

func (h *Handler) Checkout(w http.ResponseWriter, r *http.Request) {
	var req checkoutRequest
	if err := httpx.DecodeJSON(w, r, &req, 64<<10); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_json", "Please provide valid checkout details.")
		return
	}

	cartID, err := h.cartH.ResolveCartID(r)
	if err != nil || cartID == uuid.Nil {
		httpx.WriteError(w, http.StatusBadRequest, "empty_cart", "Your shopping bag is empty.")
		return
	}

	var userID *uuid.UUID
	if claims, ok := auth.ClaimsFromContext(r.Context()); ok {
		if uid, err := uuid.Parse(claims.UserID); err == nil {
			userID = &uid
		}
	}

	idempotencyKey := strings.TrimSpace(r.Header.Get("Idempotency-Key"))
	if len(idempotencyKey) > 128 {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_idempotency_key", "Idempotency-Key header is too long.")
		return
	}

	resp, code, err := h.service.CreateCheckout(r.Context(), CheckoutInput{
		UserID:          userID,
		CartID:          cartID,
		IdempotencyKey:  idempotencyKey,
		Currency:        req.Currency,
		Email:           req.Email,
		FirstName:       req.FirstName,
		LastName:        req.LastName,
		Phone:           req.Phone,
		ShippingAddress: req.ShippingAddress,
		ShippingCity:    req.ShippingCity,
		ShippingCountry: req.ShippingCountry,
	})
	if err != nil {
		errCode := "checkout_failed"
		switch {
		case errors.Is(err, ErrEmptyCart):
			errCode = "empty_cart"
		case errors.Is(err, ErrOutOfStock):
			errCode = "out_of_stock"
		case errors.Is(err, ErrIdempotencyConflict):
			errCode = "idempotency_conflict"
		}
		httpx.WriteError(w, code, errCode, err.Error())
		return
	}

	httpx.WriteJSON(w, code, resp)
}

func (h *Handler) VerifyPayment(w http.ResponseWriter, r *http.Request) {
	ref := strings.TrimSpace(chi.URLParam(r, "reference"))
	if ref == "" {
		httpx.WriteError(w, http.StatusBadRequest, "missing_reference", "Transaction reference is required.")
		return
	}

	if !h.provider.IsConfigured() {
		httpx.WriteError(w, http.StatusServiceUnavailable, "payaza_not_configured", "Payaza API keys are not configured yet on the backend.")
		return
	}

	res, err := h.provider.VerifyTransaction(r.Context(), ref)
	if err != nil {
		httpx.WriteError(w, http.StatusBadGateway, "verification_failed", "Could not confirm payment status with Payaza right now.")
		return
	}

	order, err := h.service.SettlePayment(r.Context(), "", res)
	if err != nil {
		switch {
		case errors.Is(err, ErrOrderNotFound):
			httpx.WriteError(w, http.StatusNotFound, "order_not_found", "Order not found.")
		case errors.Is(err, ErrAmountMismatch):
			httpx.WriteError(w, http.StatusConflict, "amount_mismatch", "Payment amount or currency did not match the order.")
		default:
			httpx.WriteError(w, http.StatusInternalServerError, "settlement_failed", "Could not update order state.")
		}
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{
		"order":          order,
		"payment_status": res.Status,
	})
}

func (h *Handler) PayazaWebhook(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	rawBody, err := io.ReadAll(r.Body)
	if err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_body", "Could not read webhook body.")
		return
	}

	signature := r.Header.Get("x-payaza-signature")
	if !h.provider.VerifySignature(rawBody, signature) {
		httpx.WriteError(w, http.StatusUnauthorized, "invalid_signature", "Invalid webhook signature.")
		return
	}

	parsed, err := payments.ParsePayazaPayload(rawBody)
	if err != nil || parsed.TransactionReference == "" {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_payload", "Malformed Payaza webhook payload.")
		return
	}

	bodySum := sha256.Sum256(rawBody)
	eventID := parsed.TransactionReference + ":" + parsed.Status + ":" + hex.EncodeToString(bodySum[:8])

	if _, err := h.service.SettlePayment(r.Context(), eventID, parsed); err != nil {
		if errors.Is(err, ErrOrderNotFound) {
			// Acknowledge unknown references safely so Payaza doesn't endlessly retry test pings.
			httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
			return
		}
		httpx.WriteError(w, http.StatusConflict, "webhook_processing_error", err.Error())
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) GetOrder(w http.ResponseWriter, r *http.Request) {
	orderNumber := strings.ToUpper(strings.TrimSpace(chi.URLParam(r, "orderNumber")))
	order, err := h.service.GetOrderByNumber(r.Context(), orderNumber)
	if err != nil {
		if errors.Is(err, ErrOrderNotFound) {
			httpx.WriteError(w, http.StatusNotFound, "not_found", "Order not found.")
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not load order.")
		return
	}

	// Avoid exposing other users' PII on authenticated orders.
	if order.UserID != nil {
		claims, ok := auth.ClaimsFromContext(r.Context())
		if !ok || (claims.Role != models.RoleAdmin && claims.UserID != order.UserID.String()) {
			httpx.WriteError(w, http.StatusForbidden, "forbidden", "Sign in as the order owner to view this order.")
			return
		}
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{"order": order})
}

func (h *Handler) MyOrders(w http.ResponseWriter, r *http.Request) {
	claims, ok := auth.ClaimsFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "unauthorized", "Please sign in.")
		return
	}
	uid, err := uuid.Parse(claims.UserID)
	if err != nil {
		httpx.WriteError(w, http.StatusUnauthorized, "unauthorized", "Invalid session.")
		return
	}

	orders, err := h.service.ListOrdersByUser(r.Context(), uid)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not load orders.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]any{"orders": orders})
}
