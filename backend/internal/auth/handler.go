package auth

import (
	"context"
	"errors"
	"net/http"
	"net/mail"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/ignito/backend/internal/httpx"
	"github.com/ignito/backend/internal/models"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"
)

const (
	RefreshCookieName   = "ignito_refresh"
	GuestCartCookieName = "ignito_guest_cart"
)

type ctxKey string

const userClaimsKey ctxKey = "user_claims"

func ContextWithClaims(ctx context.Context, c *Claims) context.Context {
	return context.WithValue(ctx, userClaimsKey, c)
}

func ClaimsFromContext(ctx context.Context) (*Claims, bool) {
	c, ok := ctx.Value(userClaimsKey).(*Claims)
	return c, ok && c != nil
}

type Handler struct {
	pool         *pgxpool.Pool
	tokens       *TokenService
	cookieSecure bool
}

func NewHandler(pool *pgxpool.Pool, tokens *TokenService, cookieSecure bool) *Handler {
	return &Handler{
		pool:         pool,
		tokens:       tokens,
		cookieSecure: cookieSecure,
	}
}

type registerRequest struct {
	Email    string `json:"email"`
	FullName string `json:"full_name"`
	Password string `json:"password"`
}

type loginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func (h *Handler) Register(w http.ResponseWriter, r *http.Request) {
	var req registerRequest
	if err := httpx.DecodeJSON(w, r, &req, 64<<10); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_json", "Please provide valid registration details.")
		return
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	fullName := strings.TrimSpace(req.FullName)
	if _, err := mail.ParseAddress(email); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_email", "Please enter a valid email address.")
		return
	}
	if len(fullName) < 2 || len(fullName) > 120 {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_name", "Full name must be between 2 and 120 characters.")
		return
	}
	if len(req.Password) < 8 || len(req.Password) > 128 {
		httpx.WriteError(w, http.StatusBadRequest, "weak_password", "Password must be at least 8 characters.")
		return
	}

	pwHash, err := HashPassword(req.Password)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "hash_failed", "Could not create account.")
		return
	}

	var user models.User
	err = h.pool.QueryRow(r.Context(), `
		INSERT INTO users (email, full_name, password_hash, role)
		VALUES ($1, $2, $3, 'customer')
		RETURNING id, email, full_name, role, created_at
	`, email, fullName, pwHash).Scan(&user.ID, &user.Email, &user.FullName, &user.Role, &user.CreatedAt)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			httpx.WriteError(w, http.StatusConflict, "email_exists", "An account with this email already exists.")
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "create_user_failed", "Could not create account.")
		return
	}

	h.mergeGuestCart(r.Context(), r, user.ID)
	h.issueSession(w, r, user, http.StatusCreated)
}

func (h *Handler) Login(w http.ResponseWriter, r *http.Request) {
	var req loginRequest
	if err := httpx.DecodeJSON(w, r, &req, 64<<10); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_json", "Please provide valid sign-in credentials.")
		return
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	var user models.User
	var pwHash string
	err := h.pool.QueryRow(r.Context(), `
		SELECT id, email, full_name, role, password_hash, created_at
		FROM users
		WHERE email = $1
	`, email).Scan(&user.ID, &user.Email, &user.FullName, &user.Role, &pwHash, &user.CreatedAt)
	if err != nil || !VerifyPassword(req.Password, pwHash) {
		httpx.WriteError(w, http.StatusUnauthorized, "invalid_credentials", "Invalid email or password.")
		return
	}

	h.mergeGuestCart(r.Context(), r, user.ID)
	h.issueSession(w, r, user, http.StatusOK)
}

