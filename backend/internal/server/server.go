package server

import (
	"context"
	"log/slog"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	chimw "github.com/go-chi/chi/v5/middleware"
	"github.com/ignito/backend/internal/admin"
	"github.com/ignito/backend/internal/auth"
	"github.com/ignito/backend/internal/cart"
	"github.com/ignito/backend/internal/catalog"
	"github.com/ignito/backend/internal/config"
	"github.com/ignito/backend/internal/httpx"
	mw "github.com/ignito/backend/internal/middleware"
	"github.com/ignito/backend/internal/newsletter"
	"github.com/ignito/backend/internal/orders"
	"github.com/ignito/backend/internal/payments"
	"github.com/jackc/pgx/v5/pgxpool"
)

func NewRouter(cfg config.Config, pool *pgxpool.Pool, logger *slog.Logger, provider payments.Provider, orderSvc *orders.Service) http.Handler {
	r := chi.NewRouter()

	r.Use(mw.RequestID)
	r.Use(mw.SecurityHeaders)
	r.Use(mw.CORS(cfg.CORSAllowedOrigins))
	r.Use(mw.Logger(logger))
	r.Use(chimw.Recoverer)
	r.Use(chimw.Timeout(20 * time.Second))

	tokenSvc := auth.NewTokenService(cfg.JWTSecret, cfg.AccessTokenTTL, cfg.RefreshTokenTTL)
	authH := auth.NewHandler(pool, tokenSvc, cfg.CookieSecure)
	catalogH := catalog.NewHandler(pool)
	cartH := cart.NewHandler(pool, cfg.CookieSecure)
	orderH := orders.NewHandler(orderSvc, cartH, provider)
	newsletterH := newsletter.NewHandler(pool)
	adminH := admin.NewHandler(pool)

	r.Route("/api/v1", func(api chi.Router) {
		api.Get("/healthz", func(w http.ResponseWriter, r *http.Request) {
			httpx.WriteJSON(w, http.StatusOK, map[string]any{
				"status":            "ok",
				"payaza_configured": provider.IsConfigured(),
				"payaza_mode":       provider.ConnectionMode(),
			})
		})
		api.Get("/readyz", func(w http.ResponseWriter, r *http.Request) {
			ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
			defer cancel()
			if err := pool.Ping(ctx); err != nil {
				httpx.WriteError(w, http.StatusServiceUnavailable, "db_unavailable", "Database not ready.")
				return
			}
			httpx.WriteJSON(w, http.StatusOK, map[string]string{"status": "ready"})
		})

		// Catalog
		api.Get("/catalog/home", catalogH.Home)
		api.Get("/categories", catalogH.Categories)
		api.Get("/products", catalogH.ListProducts)
		api.Get("/products/{slug}", catalogH.GetProduct)

		// Auth (rate limited)
		api.Group(func(ar chi.Router) {
			ar.Use(mw.RateLimit(1.5, 10))
			ar.Post("/auth/register", authH.Register)
			ar.Post("/auth/login", authH.Login)
			ar.Post("/auth/refresh", authH.Refresh)
			ar.Post("/auth/logout", authH.Logout)
		})
		api.With(mw.RequireAuth(tokenSvc)).Get("/auth/me", authH.Me)

		// Cart (optional auth so guest & signed-in both work seamlessly)
		api.Group(func(cr chi.Router) {
			cr.Use(mw.OptionalAuth(tokenSvc))
			cr.Get("/cart", cartH.GetCart)
			cr.Post("/cart/items", cartH.AddItem)
			cr.Patch("/cart/items/{itemId}", cartH.UpdateItem)
			cr.Delete("/cart/items/{itemId}", cartH.DeleteItem)

			cr.With(mw.RateLimit(0.5, 6)).Post("/checkout", orderH.Checkout)
			cr.Get("/orders/{orderNumber}", orderH.GetOrder)
		})

		// Payments
		api.Post("/payments/verify/{reference}", orderH.VerifyPayment)
		api.Post("/payments/webhook/payaza", orderH.PayazaWebhook)

		// Newsletter
		api.With(mw.RateLimit(0.5, 5)).Post("/newsletter/subscribe", newsletterH.Subscribe)

		// Authenticated customer orders
		api.With(mw.RequireAuth(tokenSvc)).Get("/account/orders", orderH.MyOrders)

		// Admin RBAC
		api.Route("/admin", func(adm chi.Router) {
			adm.Use(mw.RequireAuth(tokenSvc))
			adm.Use(mw.RequireAdmin)
			adm.Get("/summary", adminH.Summary)
			adm.Get("/products", adminH.ListProducts)
			adm.Post("/products", adminH.CreateProduct)
			adm.Patch("/variants/{variantId}", adminH.UpdateVariant)
			adm.Get("/orders", adminH.ListOrders)
			adm.Patch("/orders/{orderId}/status", adminH.UpdateOrderStatus)
		})
	})

	return r
}
