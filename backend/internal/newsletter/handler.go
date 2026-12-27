package newsletter

import (
	"net/http"
	"net/mail"
	"strings"

	"github.com/ignito/backend/internal/httpx"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Handler struct {
	pool *pgxpool.Pool
}

func NewHandler(pool *pgxpool.Pool) *Handler {
	return &Handler{pool: pool}
}

type subscribeRequest struct {
	Email   string `json:"email"`
	Consent bool   `json:"consent"`
	Source  string `json:"source"`
}

func (h *Handler) Subscribe(w http.ResponseWriter, r *http.Request) {
	var req subscribeRequest
	if err := httpx.DecodeJSON(w, r, &req, 16<<10); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_json", "Please provide a valid email address.")
		return
	}
	email := strings.ToLower(strings.TrimSpace(req.Email))
	if _, err := mail.ParseAddress(email); err != nil {
		httpx.WriteError(w, http.StatusBadRequest, "invalid_email", "Please enter a valid email address.")
		return
	}
	if !req.Consent {
		httpx.WriteError(w, http.StatusBadRequest, "consent_required", "Please confirm marketing consent to join The Inner Circle.")
		return
	}
	source := strings.TrimSpace(req.Source)
	if source == "" {
		source = "footer"
	}

	_, err := h.pool.Exec(r.Context(), `
		INSERT INTO newsletter_subscribers (email, consent_granted, source)
		VALUES ($1, TRUE, $2)
		ON CONFLICT (email) DO UPDATE SET consent_granted = TRUE, source = EXCLUDED.source
	`, email, source)
	if err != nil {
		httpx.WriteError(w, http.StatusInternalServerError, "db_error", "Could not subscribe right now.")
		return
	}

	httpx.WriteJSON(w, http.StatusOK, map[string]any{
		"ok":      true,
		"message": "Welcome to The Inner Circle.",
	})
}