func (h *Handler) Refresh(w http.ResponseWriter, r *http.Request) {
	cookie, err := r.Cookie(RefreshCookieName)
	if err != nil || strings.TrimSpace(cookie.Value) == "" {
		httpx.WriteError(w, http.StatusUnauthorized, "missing_refresh_token", "Session expired.")
		return
	}

	tokenHash := HashOpaqueToken(cookie.Value)
	tx, err := h.pool.Begin(r.Context())
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not refresh session.")
		return
	}
	defer func() { _ = tx.Rollback(r.Context()) }()

	var tokenID uuid.UUID
	var user models.User
	var expiresAt time.Time
	var revokedAt *time.Time
	err = tx.QueryRow(r.Context(), `
		SELECT rt.id, rt.expires_at, rt.revoked_at, u.id, u.email, u.full_name, u.role, u.created_at
		FROM refresh_tokens rt
		JOIN users u ON u.id = rt.user_id
		WHERE rt.token_hash = $1
		FOR UPDATE
	`, tokenHash).Scan(&tokenID, &expiresAt, &revokedAt, &user.ID, &user.Email, &user.FullName, &user.Role, &user.CreatedAt)
	if err != nil || revokedAt != nil || time.Now().After(expiresAt) {
		h.clearRefreshCookie(w)
		httpx.WriteError(w, http.StatusUnauthorized, "invalid_refresh_token", "Session expired. Please sign in again.")
		return
	}

	if _, err := tx.Exec(r.Context(), "UPDATE refresh_tokens SET revoked_at = NOW() WHERE id = $1", tokenID); err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not rotate session.")
		return
	}

	newRaw, newHash, err := GenerateOpaqueToken()
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "token_error", "Could not rotate session.")
		return
	}
	if _, err := tx.Exec(r.Context(), `
		INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
		VALUES ($1, $2, $3)
	`, user.ID, newHash, time.Now().UTC().Add(h.tokens.RefreshTTL())); err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not rotate session.")
		return
	}

	if err := tx.Commit(r.Context()); err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not rotate session.")
		return
	}

	accessToken, err := h.tokens.SignAccessToken(user.ID, user.Email, user.Role)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "token_error", "Could not issue access token.")
		return
	}

	h.setRefreshCookie(w, newRaw)
	httpx.WriteJSON(w, http.StatusOK, map[string]any{
		"access_token": accessToken,
		"user":         user,
	})
}

func (h *Handler) Logout(w http.ResponseWriter, r *http.Request) {
	if cookie, err := r.Cookie(RefreshCookieName); err == nil && strings.TrimSpace(cookie.Value) != "" {
		_, _ = h.pool.Exec(r.Context(),
			"UPDATE refresh_tokens SET revoked_at = NOW() WHERE token_hash = $1 AND revoked_at IS NULL",
			HashOpaqueToken(cookie.Value),
		)
	}
	h.clearRefreshCookie(w)
	httpx.WriteJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) Me(w http.ResponseWriter, r *http.Request) {
	claims, ok := ClaimsFromContext(r.Context())
	if !ok {
		httpx.WriteError(w, http.StatusUnauthorized, "unauthorized", "Authentication required.")
		return
	}
	uid, err := uuid.Parse(claims.UserID)
	if err != nil {
		httpx.WriteError(w, http.StatusUnauthorized, "unauthorized", "Invalid session.")
		return
	}
	var user models.User
	err = h.pool.QueryRow(r.Context(), `
		SELECT id, email, full_name, role, created_at
		FROM users
		WHERE id = $1
	`, uid).Scan(&user.ID, &user.Email, &user.FullName, &user.Role, &user.CreatedAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			httpx.WriteError(w, http.StatusUnauthorized, "unauthorized", "Account not found.")
			return
		}
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not load account.")
		return
	}
	httpx.WriteJSON(w, http.StatusOK, map[string]any{"user": user})
}

func (h *Handler) issueSession(w http.ResponseWriter, r *http.Request, user models.User, status int) {
	accessToken, err := h.tokens.SignAccessToken(user.ID, user.Email, user.Role)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "token_error", "Could not issue access token.")
		return
	}
	rawRefresh, hashRefresh, err := GenerateOpaqueToken()
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "token_error", "Could not issue refresh token.")
		return
	}
	if _, err := h.pool.Exec(r.Context(), `
		INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
		VALUES ($1, $2, $3)
	`, user.ID, hashRefresh, time.Now().UTC().Add(h.tokens.RefreshTTL())); err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not persist session.")
		return
	}

	h.setRefreshCookie(w, rawRefresh)
	httpx.WriteJSON(w, status, map[string]any{
		"access_token": accessToken,
		"user":         user,
	})
}

func (h *Handler) setRefreshCookie(w http.ResponseWriter, value string) {
	maxAge := int(h.tokens.RefreshTTL().Seconds())
	http.SetCookie(w, &http.Cookie{
		Name:     RefreshCookieName,
		Value:    value,
		Path:     "/api/v1/auth",
		HttpOnly: true,
		Secure:   h.cookieSecure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   maxAge,
	})
	http.SetCookie(w, &http.Cookie{
		Name:     "ignito_has_session",
		Value:    "1",
		Path:     "/",
		HttpOnly: false,
		Secure:   h.cookieSecure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   maxAge,
	})
}

func (h *Handler) clearRefreshCookie(w http.ResponseWriter) {
	http.SetCookie(w, &http.Cookie{
		Name:     RefreshCookieName,
		Value:    "",
		Path:     "/api/v1/auth",
		HttpOnly: true,
		Secure:   h.cookieSecure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	})
	http.SetCookie(w, &http.Cookie{
		Name:     "ignito_has_session",
		Value:    "",
		Path:     "/",
		HttpOnly: false,
		Secure:   h.cookieSecure,
		SameSite: http.SameSiteLaxMode,
		MaxAge:   -1,
	})
}

func (h *Handler) mergeGuestCart(ctx context.Context, r *http.Request, userID uuid.UUID) {
	cookie, err := r.Cookie(GuestCartCookieName)
	if err != nil || strings.TrimSpace(cookie.Value) == "" {
		return
	}
	guestToken := strings.TrimSpace(cookie.Value)

	tx, err := h.pool.Begin(ctx)
	if err != nil {
		return
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var guestCartID uuid.UUID
	var guestCurrency string
	err = tx.QueryRow(ctx, "SELECT id, currency FROM carts WHERE guest_token = $1 FOR UPDATE", guestToken).
		Scan(&guestCartID, &guestCurrency)
	if err != nil {
		return
	}

	var userCartID uuid.UUID
	err = tx.QueryRow(ctx, `
		INSERT INTO carts (user_id, currency)
		VALUES ($1, $2)
		ON CONFLICT (user_id) DO UPDATE SET updated_at = NOW()
		RETURNING id
	`, userID, guestCurrency).Scan(&userCartID)
	if err != nil {
		return
	}

	_, _ = tx.Exec(ctx, `
		INSERT INTO cart_items (cart_id, variant_id, quantity)
		SELECT $1, variant_id, quantity FROM cart_items WHERE cart_id = $2
		ON CONFLICT (cart_id, variant_id)
		DO UPDATE SET quantity = LEAST(20, cart_items.quantity + EXCLUDED.quantity), updated_at = NOW()
	`, userCartID, guestCartID)
	_, _ = tx.Exec(ctx, "DELETE FROM carts WHERE id = $1", guestCartID)
	_ = tx.Commit(ctx)
}

func EnsureAdminSeed(ctx context.Context, pool *pgxpool.Pool, email, password string) error {
	email = strings.ToLower(strings.TrimSpace(email))
	if email == "" || len(password) < 8 {
		return nil
	}
	hash, err := HashPassword(password)
	if err != nil {
		return err
	}
	_, err = pool.Exec(ctx, `
		INSERT INTO users (email, full_name, password_hash, role)
		VALUES ($1, 'IGNITO Studio Admin', $2, 'admin')
		ON CONFLICT (email) DO NOTHING
	`, email, hash)
	return err
}
